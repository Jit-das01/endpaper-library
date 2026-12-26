export default function Modal({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div
      className="overlay show"
      onClick={(e) => { if (e.target.classList.contains('overlay')) onClose(); }}
    >
      <div className="modal">{children}</div>
    </div>
  );
}
