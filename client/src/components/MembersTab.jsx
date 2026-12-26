import { useState } from 'react';
import Modal from './Modal.jsx';

const BLANK = { name: '', email: '', phone: '' };

export default function MembersTab({ members, onCreate, onUpdate, onRemove }) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState('');

  const filtered = members.filter((m) => {
    const q = query.toLowerCase();
    return !q || m.name.toLowerCase().includes(q) || (m.email || '').toLowerCase().includes(q);
  });

  function openNew() { setForm(BLANK); setEditing({}); setError(''); }
  function openEdit(m) { setForm({ ...m }); setEditing(m); setError(''); }
  function close() { setEditing(null); }

  async function save() {
    if (!form.name.trim()) { setError('Enter a name'); return; }
    try {
      if (editing?.id) await onUpdate(editing.id, form);
      else await onCreate(form);
      close();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <h2>Members</h2>
      <p className="sub">Everyone registered to borrow from the library.</p>

      <div className="toolbar">
        <input className="search" placeholder="Search by name or email" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button onClick={openNew}>+ Add member</button>
      </div>

      {filtered.length === 0 ? (
        <div className="empty"><i>No members yet</i>Register a member to issue books.</div>
      ) : (
        <div className="rows">
          {filtered.map((m) => {
            const initials = m.name.split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();
            return (
              <div className="row" key={m.id}>
                <div className="avatar">{initials}</div>
                <div className="main">
                  <div className="name">{m.name}</div>
                  <div className="detail">{m.email || 'no email'}{m.phone ? ` · ${m.phone}` : ''}</div>
                </div>
                <div className={`stamp ${m.active_loans > 0 ? 'ok' : ''}`}>{m.active_loans} on loan</div>
                <div className="rowactions">
                  <button className="secondary" onClick={() => openEdit(m)}>Edit</button>
                  <button className="danger" onClick={() => onRemove(m.id)}>Remove</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!editing} onClose={close}>
        <h3>{editing?.id ? 'Edit member' : 'Add a member'}</h3>
        <div className="field"><label>Full name</label>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Anit Dey" />
        </div>
        <div className="field"><label>Email</label>
          <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@email.com" />
        </div>
        <div className="field"><label>Phone</label>
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Optional" />
        </div>
        {error && <div className="error-text" style={{ display: 'block' }}>{error}</div>}
        <div className="actions">
          <button className="secondary" onClick={close}>Cancel</button>
          <button onClick={save}>{editing?.id ? 'Save changes' : 'Add member'}</button>
        </div>
      </Modal>
    </>
  );
}
