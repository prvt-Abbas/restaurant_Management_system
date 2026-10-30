const express = require('express');
const pool = require('../config/db');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM restaurant_tables ORDER BY table_number');
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

router.put('/:id/status', async (req, res) => {
  const allowed = ['available', 'occupied', 'reserved'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ error: 'Invalid status' });
  try {
    await pool.query('UPDATE restaurant_tables SET status=? WHERE id=?', [req.body.status, req.params.id]);
    res.json({ message: 'Table status updated' });
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

module.exports = router;
