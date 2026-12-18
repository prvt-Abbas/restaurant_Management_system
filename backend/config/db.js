const mysql = require('mysql2/promise');
require('dotenv').config();

// Connection pool to MySQL (Data Tier)
// CRITICAL FIX: This port MUST match the MySQL server the user actually runs.
// The user's copy had DB_PORT=3307 here, but .env.example said 3306.
// If backend and the mysql CLI use different ports, they talk to different
// servers: one sees restaurant_db, the other says "Unknown database".
// Both backend and setup.js now read the SAME .env file, so set DB_PORT
// once in .env and do not use the mysql CLI separately.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'restaurant_db',
  port: process.env.DB_PORT || 3307,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  allowPublicKeyRetrieval: true
});

// FIX: A failed idle connection used to throw unhandled and crash Node
// with ER_BAD_DB_ERROR. Log it instead of crashing the whole server.
pool.on('error', (err) => {
  console.error('MySQL pool error (server keeps running):', err.code || err.message);
});

module.exports = pool;
