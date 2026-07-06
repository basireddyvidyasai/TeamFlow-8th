import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Paperclip, Send } from 'lucide-react';
import api, { downloadAttachment } from '../api';
import Sidebar from '../components/Sidebar';
import Header, { Layout } from '../components/Header';
import { Badge, Avatar, Loading, WarningBanner } from '../components/ui';
import { STATUS_ORDER, formatStatus, formatDate, formatRelativeTime } from '../utils/helpers';

export default function TaskDetail() {
  const { projectId, taskId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [comment, setComment] = useState('');
  const [warnings, setWarnings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [taskData, userList] = await Promise.all([
      api.tasks.get(taskId),
      api.auth.users(),
    ]);
    setData(taskData);
    setUsers(userList);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [taskId]);

  const handleUpdate = async (updates) => {
    const result = await api.tasks.update(taskId, updates);
    setWarnings(result.warnings || []);
    setData((prev) => ({ ...prev, task: result.task }));
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    await api.tasks.addComment(taskId, comment);
    setComment('');
    load();
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    await api.tasks.addAttachment(taskId, file);
    load();
  };

  if (loading || !data) return <Loading />;
  const { task, comments, attachments } = data;

  return (
    <Layout
      sidebar={(props) => <Sidebar projectId={projectId} {...props} />}
      header={({ onMenuToggle }) => (
        <Header
          title={task.title}
          subtitle={`Task · ${formatStatus(task.status)}`}
          onMenuToggle={onMenuToggle}
          actions={
            <button className="btn btn-secondary" onClick={() => navigate(`/projects/${projectId}/tasks`)}>
              <ArrowLeft size={16} /> Back to Tasks
            </button>
          }
        />
      )}
    >
      <WarningBanner warnings={warnings} />

      <div className="task-detail-grid">
        <div>
          <div className="card" style={{ marginBottom: '1rem' }}>
            <div className="card-body">
              <h3 style={{ marginBottom: '0.75rem', fontWeight: 600 }}>Description</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {task.description || 'No description provided.'}
              </p>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3>Comments</h3></div>
            <div className="card-body">
              <div className="comments-section">
                {comments.map((c) => (
                  <div key={c._id} className="comment">
                    <Avatar name={c.author.name} />
                    <div className="comment-content">
                      <span className="comment-author">{c.author.name}</span>
                      <span className="comment-time">{formatRelativeTime(c.createdAt)}</span>
                      <div className="comment-text">{c.content}</div>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleComment} style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <input
                  className="form-input"
                  placeholder="Add a comment... Use @[Name](userId) to mention"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <button className="btn btn-primary btn-icon" type="submit"><Send size={16} /></button>
              </form>
            </div>
          </div>

          <div className="card" style={{ marginTop: '1rem' }}>
            <div className="card-header">
              <h3>Attachments</h3>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Paperclip size={14} /> Upload
                <input type="file" hidden onChange={handleFileUpload} />
              </label>
            </div>
            <div className="card-body">
              {attachments.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No attachments</p>
              ) : (
                attachments.map((a) => (
                  <div key={a._id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0' }}>
                    <Paperclip size={14} />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 0, fontSize: '0.875rem' }}
                      onClick={() => downloadAttachment(a._id, a.originalName)}
                    >
                      {a.originalName}
                    </button>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      ({Math.round(a.size / 1024)}KB)
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="detail-sidebar card">
          <div className="card-body">
            <div className="detail-field">
              <div className="detail-field-label">Status</div>
              <select
                className="form-select"
                value={task.status}
                onChange={(e) => handleUpdate({ status: e.target.value })}
              >
                {STATUS_ORDER.map((s) => <option key={s} value={s}>{formatStatus(s)}</option>)}
              </select>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Priority</div>
              <select
                className="form-select"
                value={task.priority}
                onChange={(e) => handleUpdate({ priority: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Assignee</div>
              <select
                className="form-select"
                value={task.assignee?._id || ''}
                onChange={(e) => handleUpdate({ assignee: e.target.value || null })}
              >
                <option value="">Unassigned</option>
                {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
              </select>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Due Date</div>
              <input
                className="form-input"
                type="date"
                value={task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''}
                onChange={(e) => handleUpdate({ dueDate: e.target.value || null })}
              />
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Reporter</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Avatar name={task.reporter?.name} size="avatar-sm" />
                <span style={{ fontSize: '0.875rem' }}>{task.reporter?.name}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Created</div>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{formatDate(task.createdAt)}</span>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
