const express = require('express');
const cors = require('cors');
require('dotenv').config();
const path = require('path');


const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));


// Routes = Application Tier API
app.use('/api/auth', require('./routes/auth'));
app.use('/api/menu', require('./routes/menu'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/tables', require('./routes/tables'));
app.use('/api/dashboard', require('./routes/dashboard'));

app.get('/api/health', (req, res) => res.json({ status: 'OK', message: 'Restaurant API is running' }));

// FIX: Express 4 does not catch async route errors by itself, and an
// unhandled rejection used to kill the server. Return a JSON error instead.
app.use((err, req, res, next) => {
  console.error('API error:', err);
  res.status(500).json({ error: err.sqlMessage || err.message || err.code || 'Server error' });
});
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection (server keeps running):', err && (err.sqlMessage || err.message || err.code));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
