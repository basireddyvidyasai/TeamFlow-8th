import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Kanban, Calendar, List, FileSearch,
  Settings, LogOut, Moon, Sun, FolderKanban,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Avatar } from './ui';

export default function Sidebar({ projectId, onClose }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const projectLinks = projectId ? [
    { to: `/projects/${projectId}`, icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: `/projects/${projectId}/tasks`, icon: Kanban, label: 'Tasks' },
    { to: `/projects/${projectId}/rca`, icon: FileSearch, label: 'RCA' },
  ] : [];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">TF</div>
        <h1>TeamFlow</h1>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" className="nav-link" end onClick={onClose}>
          <FolderKanban size={18} />
          Projects
        </NavLink>

        {projectId && (
          <>
            <div className="nav-section-title">Current Project</div>
            {projectLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={onClose}
              >
                <link.icon size={18} />
                {link.label}
              </NavLink>
            ))}
          </>
        )}

        <div className="nav-section-title">Account</div>
        <NavLink to="/settings" className="nav-link" onClick={onClose}>
          <Settings size={18} />
          Settings
        </NavLink>
        <button className="nav-link" onClick={toggleTheme}>
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </button>
        <button className="nav-link" onClick={handleLogout}>
          <LogOut size={18} />
          Sign Out
        </button>
      </nav>

      <div style={{ padding: '1rem', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Avatar name={user?.name} />
        <div>
          <div style={{ fontWeight: 500, fontSize: '0.85rem' }}>{user?.name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user?.email}</div>
        </div>
      </div>
    </aside>
  );
}
