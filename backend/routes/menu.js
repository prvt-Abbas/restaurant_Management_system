const express = require('express');
const pool = require('../config/db');
const router = express.Router();

// GET /api/menu - all items with category name
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, c.name AS category
       FROM menu_items m JOIN categories c ON c.id = m.category_id
       ORDER BY c.id, m.name`
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

// GET /api/menu/categories
router.get('/categories', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY id');
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

// POST /api/menu - add item
router.post('/', async (req, res) => {
  const { category_id, name, description, price, prep_time_minutes } = req.body;
  if (!category_id || !name || !price) return res.status(400).json({ error: 'category_id, name and price are required' });
  try {
    const [r] = await pool.query(
      'INSERT INTO menu_items (category_id, name, description, price, prep_time_minutes) VALUES (?,?,?,?,?)',
      [category_id, name, description || '', price, prep_time_minutes || 15]
    );
    res.status(201).json({ id: r.insertId, message: 'Menu item added' });
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

// PUT /api/menu/:id/availability - toggle available / sold out
router.put('/:id/availability', async (req, res) => {
  try {
    await pool.query('UPDATE menu_items SET is_available = NOT is_available WHERE id = ?', [req.params.id]);
    res.json({ message: 'Availability updated' });
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

// DELETE /api/menu/:id
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM menu_items WHERE id = ?', [req.params.id]);
    res.json({ message: 'Menu item deleted' });
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

module.exports = router;
