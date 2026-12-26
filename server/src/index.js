import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import booksRouter from './routes/books.js';
import membersRouter from './routes/members.js';
import loansRouter from './routes/loans.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/books', booksRouter);
app.use('/api/members', membersRouter);
app.use('/api/loans', loansRouter);

// Map common PostgreSQL error codes to useful HTTP responses.
app.use((err, req, res, next) => {
  if (err.code === '22P02') return res.status(400).json({ error: 'Invalid id or value' });
  if (err.code === '23503') return res.status(409).json({ error: 'This record is still referenced by another record' });
  if (err.code === '23505') return res.status(409).json({ error: 'A record with these details already exists' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => {
  console.log(`Endpaper API listening on http://localhost:${PORT}`);
});
