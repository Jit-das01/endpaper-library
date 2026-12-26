import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import booksRouter from './routes/books.js';
import membersRouter from './routes/members.js';
import loansRouter from './routes/loans.js';
import { pool } from './db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json({ limit: '100kb' }));

// Health check: also confirms the database is reachable.
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: 'up' });
  } catch {
    res.status(503).json({ ok: false, database: 'down' });
  }
});

app.use('/api/books', booksRouter);
app.use('/api/members', membersRouter);
app.use('/api/loans', loansRouter);

// Map common PostgreSQL error codes to useful HTTP responses.
app.use((err, req, res, next) => {
  // Errors raised by express.json(): oversized or malformed request bodies.
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  if (err.code === '22P02') return res.status(400).json({ error: 'Invalid id or value' });
  if (err.code === '23503') return res.status(409).json({ error: 'This record is still referenced by another record' });
  if (err.code === '23505') return res.status(409).json({ error: 'A record with these details already exists' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

const server = app.listen(PORT, () => {
  console.log(`Endpaper API listening on http://localhost:${PORT}`);
});

// Close the HTTP server and database pool cleanly on Ctrl+C or a platform restart.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}
