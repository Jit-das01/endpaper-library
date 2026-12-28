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

Or start a ready-made database with Docker (the schema loads automatically):

```bash
docker compose up -d
# DATABASE_URL=postgres://endpaper:endpaper@localhost:5432/endpaper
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

## Configuration

Copy `server/.env.example` to `server/.env`.

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | none | PostgreSQL connection string |
| `PORT` | `4000` | API port |
| `CLIENT_ORIGIN` | `*` | Origin allowed by CORS (set to your deployed client URL) |
| `MAX_ACTIVE_LOANS` | `5` | Books one member can hold at once |
| `FINE_PER_DAY` | `2` | Late fine in rupees per day |
| `MAX_RENEWALS` | `2` | Times a single loan can be renewed |
| `RENEWAL_DAYS` | `14` | Days added to the due date by each renewal |

## Data model

```mermaid
erDiagram
    BOOKS ||--o{ LOANS : "is borrowed in"
    MEMBERS ||--o{ LOANS : "borrows"
    BOOKS {
        int id PK
        text title
        text author
        text isbn
        text genre
        int copies
    }
    MEMBERS {
        int id PK
        text name
        text email
        text phone
    }
    LOANS {
        int id PK
        int book_id FK
        int member_id FK
        date issue_date
        date due_date
        date return_date
    }
```

## API reference

All routes are under `/api` and return JSON. Errors look like `{ "error": "message" }`.

| Method | Path | What it does |
|---|---|---|
| GET | `/health` | Checks the API and database are up |
| GET | `/books` | Catalog with an `available` count per book |
| POST | `/books` | Add a book (`title`, `author`, `copies`, optional `isbn`, `genre`) |
| PUT | `/books/:id` | Edit a book. Copies cannot drop below the number on loan |
| DELETE | `/books/:id` | Remove a book that is not on loan |
| GET | `/members` | Members with their active loan count |
| POST | `/members` | Add a member (`name`, optional `email`, `phone`) |
| PUT | `/members/:id` | Edit a member |
| DELETE | `/members/:id` | Remove a member with no active loans |
| GET | `/loans?status=active\|overdue` | Loans with `days_overdue` and `fine` |
| POST | `/loans` | Issue a book (`bookId`, `memberId`, optional `periodDays`, 1 to 60) |
| PUT | `/loans/:id/return` | Mark a loan returned |
| PUT | `/loans/:id/renew` | Extend the due date. Refused when overdue or after `MAX_RENEWALS` renewals |

Renewing (`PUT /loans/:id/renew`) adds `RENEWAL_DAYS` to the due date, up to `MAX_RENEWALS` times, and is refused once a loan is overdue. Existing databases: re-run `psql endpaper -f server/schema.sql` to add the `renewals` column (it is safe to run again).

Issuing a loan runs in a transaction that locks the book row, so the last copy can never be issued twice. It returns `400` when no copy is available or the member has reached `MAX_ACTIVE_LOANS`.

## Tests and CI

```bash
cd server && npm test
```

Unit tests cover the request validators and use Node's built-in test runner. GitHub Actions runs the server tests and builds the client on every push and pull request.
