const express = require('express');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const app = express();
const db = new DatabaseSync(path.join(__dirname, 'spya.db'));

app.use(express.json());
app.use(express.static(__dirname));

// 1. Create the volunteers table (includes status for Update)
db.exec(`
  CREATE TABLE IF NOT EXISTS volunteers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    sport TEXT NOT NULL,
    role TEXT NOT NULL,
    status TEXT DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Add 'status' column safely if spya.db already existed from earlier
try {
  db.exec(`ALTER TABLE volunteers ADD COLUMN status TEXT DEFAULT 'Pending'`);
} catch (e) {
  // Column already exists, ignore
}

// 2. Seed initial sample data if empty
const rowCount = db.prepare('SELECT COUNT(*) AS count FROM volunteers').get().count;
if (rowCount === 0) {
  const seed = db.prepare(
    'INSERT INTO volunteers (full_name, email, phone, sport, role, status) VALUES (?, ?, ?, ?, ?, ?)'
  );
  seed.run('Mike Miller', 'mmiller@example.com', '610-555-0142', 'Baseball', 'Head Coach', 'Verified');
  seed.run('Sarah Jenkins', 'sjenkins@example.com', '610-555-0198', 'Soccer', 'Team Parent', 'Pending');
  seed.run('David Chen', 'dchen@example.com', '484-555-0115', 'Basketball', 'Assistant Coach', 'Verified');
}

// READ: Get all volunteers
app.get('/api/volunteers', (req, res) => {
  const rows = db
    .prepare('SELECT id, full_name, sport, role, status FROM volunteers ORDER BY id DESC')
    .all();
  res.json(rows);
});

// CREATE: Add a new volunteer
app.post('/api/volunteers', (req, res) => {
  const { full_name, email, phone, sport, role } = req.body;

  if (!full_name || !email || !phone || !sport || !role) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const info = db
    .prepare('INSERT INTO volunteers (full_name, email, phone, sport, role, status) VALUES (?, ?, ?, ?, ?, ?)')
    .run(full_name.trim(), email.trim(), phone.trim(), sport, role, 'Pending');

  res.status(201).json({ id: info.lastInsertRowid, message: 'Volunteer created!' });
});

// UPDATE: Toggle status between 'Pending' and 'Verified' (or update role)
app.put('/api/volunteers/:id', (req, res) => {
  const { status } = req.body;
  const info = db
    .prepare('UPDATE volunteers SET status = ? WHERE id = ?')
    .run(status, req.params.id);

  if (info.changes === 0) {
    return res.status(404).json({ error: 'Volunteer not found.' });
  }
  res.json({ success: true });
});

// DELETE: Remove a volunteer from spya.db
app.delete('/api/volunteers/:id', (req, res) => {
  const info = db
    .prepare('DELETE FROM volunteers WHERE id = ?')
    .run(req.params.id);

  if (info.changes === 0) {
    return res.status(404).json({ error: 'Volunteer not found.' });
  }
  res.json({ success: true });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`SUCCESS! SPYA CRUD app running at http://localhost:${PORT}/mySports.html`);
});