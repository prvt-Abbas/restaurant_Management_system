const express = require('express');
const pool = require('../config/db');
const router = express.Router();

// GET /api/dashboard - today's sales, active orders, low stock
router.get('/', async (req, res) => {
  try {
    const [[sales]] = await pool.query(
      `SELECT COALESCE(SUM(total_amount),0) AS today_sales, COUNT(*) AS today_orders
       FROM orders WHERE DATE(created_at) = CURDATE() AND status != 'cancelled'`
    );
    const [[active]] = await pool.query(
      `SELECT COUNT(*) AS active_orders FROM orders
       WHERE status IN ('pending','preparing','ready')`
    );
    const [[menu]] = await pool.query('SELECT COUNT(*) AS menu_items FROM menu_items');
    const [lowStock] = await pool.query(
      'SELECT * FROM inventory_items WHERE quantity <= low_stock_threshold'
    );
    const [topItems] = await pool.query(
      `SELECT m.name, SUM(oi.quantity) AS sold
       FROM order_items oi JOIN menu_items m ON m.id = oi.menu_item_id
       GROUP BY m.name ORDER BY sold DESC LIMIT 5`
    );
    res.json({ ...sales, ...active, ...menu, lowStock, topItems });
  } catch (e) { res.status(500).json({ error: e.sqlMessage || e.message || e.code || 'Database error' }); }
});

module.exports = router;
