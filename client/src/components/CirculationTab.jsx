import { useState } from 'react';
import Modal from './Modal.jsx';

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function CirculationTab({ loans, books, members, onIssue, onReturn, onRenew }) {
  const [issuing, setIssuing] = useState(false);
  const [bookId, setBookId] = useState('');
  const [memberId, setMemberId] = useState('');
  const [period, setPeriod] = useState(14);
  const [error, setError] = useState('');

  const availableBooks = books.filter((b) => b.available > 0);
  const today = new Date().toISOString().slice(0, 10);

  function openIssue() {
    setBookId(availableBooks[0]?.id || '');
    setMemberId(members[0]?.id || '');
    setPeriod(14);
    setError('');
    setIssuing(true);
  }

  async function confirmIssue() {
    if (!bookId || !memberId) { setError('Choose a book and a member'); return; }
    try {
      await onIssue({ bookId, memberId, periodDays: period });
      setIssuing(false);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <h2>Circulation desk</h2>
      <p className="sub">Books currently checked out, stamped with their due date.</p>

      <div className="toolbar">
        <button onClick={openIssue}>+ Issue a book</button>
      </div>

      {loans.length === 0 ? (
        <div className="empty"><i>The desk is quiet</i>Issue a book to open a loan.</div>
      ) : (
        <div className="rows">
          {loans.map((l) => {
            const overdue = l.due_date < today;
            const days = Math.round((new Date(l.due_date) - new Date(today)) / 86400000);
            return (
              <div className="row" key={l.id}>
                <div className="avatar" style={{ background: overdue ? 'var(--rust-light)' : 'var(--sage-light)', color: overdue ? 'var(--rust)' : '#2E4A31' }}>
                  {l.book_title?.[0] || '?'}
                </div>
                <div className="main">
                  <div className="name">{l.book_title}</div>
                  <div className="detail">{l.member_name} · issued {fmtDate(l.issue_date)}{l.renewals > 0 && ` · renewed ${l.renewals}×`}</div>
                </div>
                <div className={`stamp ${overdue ? 'overdue' : 'ok'}`}>
                  {overdue ? `${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} overdue` : `due ${fmtDate(l.due_date)}`}
                </div>
                <div className="rowactions">
                  {!overdue && <button className="secondary" onClick={() => onRenew(l.id)}>Renew</button>}
                  <button onClick={() => onReturn(l.id)}>Return</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={issuing} onClose={() => setIssuing(false)}>
        {members.length === 0 || availableBooks.length === 0 ? (
          <>
            <h3>Issue a book</h3>
            <p style={{ fontSize: 14, color: 'var(--ink-soft)' }}>
              {members.length === 0 && 'Add a member first. '}
              {availableBooks.length === 0 && 'No copies are currently available to lend.'}
            </p>
            <div className="actions"><button className="secondary" onClick={() => setIssuing(false)}>Close</button></div>
          </>
        ) : (
          <>
            <h3>Issue a book</h3>
            <div className="field"><label>Book</label>
              <select value={bookId} onChange={(e) => setBookId(e.target.value)}>
                {availableBooks.map((b) => <option key={b.id} value={b.id}>{b.title} ({b.available} available)</option>)}
              </select>
            </div>
            <div className="field"><label>Member</label>
              <select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="field"><label>Loan period</label>
              <select value={period} onChange={(e) => setPeriod(parseInt(e.target.value, 10))}>
                <option value={7}>7 days</option>
                <option value={14}>14 days</option>
                <option value={21}>21 days</option>
                <option value={30}>30 days</option>
              </select>
            </div>
            {error && <div className="error-text" style={{ display: 'block' }}>{error}</div>}
            <div className="actions">
              <button className="secondary" onClick={() => setIssuing(false)}>Cancel</button>
              <button onClick={confirmIssue}>Stamp and issue</button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
