import { X } from "lucide-react";

export default function Modal({ title, description, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-label={title}>
        <button className="modal-close icon-button" type="button" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
        <span className="eyebrow">ReuseConnect</span>
        <h2>{title}</h2>
        <p className="modal-card__description">{description}</p>
        {children}
      </section>
    </div>
  );
}
