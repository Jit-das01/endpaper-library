import { useEffect, useState, useCallback } from 'react';
import { api } from './api.js';
import CatalogTab from './components/CatalogTab.jsx';
import MembersTab from './components/MembersTab.jsx';
import CirculationTab from './components/CirculationTab.jsx';
import OverdueTab from './components/OverdueTab.jsx';

function fmtToday() {
  return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function App() {
  const [tab, setTab] = useState('catalog');
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [activeLoans, setActiveLoans] = useState([]);
  const [overdueLoans, setOverdueLoans] = useState([]);
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  }, []);

  const refresh = useCallback(async () => {
    const [b, m, active, overdue] = await Promise.all([
      api.books.list(),
      api.members.list(),
      api.loans.list('active'),
      api.loans.list('overdue'),
    ]);
    setBooks(b);
    setMembers(m);
    setActiveLoans(active);
    setOverdueLoans(overdue);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh().catch((e) => { console.error(e); setLoading(false); showToast('Could not reach the server'); });
  }, [refresh]);

  async function withRefresh(fn, successMsg) {
    await fn();
    await refresh();
    if (successMsg) showToast(successMsg);
  }

  const tabs = [
    { id: 'catalog', label: 'Catalog', count: books.length },
    { id: 'members', label: 'Members', count: members.length },
    { id: 'circulation', label: 'Circulation desk', count: activeLoans.length },
    { id: 'overdue', label: 'Overdue', count: overdueLoans.length },
  ];

  return (
    <div className="wrap">
      <div className="masthead">
        <div>
          <h1>Endpaper</h1>
          <div className="tag">Library circulation register</div>
        </div>
        <div className="date-stamp"><b>{fmtToday()}</b>issued this day</div>
      </div>

      <div className="tabs">
        {tabs.map((t) => (
          <div key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}<span className="count">{t.count}</span>
          </div>
        ))}
      </div>

      <div className="panel">
        {loading ? (
          <div className="empty"><i>Loading the register…</i></div>
        ) : (
          <>
            {tab === 'catalog' && (
              <CatalogTab
                books={books}
                onCreate={(data) => withRefresh(() => api.books.create(data), 'Book added to catalog')}
                onUpdate={(id, data) => withRefresh(() => api.books.update(id, data), 'Book updated')}
                onRemove={(id) => withRefresh(() => api.books.remove(id), 'Book removed').catch((e) => showToast(e.message))}
              />
            )}
            {tab === 'members' && (
              <MembersTab
                members={members}
                onCreate={(data) => withRefresh(() => api.members.create(data), 'Member added')}
                onUpdate={(id, data) => withRefresh(() => api.members.update(id, data), 'Member updated')}
                onRemove={(id) => withRefresh(() => api.members.remove(id), 'Member removed').catch((e) => showToast(e.message))}
              />
            )}
            {tab === 'circulation' && (
              <CirculationTab
                loans={activeLoans}
                books={books}
                members={members}
                onIssue={(data) => withRefresh(() => api.loans.issue(data), 'Book issued')}
                onReturn={(id) => withRefresh(() => api.loans.return(id), 'Book returned')}
                onRenew={(id) => withRefresh(() => api.loans.renew(id), 'Loan renewed').catch((e) => showToast(e.message))}
              />
            )}
            {tab === 'overdue' && (
              <OverdueTab loans={overdueLoans} onReturn={(id) => withRefresh(() => api.loans.return(id), 'Book returned')} />
            )}
          </>
        )}
      </div>

      <div className={`toast ${toast ? 'show' : ''}`}>{toast}</div>
    </div>
  );
}
