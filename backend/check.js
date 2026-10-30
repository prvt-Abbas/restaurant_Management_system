// Diagnose the exact port / database mismatch that caused:
//   backend: "Unknown database 'restaurant_db'"
//   mysql CLI: "Duplicate entry '1' for restaurant_tables"
// Usage, from backend/:  npm run check
// This prints host, port and database ONLY - never the password.
const mysql = require('mysql2/promise');
require('dotenv').config();

const cfg = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  port: process.env.DB_PORT || 3307,
  database: process.env.DB_NAME || 'restaurant_db'
};
console.log(`Checking ${cfg.user}@${cfg.host}:${cfg.port} / ${cfg.database} ...`);

async function tryPort(port) {
  const conn = await mysql.createConnection({
    host: cfg.host, user: cfg.user, password: process.env.DB_PASSWORD || '', port
  });
  try {
    const [dbs] = await conn.query('SHOW DATABASES');
    const hasDb = dbs.some(r => Object.values(r)[0] === cfg.database);
    if (!hasDb) return { port, hasDb, counts: null };
    const [[menu]] = await conn.query(`SELECT COUNT(*) AS n FROM ${cfg.database}.menu_items`);
    const [[tables]] = await conn.query(`SELECT COUNT(*) AS n FROM ${cfg.database}.restaurant_tables`);
    return { port, hasDb, counts: { menu: menu.n, tables: tables.n } };
  } finally { await conn.end(); }
}

(async () => {
  try {
    const r = await tryPort(cfg.port);
    console.log(`Port ${r.port}: restaurant_db exists = ${r.hasDb}` + (r.counts ? `, menu_items=${r.counts.menu}, restaurant_tables=${r.counts.tables}` : ''));
    if (!r.hasDb) {
      const alt = cfg.port == 3307 ? 3306 : 3307;
      try {
        const r2 = await tryPort(alt);
        console.log(`Port ${alt}: restaurant_db exists = ${r2.hasDb}` + (r2.counts ? `, menu_items=${r2.counts.menu}, restaurant_tables=${r2.counts.tables}` : ''));
        if (r2.hasDb) console.log(`FIX: Your database is on port ${alt}, not ${cfg.port}. Set DB_PORT=${alt} in backend/.env, then run npm run setup and npm start.`);
        else console.log('Database is on neither port. Run: npm run setup');
      } catch (e) { console.log(`Port ${alt}: cannot connect (${e.code || e.message})`); }
    } else if (r.counts && (r.counts.menu !== 12 || r.counts.tables !== 8)) {
      console.log('Counts are not 12 / 8 - duplicates from repeated imports. Run: npm run setup (schema is now idempotent, it will fix counts on a fresh database; if counts stay wrong, drop the database once and run setup once).');
    } else {
      console.log('OK: database looks correct. Now run: npm start');
    }
  } catch (e) {
    console.error(`Cannot connect to port ${cfg.port}: ${e.code || e.message}`);
    const alt = cfg.port == 3307 ? 3306 : 3307;
    try {
      const r2 = await tryPort(alt);
      console.log(`But port ${alt} DOES connect, restaurant_db exists = ${r2.hasDb}` + (r2.counts ? `, menu_items=${r2.counts.menu}, restaurant_tables=${r2.counts.tables}` : ''));
      if (r2.hasDb) console.log(`FIX: Your database is on port ${alt}, not ${cfg.port}. Set DB_PORT=${alt} in backend/.env, then run npm run setup and npm start.`);
    } catch (e2) { console.log(`Port ${alt} also cannot connect (${e2.code || e2.message}). Check: MySQL is running, DB_USER/DB_PASSWORD in backend/.env are correct.`); }
    process.exit(1);
  }
})();
