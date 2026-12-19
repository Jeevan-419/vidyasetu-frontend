# Vidyasetu Digital — Full-Stack School Management System

Converted from Python Flask + Vanilla JS to **Node.js + Express.js + React.js + PostgreSQL** with **JWT Authentication**.

> The original legacy application remains untouched inside `school-management-system-main/`.

## Folder Structure

- `backend/` — Node.js + Express.js REST API, PostgreSQL (`pg`) pool, and JWT authentication
- `frontend/` — React.js + Vite SPA preserving the original Vidyasetu Digital UI & themes
- `school-management-system-main/` — Original Flask application (preserved for reference)

## Prerequisites

- Node.js 18+ (tested on v26.13.0)
- PostgreSQL running with the existing `gurukul_dashboard` database (`admin_users`, `students`, `attendance`, `payment_history`, `teachers`)

## Configuration

Edit `backend/.env` if your PostgreSQL credentials differ:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=
DB_NAME=gurukul_dashboard
DB_SSL=false
JWT_SECRET=vidyasetu_digital_campus_jwt_secret_2026_change_in_prod
JWT_EXPIRES_IN=12h
CLIENT_ORIGIN=http://localhost:5173
```

## Running the Application

1. **Start the Express backend** (port `5000`):
   ```bash
   cd backend
   npm install
   npm start
   ```

2. **Start the React frontend** (port `5173`, proxies `/api` to `http://localhost:5000`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. Open `http://localhost:5173` and sign in with your existing admin account (default: `admin` / `admin123`).

## Running Backend Tests

```bash
cd backend
npm test
```
