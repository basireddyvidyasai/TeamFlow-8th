import { useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Sidebar from '../components/Sidebar';
import Header, { Layout } from '../components/Header';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(user?.name || '');
  const [emailNotifications, setEmailNotifications] = useState(user?.emailNotifications ?? true);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    await api.auth.updateMe({ name, emailNotifications, theme });
    updateUser({ name, emailNotifications, theme });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Layout
      sidebar={(props) => <Sidebar {...props} />}
      header={({ onMenuToggle }) => (
        <Header title="Settings" subtitle="Manage your preferences" onMenuToggle={onMenuToggle} />
      )}
    >
      <div className="card" style={{ maxWidth: 520 }}>
        <div className="card-header"><h3>Profile</h3></div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">Display Name</label>
            <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" value={user?.email} disabled />
          </div>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 520, marginTop: '1rem' }}>
        <div className="card-header"><h3>Preferences</h3></div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">Theme</label>
            <div className="view-toggle">
              <button
                className={`view-toggle-btn ${theme === 'light' ? 'active' : ''}`}
                onClick={() => setTheme('light')}
              >
                Light
              </button>
              <button
                className={`view-toggle-btn ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => setTheme('dark')}
              >
                Dark
              </button>
            </div>
          </div>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
              />
              <span className="form-label" style={{ margin: 0 }}>Email notifications</span>
            </label>
          </div>
          <button className="btn btn-primary" onClick={handleSave}>
            {saved ? 'Saved!' : 'Save Changes'}
          </button>
        </div>
      </div>
    </Layout>
  );
}
