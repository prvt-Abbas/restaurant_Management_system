@echo off
REM FIXED version - one-click Windows setup.
REM 1. Copy backend\.env.example to backend\.env if you do not have backend\.env yet.
REM 2. In backend\.env, set DB_PASSWORD to your MySQL root password.
REM    DB_PORT is 3307 in this copy because that is the port your db.js used.
REM    If your MySQL actually runs on 3306, change DB_PORT in .env to 3306.
REM    Do NOT use mysql.exe or schema.sql manually anymore - npm run setup does it.
REM 3. Double-click this file.
cd /d %~dp0backend
call npm install
call npm run check
call npm run setup
call npm start
pause
