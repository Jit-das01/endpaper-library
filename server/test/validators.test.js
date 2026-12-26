import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseId, validateBook, validateMember, validateLoan } from '../src/validators.js';

test('parseId accepts positive integers only', () => {
  assert.equal(parseId('7'), 7);
  assert.equal(parseId(12), 12);
  for (const bad of ['0', '-3', '1.5', 'abc', '', null, undefined]) {
    assert.equal(parseId(bad), null, `expected ${String(bad)} to be rejected`);
  }
});

test('validateBook trims text and applies defaults', () => {
  const { value, error } = validateBook({ title: '  Dune ', author: 'Frank Herbert', copies: '3' });
  assert.equal(error, undefined);
  assert.deepEqual(value, { title: 'Dune', author: 'Frank Herbert', isbn: null, genre: 'Other', copies: 3 });
});

test('validateBook rejects missing fields and bad copy counts', () => {
  assert.match(validateBook({ author: 'A', copies: 1 }).error, /Title is required/);
  assert.match(validateBook({ title: 'T', copies: 1 }).error, /Author is required/);
  assert.match(validateBook({ title: 'T', author: 'A', copies: 0 }).error, /Copies/);
  assert.match(validateBook({ title: 'T', author: 'A', copies: 2.5 }).error, /Copies/);
  assert.match(validateBook({ title: 'T', author: 'A', copies: 5000 }).error, /Copies/);
  assert.match(validateBook({ title: 'x'.repeat(201), author: 'A', copies: 1 }).error, /200/);
});

test('validateBook copes with an empty body', () => {
  assert.ok(validateBook().error);
  assert.ok(validateBook({}).error);
});

test('validateMember checks email and phone formats', () => {
  assert.deepEqual(validateMember({ name: ' Asha ', email: 'a@b.co', phone: '+91 98765-43210' }).value, {
    name: 'Asha',
    email: 'a@b.co',
    phone: '+91 98765-43210',
  });
  assert.match(validateMember({ name: 'Asha', email: 'not-an-email' }).error, /Email/);
  assert.match(validateMember({ name: 'Asha', phone: 'call me' }).error, /Phone/);
  assert.match(validateMember({ email: 'a@b.co' }).error, /Name is required/);
  assert.deepEqual(validateMember({ name: 'Ravi' }).value, { name: 'Ravi', email: null, phone: null });
});

test('validateLoan defaults to 14 days and rejects bad ids or periods', () => {
  assert.deepEqual(validateLoan({ bookId: '2', memberId: 5 }).value, { bookId: 2, memberId: 5, periodDays: 14 });
  assert.equal(validateLoan({ bookId: 2, memberId: 5, periodDays: 7 }).value.periodDays, 7);
  assert.match(validateLoan({ memberId: 5 }).error, /book/);
  assert.match(validateLoan({ bookId: 'abc', memberId: 5 }).error, /book/);
  assert.match(validateLoan({ bookId: 1 }).error, /member/);
  assert.match(validateLoan({ bookId: 1, memberId: 1, periodDays: 0 }).error, /period/);
  assert.match(validateLoan({ bookId: 1, memberId: 1, periodDays: 90 }).error, /period/);
});
