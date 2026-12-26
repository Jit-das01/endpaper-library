function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function OverdueTab({ loans, onReturn }) {
  return (
    <>
      <h2>Overdue</h2>
      <p className="sub">Loans past their due date.</p>

      {loans.length === 0 ? (
        <div className="empty"><i>Nothing overdue</i>Every borrowed book is within its due date.</div>
      ) : (
        <div className="rows">
          {loans.map((l) => {
            const days = Math.round((new Date() - new Date(l.due_date)) / 86400000);
            return (
              <div className="row" key={l.id}>
                <div className="avatar" style={{ background: 'var(--rust-light)', color: 'var(--rust)' }}>{l.book_title?.[0] || '?'}</div>
                <div className="main">
                  <div className="name">{l.book_title}</div>
                  <div className="detail">{l.member_name} · issued {fmtDate(l.issue_date)}</div>
                </div>
                <div className="stamp overdue">{days} day{days === 1 ? '' : 's'} overdue</div>
                <div className="rowactions">
                  <button onClick={() => onReturn(l.id)}>Return</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
