// Renewal rules, kept separate from the route so they can be unit tested.

// How many times one loan can be renewed, and how many days each renewal adds.
export const MAX_RENEWALS = Number(process.env.MAX_RENEWALS) || 2;
export const RENEWAL_DAYS = Number(process.env.RENEWAL_DAYS) || 14;

// Returns the reason a loan cannot be renewed, or null when it can.
// `loan` needs return_date, renewals and days_overdue (0 when not late).
export function renewalBlocker(loan, max = MAX_RENEWALS) {
  if (loan.return_date) return 'This book has already been returned';
  if (loan.days_overdue > 0) return 'Overdue loans cannot be renewed. Return the book and pay the fine';
  if (loan.renewals >= max) return `This loan has already been renewed ${max} time${max === 1 ? '' : 's'}`;
  return null;
}
