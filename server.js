const express = require('express');
const { Pool } = require('pg');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id SERIAL PRIMARY KEY,
      organiser TEXT NOT NULL,
      venue TEXT NOT NULL,
      location TEXT NOT NULL,
      stall_type TEXT,
      event_date DATE,
      footfall TEXT,
      fee NUMERIC,
      profitable TEXT,
      rating TEXT,
      comments TEXT,
      attended BOOLEAN DEFAULT true,
      submitted_at TIMESTAMPTZ DEFAULT now(),
      hidden BOOLEAN DEFAULT false
    );
  `);
}

app.get('/api/reviews', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM reviews WHERE hidden = false ORDER BY submitted_at DESC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load reviews' });
  }
});

app.post('/api/reviews', async (req, res) => {
  const {
    organiser, venue, location, stallType, eventDate,
    footfall, fee, profitable, rating, comments, attended
  } = req.body;

  if (!organiser || !venue || !location || !rating) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const result = await pool.query(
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
});

app.get('/health', (req, res) => res.send('ok'));

const PORT = process.env.PORT || 3000;
ensureSchema()
  .then(() => {
    app.listen(PORT, () => console.log(`Event Right listening on ${PORT}`));
  })
  .catch(err => {
    console.error('Failed to set up database schema:', err);
    process.exit(1);
  });
