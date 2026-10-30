const express = require('express');
const pool = require('../config/db');
const router = express.Router();

// GET /api/orders - latest orders with their items
router.get('/', async (req, res) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, t.table_number FROM orders o
       LEFT JOIN restaurant_tables t ON t.id = o.table_id
       ORDER BY o.created_at DESC LIMIT 100`
    );
    for (const o of orders) {
      const [items] = await pool.query(
        `SELECT oi.*, m.name FROM order_items oi
         JOIN menu_items m ON m.id = oi.menu_item_id WHERE oi.order_id = ?`,
        [o.id]
      );
      o.items = items;
    }
    res.json(orders);
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

// POST /api/orders
// Body: { table_id, order_type, customer_name, items: [{menu_item_id, quantity}] }
router.post('/', async (req, res) => {
  const { table_id, order_type, customer_name, items } = req.body;
  if (!items || !items.length) return res.status(400).json({ error: 'At least one item is required' });
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();
    let total = 0;
    const priced = [];
    for (const it of items) {
      const [[m]] = await conn.query('SELECT price FROM menu_items WHERE id = ?', [it.menu_item_id]);
      if (!m) throw new Error('Menu item not found: ' + it.menu_item_id);
      const subtotal = Number(m.price) * Number(it.quantity);
      total += subtotal;
      priced.push({ ...it, unit_price: m.price, subtotal });
    }
    const [order] = await conn.query(
      'INSERT INTO orders (table_id, order_type, customer_name, total_amount) VALUES (?,?,?,?)',
      [table_id || null, order_type || 'dine-in', customer_name || 'Walk-in', total]
    );
    for (const it of priced) {
      await conn.query(
        'INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, subtotal) VALUES (?,?,?,?,?)',
        [order.insertId, it.menu_item_id, it.quantity, it.unit_price, it.subtotal]
      );
    }
    if (table_id) await conn.query("UPDATE restaurant_tables SET status='occupied' WHERE id=?", [table_id]);
    await conn.commit();
    res.status(201).json({ id: order.insertId, total_amount: total, message: 'Order created' });
  } catch (e) {
    if (conn) { try { await conn.rollback(); } catch {} }
    res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' });
  } finally { if (conn) conn.release(); }
});

// PUT /api/orders/:id/status  Body: { status }
router.put('/:id/status', async (req, res) => {
  const allowed = ['pending', 'preparing', 'ready', 'served', 'completed', 'cancelled'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ error: 'Invalid status' });
  try {
    await pool.query('UPDATE orders SET status=? WHERE id=?', [req.body.status, req.params.id]);
    res.json({ message: 'Order status updated' });
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

// POST /api/orders/:id/payment  Body: { method, amount }
router.post('/:id/payment', async (req, res) => {
  try {
    await pool.query('INSERT INTO payments (order_id, method, amount) VALUES (?,?,?)',
      [req.params.id, req.body.method || 'cash', req.body.amount]);
    await pool.query("UPDATE orders SET status='completed' WHERE id=?", [req.params.id]);
    res.json({ message: 'Payment recorded, order completed' });
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

module.exports = router;
