const { Pool } = require('pg');

let pool;
function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    });
  }
  return pool;
}

module.exports = async (req, res) => {
  const db = getPool();

  if (req.method === 'GET') {
    try {
      const result = await db.query(
        'SELECT * FROM reviews WHERE hidden = false ORDER BY submitted_at DESC'
      );
      res.status(200).json(result.rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load reviews' });
    }
    return;
  }

  if (req.method === 'POST') {
    const {
      organiser, venue, location, stallType, eventDate,
      footfall, fee, profitable, rating, comments, attended
    } = req.body;

    if (!organiser || !venue || !location || !rating) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    try {
      const result = await db.query(
        `INSERT INTO reviews
          (organiser, venue, location, stall_type, event_date, footfall, fee, profitable, rating, comments, attended)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         RETURNING *`,
        [
          organiser.trim(), venue.trim(), location.trim(), stallType || null,
          eventDate || null, footfall || null, fee || null,
          profitable || null, rating, (comments || '').trim(), attended !== false
        ]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to save review' });
    }
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
};
