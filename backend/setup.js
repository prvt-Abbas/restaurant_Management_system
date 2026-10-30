// One-command database setup - no mysql.exe, no PowerShell redirection needed.
// Usage, from the backend folder:
//   1. Copy .env.example to .env and put your MySQL root password in DB_PASSWORD
//   2. npm run setup
// This creates restaurant_db (if missing) and runs database/schema.sql.
// The schema is now idempotent, so running setup again is safe - it will not
// duplicate menu items or tables.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function main() {
  const schemaPath = path.join(__dirname, '../database/schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  // Connect without a database first, so CREATE DATABASE works even if
  // restaurant_db does not exist yet.
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3307,
    multipleStatements: true
  });

  try {
    await conn.query(sql);
    const [[menu]] = await conn.query('SELECT COUNT(*) AS n FROM restaurant_db.menu_items');
    const [[tables]] = await conn.query('SELECT COUNT(*) AS n FROM restaurant_db.restaurant_tables');
    console.log(`Database setup complete: restaurant_db is ready. Menu items: ${menu.n}, Tables: ${tables.n}`);
    if (menu.n !== 12 || tables.n !== 8) console.log('Warning: expected 12 menu items and 8 tables. Check the counts above.');
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Setup failed:', err.code || err.sqlMessage || err.message || 'Unknown error');
  console.error('Check backend/.env: DB_HOST, DB_USER, DB_PASSWORD and that MySQL is running.');
  process.exit(1);
});
