import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, ArrowLeft } from 'lucide-react';
import api from '../api';
import Sidebar from '../components/Sidebar';
import Header, { Layout } from '../components/Header';
import { Modal, Badge, Loading, EmptyState } from '../components/ui';
import { formatDate } from '../utils/helpers';

export default function RCAList() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [rcas, setRcas] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', severity: 'medium', assignedReviewers: [] });

  useEffect(() => {
    Promise.all([
      api.rca.list(projectId),
      api.auth.users(),
    ]).then(([r, u]) => {
      setRcas(r);
      setUsers(u);
    }).finally(() => setLoading(false));
  }, [projectId]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const rca = await api.rca.create({ ...form, project: projectId });
    setShowCreate(false);
    navigate(`/projects/${projectId}/rca/${rca._id}`);
  };

  const toggleReviewer = (userId) => {
    setForm((prev) => ({
      ...prev,
      assignedReviewers: prev.assignedReviewers.includes(userId)
        ? prev.assignedReviewers.filter((id) => id !== userId)
        : [...prev.assignedReviewers, userId],
    }));
  };

  if (loading) return <Loading />;

  return (
    <Layout
      sidebar={(props) => <Sidebar projectId={projectId} {...props} />}
      header={({ onMenuToggle }) => (
        <Header
          title="Root Cause Analysis"
          subtitle="Investigate and review incidents"
          onMenuToggle={onMenuToggle}
          actions={
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={16} /> New Investigation
            </button>
          }
        />
      )}
    >
      {rcas.length === 0 ? (
        <EmptyState title="No investigations" description="Create an RCA to document and review incidents" />
      ) : (
        rcas.map((rca) => (
          <div key={rca._id} className="rca-card" onClick={() => navigate(`/projects/${projectId}/rca/${rca._id}`)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{rca.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.75rem' }}>
                  {rca.description}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Badge status={rca.severity} type="priority" />
                <span className={`badge badge-status-${rca.status === 'under_review' ? 'review' : rca.status === 'approved' ? 'done' : 'todo'}`}>
                  {rca.status.replace('_', ' ')}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span>By {rca.createdBy?.name}</span>
              <span>·</span>
              <span>{rca.assignedReviewers?.length || 0} reviewers</span>
              {rca.submittedAt && (
                <>
                  <span>·</span>
                  <span>Submitted {formatDate(rca.submittedAt)}</span>
                </>
              )}
            </div>
          </div>
        ))
      )}

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="New RCA Investigation"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Create</button>
          </>
        }
      >
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label className="form-label">Title</label>
            <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Severity</label>
            <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Assign Reviewers</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {users.map((u) => (
                <button
                  key={u._id}
                  type="button"
                  className={`btn btn-sm ${form.assignedReviewers.includes(u._id) ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => toggleReviewer(u._id)}
                >
                  {u.name}
                </button>
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
