import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  danger = true,
  onConfirm,
  onCancel
}) {
  if (!isOpen) return null;

  return (
    <div className="mds-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div className="mds-modal" style={{ maxWidth: 440 }}>
        <div className="mds-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {danger && <AlertTriangle size={18} color="#DC2626" />}
            <h2 id="confirm-modal-title" className="mds-modal-title">
              {title}
            </h2>
          </div>
          <button type="button" className="mds-icon-btn" onClick={onCancel} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="mds-modal-body">
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>
            {message}
          </p>
        </div>

        <div className="mds-modal-footer">
          <button type="button" className="mds-btn mds-btn-outline" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`mds-btn ${danger ? 'mds-btn-danger' : 'mds-btn-primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
