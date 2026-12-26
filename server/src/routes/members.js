import { Router } from 'express';
import { pool } from '../db.js';
import { asyncHandler } from '../asyncHandler.js';
import { parseId, validateMember } from '../validators.js';

const router = Router();

// GET /api/members — with count of active loans
router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`
    SELECT m.*, COALESCE(l.active_loans, 0) AS active_loans
    FROM members m
    LEFT JOIN (
      SELECT member_id, COUNT(*) AS active_loans
      FROM loans WHERE return_date IS NULL
      GROUP BY member_id
    ) l ON l.member_id = m.id
    ORDER BY m.name ASC
  `);
  res.json(rows);
}));

// POST /api/members
router.post('/', asyncHandler(async (req, res) => {
  const { value, error } = validateMember(req.body);
  if (error) return res.status(400).json({ error });
  const { rows } = await pool.query(
    `INSERT INTO members (name, email, phone) VALUES ($1,$2,$3) RETURNING *`,
    [value.name, value.email, value.phone]
  );
  res.status(201).json(rows[0]);
}));

// PUT /api/members/:id
router.put('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid member id' });
  const { value, error } = validateMember(req.body);
  if (error) return res.status(400).json({ error });
  const { rows } = await pool.query(
    `UPDATE members SET name=$1, email=$2, phone=$3 WHERE id=$4 RETURNING *`,
    [value.name, value.email, value.phone, id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Member not found' });
  res.json(rows[0]);
}));

// DELETE /api/members/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid member id' });
  const { rows: loanRows } = await pool.query(
    `SELECT COUNT(*) FROM loans WHERE member_id = $1 AND return_date IS NULL`,
    [id]
  );
  if (parseInt(loanRows[0].count, 10) > 0) {
    return res.status(400).json({ error: "Can't remove — this member has a book on loan" });
  }
  await pool.query(`DELETE FROM members WHERE id = $1`, [id]);
  res.status(204).end();
}));

export default router;
