import { Router } from 'express';
import { pool } from '../db.js';
import { asyncHandler } from '../asyncHandler.js';

const router = Router();

// GET /api/books — catalog with computed availability
router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`
    SELECT b.*,
      b.copies - COALESCE(l.out_count, 0) AS available
    FROM books b
    LEFT JOIN (
      SELECT book_id, COUNT(*) AS out_count
      FROM loans WHERE return_date IS NULL
      GROUP BY book_id
    ) l ON l.book_id = b.id
    ORDER BY b.title ASC
  `);
  res.json(rows);
}));

// POST /api/books
router.post('/', asyncHandler(async (req, res) => {
  const { title, author, isbn, genre, copies } = req.body;
  if (!title?.trim() || !author?.trim()) {
    return res.status(400).json({ error: 'Title and author are required' });
  }
  if (!copies || copies < 1) {
    return res.status(400).json({ error: 'Copies must be at least 1' });
  }
  const { rows } = await pool.query(
    `INSERT INTO books (title, author, isbn, genre, copies) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [title.trim(), author.trim(), isbn?.trim() || null, genre || 'Other', copies]
  );
  res.status(201).json(rows[0]);
}));

// PUT /api/books/:id
router.put('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, author, isbn, genre, copies } = req.body;

  const { rows: loanRows } = await pool.query(
    `SELECT COUNT(*) FROM loans WHERE book_id = $1 AND return_date IS NULL`,
    [id]
  );
  const onLoan = parseInt(loanRows[0].count, 10);
  if (copies < onLoan) {
    return res.status(400).json({ error: `${onLoan} cop${onLoan === 1 ? 'y is' : 'ies are'} on loan — copies can't go below that` });
  }

  const { rows } = await pool.query(
    `UPDATE books SET title=$1, author=$2, isbn=$3, genre=$4, copies=$5 WHERE id=$6 RETURNING *`,
    [title.trim(), author.trim(), isbn?.trim() || null, genre, copies, id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Book not found' });
  res.json(rows[0]);
}));

// DELETE /api/books/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rows: loanRows } = await pool.query(
    `SELECT COUNT(*) FROM loans WHERE book_id = $1 AND return_date IS NULL`,
    [id]
  );
  if (parseInt(loanRows[0].count, 10) > 0) {
    return res.status(400).json({ error: "Can't remove — a copy is on loan" });
  }
  await pool.query(`DELETE FROM books WHERE id = $1`, [id]);
  res.status(204).end();
}));

export default router;
