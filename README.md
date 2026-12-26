# Endpaper — Library Management System

Full-stack rebuild: React (Vite) frontend + Node/Express backend + PostgreSQL.
Same shape as CampusSync — `client/` deploys to Vercel, `server/` deploys to Render.

```
endpaper-library/
├── client/          React (Vite) frontend
└── server/          Express API + PostgreSQL
```

## 1. Open in VS Code

```bash
git clone <your-repo-url>   # or just open this folder
code endpaper-library
```

Recommended extensions (VS Code will prompt you): **ESLint**, **PostgreSQL** (by Chris Kolkman or similar), **Thunder Client** (for testing the API without leaving VS Code).

## 2. Set up PostgreSQL

Easiest local option — install Postgres, then:

```bash
createdb endpaper
psql endpaper -f server/schema.sql
```

Or use a free hosted instance (Neon, Supabase, Render Postgres) and skip local install — just paste the connection string into `.env` in step 3.

## 3. Backend setup

```bash
cd server
cp .env.example .env
# edit .env — set DATABASE_URL to your local or hosted Postgres connection string
npm install
npm run dev
```

Server runs on `http://localhost:4000`. Open a **second VS Code terminal** (`` Ctrl+` `` then the `+` icon) for the frontend so both stay running side by side.

## 4. Frontend setup

```bash
cd client
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and talks to the API at `http://localhost:4000`. Open that URL in your browser.

## 5. Deploying later (same pattern as CampusSync)

- **server/** → Render (Node web service). Set `DATABASE_URL` in Render's environment variables, and run `schema.sql` against your production database once.
- **client/** → Vercel. Set the environment variable `VITE_API_URL` to your deployed Render URL.

## Project structure

```
server/
  src/
    index.js          Express app entry
    db.js              PostgreSQL connection pool
    routes/
      books.js         CRUD for the catalog
      members.js       CRUD for members
      loans.js         Issue / return / overdue logic
  schema.sql            Table definitions
  .env.example

client/
  src/
    api.js              Fetch wrapper for the backend
    App.jsx              Tab layout + routing between views
    components/
      CatalogTab.jsx
      MembersTab.jsx
      CirculationTab.jsx
      OverdueTab.jsx
      Modal.jsx
    styles.css
```
