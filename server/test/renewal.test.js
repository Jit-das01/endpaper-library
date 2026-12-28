import test from 'node:test';
import assert from 'node:assert/strict';
import { renewalBlocker } from '../src/renewal.js';

const loan = (over = {}) => ({ return_date: null, renewals: 0, days_overdue: 0, ...over });

test('an on-time loan with renewals left can be renewed', () => {
  assert.equal(renewalBlocker(loan(), 2), null);
  assert.equal(renewalBlocker(loan({ renewals: 1 }), 2), null);
});

test('a loan due today (0 days overdue) can still be renewed', () => {
  assert.equal(renewalBlocker(loan({ days_overdue: 0 }), 2), null);
});

test('overdue loans are refused', () => {
  assert.match(renewalBlocker(loan({ days_overdue: 1 }), 2), /Overdue/);
});

test('the renewal limit is enforced and worded for 1 or many', () => {
  assert.match(renewalBlocker(loan({ renewals: 2 }), 2), /2 times/);
  assert.match(renewalBlocker(loan({ renewals: 1 }), 1), /1 time\b/);
});

test('returned loans are refused', () => {
  assert.match(renewalBlocker(loan({ return_date: '2027-01-01' }), 2), /returned/);
});
