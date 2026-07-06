import { getInitials } from '../utils/helpers';

export function Avatar({ name, size = '' }) {
  return (
    <div className={`avatar ${size}`} title={name}>
      {getInitials(name)}
    </div>
  );
}

export function Badge({ status, type = 'status' }) {
  if (type === 'status') {
    return <span className={`badge badge-status-${status}`}>{status?.replace('_', ' ')}</span>;
  }
  if (type === 'priority') {
    return <span className={`badge badge-priority-${status}`}>{status}</span>;
  }
  return <span className="badge">{status}</span>;
}

export function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function Loading() {
  return <div className="loading-spinner">Loading...</div>;
}

export function WarningBanner({ warnings }) {
  if (!warnings?.length) return null;
  return (
    <div className="warning-banner">
      ⚠️ {warnings.map((w) => w.message).join(' · ')}
    </div>
  );
}
