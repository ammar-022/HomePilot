import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/** Simple accessible modal: closes with Escape or the X button. */
export default function Modal({ title, onClose, children, footer, size = 'md' }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open-lock');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('modal-open-lock');
    };
  }, [onClose]);

  // Rendered in <body> (portal) so table-cell styles like text-align never leak into the dialog.
  return createPortal(
    <div className="hp-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`hp-modal hp-modal-${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="hp-modal-header">
          <h2 className="hp-modal-title">{title}</h2>
          <button type="button" className="hp-icon-btn" aria-label="Close dialog" onClick={onClose}>
            <i className="bi bi-x-lg" />
          </button>
        </div>
        <div className="hp-modal-body">{children}</div>
        {footer && <div className="hp-modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
