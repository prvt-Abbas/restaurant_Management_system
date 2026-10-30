const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const router = express.Router();

// POST /api/auth/login  Body: { email, password }
// Demo login: admin@restaurant.com / admin123 (seeded in schema.sql)
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  try {
    const [[user]] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' });
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

module.exports = router;
