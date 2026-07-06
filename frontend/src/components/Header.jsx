import { useState } from 'react';
import { Menu } from 'lucide-react';
import NotificationBell from './NotificationBell';

export default function Header({ title, subtitle, actions, onMenuToggle }) {
  return (
    <header className="top-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button className="btn btn-ghost btn-icon" onClick={onMenuToggle} style={{ display: 'none' }} id="menu-toggle">
          <Menu size={20} />
        </button>
        <div>
          <h2 className="page-title">{title}</h2>
          {subtitle && <p className="page-subtitle">{subtitle}</p>}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {actions}
        <NotificationBell />
      </div>
    </header>
  );
}

export function Layout({ sidebar, header, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-layout">
      <div className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        {sidebar({ onClose: () => setSidebarOpen(false) })}
      </div>
      <div className="main-content">
        {header({ onMenuToggle: () => setSidebarOpen(!sidebarOpen) })}
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
