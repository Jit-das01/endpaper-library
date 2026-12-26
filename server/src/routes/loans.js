import { Router } from 'express';
import { pool } from '../db.js';
import { asyncHandler } from '../asyncHandler.js';
import { parseId, validateLoan } from '../validators.js';

const router = Router();

// GET /api/loans?status=active|overdue|all
router.get('/', asyncHandler(async (req, res) => {
  const { status } = req.query;
  let where = '';
  if (status === 'active') where = 'WHERE l.return_date IS NULL';
  else if (status === 'overdue') where = "WHERE l.return_date IS NULL AND l.due_date < CURRENT_DATE";

  const { rows } = await pool.query(`
    SELECT l.*, b.title AS book_title, m.name AS member_name
    FROM loans l
    JOIN books b ON b.id = l.book_id
    JOIN members m ON m.id = l.member_id
    ${where}
    ORDER BY l.due_date ASC
  `);
  res.json(rows);
}));

// POST /api/loans — issue a book
router.post('/', asyncHandler(async (req, res) => {
  const { value, error } = validateLoan(req.body);
  if (error) return res.status(400).json({ error });
  const { bookId, memberId, periodDays: days } = value;

  const { rows: bookRows } = await pool.query(
    `SELECT b.copies, b.copies - COALESCE(COUNT(l.id) FILTER (WHERE l.return_date IS NULL), 0) AS available
     FROM books b LEFT JOIN loans l ON l.book_id = b.id
     WHERE b.id = $1 GROUP BY b.id`,
    [bookId]
  );
  if (!bookRows.length) return res.status(404).json({ error: 'Book not found' });
  if (bookRows[0].available <= 0) return res.status(400).json({ error: 'No copies available' });

  const { rows } = await pool.query(
    `INSERT INTO loans (book_id, member_id, issue_date, due_date)
     VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + $3::int)
     RETURNING *`,
    [bookId, memberId, days]
  );
  res.status(201).json(rows[0]);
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

export default router;
