import { useState } from 'react';
import Modal from './Modal.jsx';

const SPINE_COLORS = {
  Fiction: '#1F3A2E', 'Non-fiction': '#B08D57', Science: '#5C7A5E', History: '#A6402D',
  Biography: '#3A4A6B', Fantasy: '#7A5C8E', Technology: '#1B2A4A', Poetry: '#8E6C5C', Other: '#8A8570',
};
const GENRES = Object.keys(SPINE_COLORS);

const BLANK = { title: '', author: '', isbn: '', genre: 'Fiction', copies: 1 };

export default function CatalogTab({ books, onCreate, onUpdate, onRemove }) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, {...} = edit
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState('');

  const filtered = books.filter((b) => {
    const q = query.toLowerCase();
    return !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || (b.isbn || '').includes(q);
  });

  const totalCopies = books.reduce((s, b) => s + b.copies, 0);
  const totalOut = books.reduce((s, b) => s + (b.copies - b.available), 0);

  function openNew() { setForm(BLANK); setEditing({}); setError(''); }
  function openEdit(book) { setForm({ ...book }); setEditing(book); setError(''); }
  function close() { setEditing(null); }

  async function save() {
    if (!form.title.trim() || !form.author.trim()) { setError('Enter a title and author'); return; }
    if (!form.copies || form.copies < 1) { setError('Copies must be at least 1'); return; }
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
      <h2>Catalog</h2>
      <p className="sub">Every title held by the library, with copies on hand.</p>

      <div className="stats">
        <div className="stat"><div className="num">{books.length}</div><div className="lbl">Titles</div></div>
        <div className="stat"><div className="num">{totalCopies}</div><div className="lbl">Total copies</div></div>
        <div className="stat"><div className="num">{totalOut}</div><div className="lbl">Checked out</div></div>
        <div className="stat"><div className="num">{totalCopies - totalOut}</div><div className="lbl">On the shelf</div></div>
      </div>

      <div className="toolbar">
        <input className="search" placeholder="Search title, author, or ISBN" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button onClick={openNew}>+ Add book</button>
      </div>

      {filtered.length === 0 ? (
        <div className="empty"><i>The shelf is empty</i>Add a title to start the catalog.</div>
      ) : (
        <div className="grid">
          {filtered.map((b) => (
            <div className="book" key={b.id}>
              <div className="spine" style={{ background: SPINE_COLORS[b.genre] || SPINE_COLORS.Other }} />
              <div className="title">{b.title}</div>
              <div className="author">{b.author}</div>
              <div className="meta">
                <div>ISBN {b.isbn || '—'}</div>
                <div>{b.genre || 'Other'} · {b.copies} cop{b.copies === 1 ? 'y' : 'ies'}</div>
              </div>
              <span className={`status-pill ${b.available > 0 ? 'status-available' : 'status-out'}`}>
                {b.available > 0 ? `${b.available} available` : 'all checked out'}
              </span>
              <div className="actions">
                <button className="secondary" onClick={() => openEdit(b)}>Edit</button>
                <button className="danger" onClick={() => onRemove(b.id)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={close}>
        <h3>{editing?.id ? 'Edit book' : 'Add a book'}</h3>
        <div className="field"><label>Title</label>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="The Housekeeper and the Professor" />
        </div>
        <div className="field"><label>Author</label>
          <input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} placeholder="Yoko Ogawa" />
        </div>
        <div className="field"><label>ISBN</label>
          <input value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} placeholder="978-0-000-00000-0" />
        </div>
        <div className="field"><label>Genre</label>
          <select value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })}>
            {GENRES.map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div className="field"><label>Copies held</label>
          <input type="number" min="1" value={form.copies} onChange={(e) => setForm({ ...form, copies: parseInt(e.target.value, 10) || 1 })} />
        </div>
        {error && <div className="error-text" style={{ display: 'block' }}>{error}</div>}
        <div className="actions">
          <button className="secondary" onClick={close}>Cancel</button>
          <button onClick={save}>{editing?.id ? 'Save changes' : 'Add to catalog'}</button>
        </div>
      </Modal>
    </>
  );
}
