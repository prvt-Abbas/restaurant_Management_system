# FIXED VERSION - Read this first

## What was wrong in the uploaded zip (deep analysis)

1. **Port mismatch - the root cause of the two opposite errors.**
   Your `backend/config/db.js` used port 3307, but `backend/.env.example` said 3306.
   If the backend and the mysql CLI use different ports, they talk to different
   MySQL servers: one sees `restaurant_db`, the other says "Unknown database".
   Fix: backend, setup and check now ALL read the same `backend/.env` file.
   Set `DB_PORT` once there. This copy defaults to 3307 (your db.js value).
   Change it to 3306 only if your MySQL actually runs on 3306.

2. **Schema was not safe to run twice.**
   `database/schema.sql` used plain INSERT for menu items, tables and inventory.
   Running it a second time duplicated menu items, failed with
   "Duplicate entry '1' for restaurant_tables", and stopped before inventory.
   Fix: menu and inventory names are now UNIQUE, and all seed inserts use
   ON DUPLICATE KEY UPDATE. Running setup again is now safe.

3. **Backend could crash on a database error.**
   `backend/routes/orders.js` called `pool.getConnection()` outside try/catch,
   and API errors returned an empty `{"error":""}` message.
   Fix: getConnection is inside try/catch with guarded rollback/release,
   all routes return `sqlMessage || message || code`, the pool has an error
   handler, and server.js has a global error handler so one bad DB call
   no longer kills the whole server.

4. **Frontend hid the real error.**
   `frontend/app.js` hardcoded `http://localhost:5000/api` and fell back
   silently to demo data. Fix: when served by the backend on :5000 it uses
   relative `/api`; otherwise it uses localhost:5000. The sidebar now shows
   the actual API address it tried, and demo data is labelled "NOT saved to MySQL".

5. **No one-command setup, and a 9.4 MB zip.**
   Your zip included `backend/node_modules`. Fix: node_modules removed
   (run `npm install` once). New scripts: `npm run check`, `npm run setup`.

## How to run this fixed version (Windows)

1. Extract this zip to a new folder (do not overwrite your old folder yet).
2. Copy `backend/.env.example` to `backend/.env`.
3. In `backend/.env`, set `DB_PASSWORD` to your MySQL root password.
   Leave `DB_PORT=3307` unless you know your MySQL is on 3306.
4. Double-click `run.bat`, OR in `backend/` run:
   ```
   npm install
   npm run check
   npm run setup
   npm start
   ```
   `npm run check` will tell you if the database is on the other port.
   `npm run setup` must print: Menu items: 12, Tables: 8.
5. Open `http://localhost:5000/`
   You should see "Connected to backend", not demo mode.
   Demo login: admin@restaurant.com / admin123

## Do NOT do these anymore
- Do NOT run `mysql -u root -p < database\schema.sql` manually.
- Do NOT run the schema import twice to "check" it.
- Do NOT put your real password in a zip you share. This fixed zip has no `.env` file in it.
