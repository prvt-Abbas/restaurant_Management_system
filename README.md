# Restaurant Management System — 3-Tier Web App

A complete restaurant system with a modern UI, a Node.js API, and MySQL.

## Architecture (3-Tier)

```
Tier 1 — Presentation (Frontend)
  frontend/index.html, styles.css, app.js
  Dashboard, Menu, New Order (POS), Orders, Tables

Tier 2 — Application (Backend API)
  backend/server.js + backend/routes/*.js
  Node.js + Express, REST API on http://localhost:5000/api

Tier 3 — Data (Database)
  database/schema.sql
  MySQL database: restaurant_db
```

## Folder Structure

```
restaurant-management-system/
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   ├── config/db.js
│   └── routes/
│       ├── auth.js
│       ├── menu.js
│       ├── orders.js
│       ├── tables.js
│       └── dashboard.js
├── database/
│   └── schema.sql
└── README.md
```

## What You Need Before Running

1. **Node.js 18+** — check with `node -v`
2. **MySQL 8+** — running locally, or XAMPP (then MySQL runs on port 3306)
3. A code editor (VS Code recommended)

## Step 1 — Create the Database

Option A — Command line (replace `root` with your MySQL user):

```bash
mysql -u root -p < database/schema.sql
```

Option B — phpMyAdmin / MySQL Workbench:
Open `database/schema.sql`, copy all of it, paste it into a new SQL query tab, and run it.

This creates `restaurant_db` plus 8 tables:
`users, categories, menu_items, restaurant_tables, orders, order_items, payments, inventory_items`
— and seeds it with 5 categories, 12 menu items, 8 tables and demo stock.

## Step 2 — Configure the Backend

```bash
cd backend
npm install
cp .env.example .env
```

Now open `backend/.env` and set your real MySQL password:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=restaurant_db
DB_PORT=3306
PORT=5000
```

If you use XAMPP with no password, leave `DB_PASSWORD=` empty.

## Step 3 — Start the Backend API

```bash
npm start
```

You should see:

```
Server running on http://localhost:5000
```

Test it in a browser: `http://localhost:5000/api/health`
It should return `{"status":"OK", ...}`.

## Step 4 — Open the Frontend

No build step is needed. Just open this file in your browser:

```
frontend/index.html
```

Or, from the `frontend` folder, run a simple server:

```bash
npx serve .
# or
python -m http.server 8000
```

Then open `http://localhost:8000`.

If the backend is running, the sidebar will say **"Connected to backend"**.
If not, the UI still opens in demo mode so you can see the design.

## Demo Login

- Email: `admin@restaurant.com`
- Password: `admin123`
- Role: `admin`

## How to Use It

1. **Dashboard** — today's sales, active orders, top sellers, low-stock alerts
2. **Menu** — filter by category, search, add a new item, mark sold out, delete
3. **New Order** — pick items, choose a table and type (dine-in / takeaway / delivery), place the order
4. **Orders** — change status: pending → preparing → ready → served → completed, or pay to complete
5. **Tables** — click a table to cycle available → occupied → reserved

## API Endpoints

| Method | Endpoint | What it does |
|---|---|---|
| POST | /api/auth/login | Login |
| GET | /api/menu | All menu items |
| POST | /api/menu | Add menu item |
| PUT | /api/menu/:id/availability | Toggle sold out |
| DELETE | /api/menu/:id | Delete item |
| GET | /api/orders | All orders with items |
| POST | /api/orders | Create order (transaction-safe) |
| PUT | /api/orders/:id/status | Change order status |
| POST | /api/orders/:id/payment | Record payment, complete order |
| GET | /api/tables | All tables |
| PUT | /api/tables/:id/status | Change table status |
| GET | /api/dashboard | Sales + top items + low stock |

## Common Problems

**"Cannot connect to database" / ER_ACCESS_DENIED**
Your `.env` password is wrong. Check it, restart the backend after editing `.env`.

**"Unknown database restaurant_db"**
You skipped Step 1. Run `schema.sql` first.

**Frontend shows "Demo mode"**
The backend is not running on port 5000. Run `npm start` in `backend/` and refresh.

**Port 5000 already in use**
Change `PORT=5001` in `.env` and change `API` in `frontend/app.js` to `http://localhost:5001/api`.

## Next Features You Can Add

- JWT authentication instead of the demo login
- Kitchen Display Screen (auto-refreshing Orders tab)
- Bill printing (print the order card)
- Online ordering page for customers
- Daily sales report export to PDF/Excel
