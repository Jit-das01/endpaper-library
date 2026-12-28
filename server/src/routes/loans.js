import { Router } from 'express';
import { pool } from '../db.js';
import { asyncHandler } from '../asyncHandler.js';
import { parseId, validateLoan } from '../validators.js';
import { MAX_RENEWALS, RENEWAL_DAYS, renewalBlocker } from '../renewal.js';

const router = Router();

// Fine charged per day for a late book, in rupees (override with FINE_PER_DAY).
const FINE_PER_DAY = Number(process.env.FINE_PER_DAY) || 2;

// GET /api/loans?status=active|overdue|all
// Every loan includes days_overdue and fine (0 when returned on time).
router.get('/', asyncHandler(async (req, res) => {
  const { status } = req.query;
  let where = '';
  if (status === 'active') where = 'WHERE l.return_date IS NULL';
  else if (status === 'overdue') where = "WHERE l.return_date IS NULL AND l.due_date < CURRENT_DATE";

  const { rows } = await pool.query(
    `SELECT l.*, b.title AS book_title, m.name AS member_name,
       GREATEST(COALESCE(l.return_date, CURRENT_DATE) - l.due_date, 0) AS days_overdue,
       GREATEST(COALESCE(l.return_date, CURRENT_DATE) - l.due_date, 0) * $1::numeric AS fine
     FROM loans l
     JOIN books b ON b.id = l.book_id
     JOIN members m ON m.id = l.member_id
     ${where}
     ORDER BY l.due_date ASC`,
    [FINE_PER_DAY]
  );
  res.json(rows);
}));

// Maximum books a member can hold at once (override with MAX_ACTIVE_LOANS).
const MAX_ACTIVE_LOANS = Number(process.env.MAX_ACTIVE_LOANS) || 5;

// POST /api/loans — issue a book
// Runs in a transaction and locks the book row, so two librarians issuing
// the last copy at the same time cannot both succeed.
router.post('/', asyncHandler(async (req, res) => {
  const { value, error } = validateLoan(req.body);
  if (error) return res.status(400).json({ error });
  const { bookId, memberId, periodDays } = value;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: bookRows } = await client.query(
      'SELECT id, copies FROM books WHERE id = $1 FOR UPDATE',
      [bookId]
    );
    if (!bookRows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Book not found' });
    }

    const { rows: memberRows } = await client.query('SELECT id FROM members WHERE id = $1', [memberId]);
    if (!memberRows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Member not found' });
    }

    const { rows: counts } = await client.query(
      `SELECT
         COUNT(*) FILTER (WHERE book_id = $1)::int AS book_out,
         COUNT(*) FILTER (WHERE member_id = $2)::int AS member_out
       FROM loans WHERE return_date IS NULL AND (book_id = $1 OR member_id = $2)`,
      [bookId, memberId]
    );
    if (bookRows[0].copies - counts[0].book_out <= 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'No copies available' });
    }
    if (counts[0].member_out >= MAX_ACTIVE_LOANS) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `This member already has ${MAX_ACTIVE_LOANS} books on loan` });
    }

    const { rows } = await client.query(
      `INSERT INTO loans (book_id, member_id, issue_date, due_date)
       VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + $3::int)
       RETURNING *`,
      [bookId, memberId, periodDays]
    );
    await client.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}));

// PUT /api/loans/:id/return
router.put('/:id/return', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid loan id' });
  const { rows } = await pool.query(
    `UPDATE loans SET return_date = CURRENT_DATE WHERE id = $1 AND return_date IS NULL RETURNING *`,
    [id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Active loan not found' });
  res.json(rows[0]);
}));

// PUT /api/loans/:id/renew — extend the due date by RENEWAL_DAYS
// A single conditional UPDATE, so two clicks at once cannot exceed MAX_RENEWALS.
router.put('/:id/renew', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid loan id' });

  const { rows } = await pool.query(
    `UPDATE loans SET due_date = due_date + $2::int, renewals = renewals + 1
     WHERE id = $1 AND return_date IS NULL AND due_date >= CURRENT_DATE AND renewals < $3
     RETURNING *`,
    [id, RENEWAL_DAYS, MAX_RENEWALS]
  );
  if (rows.length) return res.json(rows[0]);

  // Nothing updated: work out why, so the message is useful.
  const { rows: found } = await pool.query(
    `SELECT *, GREATEST(CURRENT_DATE - due_date, 0) AS days_overdue FROM loans WHERE id = $1`,
    [id]
  );
  if (!found.length) return res.status(404).json({ error: 'Loan not found' });
  res.status(400).json({ error: renewalBlocker(found[0]) || 'This loan cannot be renewed' });
}));

export default router;
