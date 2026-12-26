// Small, dependency-free request validation helpers.
// Each validator returns { value } on success or { error } with a message.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+()\-\s]{6,20}$/;

export function parseId(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function cleanString(raw, { max, required = false, label }) {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return required ? { error: `${label} is required` } : { value: null };
  if (text.length > max) return { error: `${label} must be ${max} characters or fewer` };
  return { value: text };
}

export function validateBook(body = {}) {
  const title = cleanString(body.title, { max: 200, required: true, label: 'Title' });
  if (title.error) return title;
  const author = cleanString(body.author, { max: 120, required: true, label: 'Author' });
  if (author.error) return author;
  const isbn = cleanString(body.isbn, { max: 20, label: 'ISBN' });
  if (isbn.error) return isbn;
  const genre = cleanString(body.genre, { max: 50, label: 'Genre' });
  if (genre.error) return genre;

  const copies = Number(body.copies);
  if (!Number.isInteger(copies) || copies < 1 || copies > 1000) {
    return { error: 'Copies must be a whole number from 1 to 1000' };
  }
  return {
    value: {
      title: title.value,
      author: author.value,
      isbn: isbn.value,
      genre: genre.value || 'Other',
      copies,
    },
  };
}

export function validateMember(body = {}) {
  const name = cleanString(body.name, { max: 100, required: true, label: 'Name' });
  if (name.error) return name;
  const email = cleanString(body.email, { max: 120, label: 'Email' });
  if (email.error) return email;
  if (email.value && !EMAIL_RE.test(email.value)) return { error: 'Email address is not valid' };
  const phone = cleanString(body.phone, { max: 20, label: 'Phone' });
  if (phone.error) return phone;
  if (phone.value && !PHONE_RE.test(phone.value)) return { error: 'Phone number is not valid' };
  return { value: { name: name.value, email: email.value, phone: phone.value } };
}

export function validateLoan(body = {}) {
  const bookId = parseId(body.bookId);
  const memberId = parseId(body.memberId);
  if (!bookId) return { error: 'A valid book is required' };
  if (!memberId) return { error: 'A valid member is required' };

  let periodDays = 14;
  if (body.periodDays !== undefined && body.periodDays !== null && body.periodDays !== '') {
    periodDays = Number(body.periodDays);
    if (!Number.isInteger(periodDays) || periodDays < 1 || periodDays > 60) {
      return { error: 'Loan period must be a whole number of days from 1 to 60' };
    }
  }
  return { value: { bookId, memberId, periodDays } };
}
