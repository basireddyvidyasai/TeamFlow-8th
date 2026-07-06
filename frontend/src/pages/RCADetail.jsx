import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, Paperclip } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import Header, { Layout } from '../components/Header';
import { Badge, Avatar, Loading } from '../components/ui';
import { formatRelativeTime } from '../utils/helpers';

export default function RCADetail() {
  const { projectId, rcaId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewForm, setReviewForm] = useState({ decision: 'approved', comment: '' });
  const [comment, setComment] = useState('');

  const load = async () => {
    const result = await api.rca.get(rcaId);
    setData(result);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [rcaId]);

  const handleSectionSave = async (sectionId, content) => {
    await api.rca.updateSection(rcaId, sectionId, { content });
  };

  const handleSubmit = async () => {
    await api.rca.submit(rcaId);
    load();
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.comment.trim()) return;
    await api.rca.addReview(rcaId, reviewForm);
    setReviewForm({ decision: 'approved', comment: '' });
    load();
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    await api.rca.addComment(rcaId, comment);
    setComment('');
    load();
  };

  if (loading || !data) return <Loading />;
  const { rca, sections, reviews, comments, attachments } = data;

  const isReviewer = rca.assignedReviewers?.some((r) => r._id === user._id);
  const hasReviewed = reviews.some((r) => r.reviewer._id === user._id);
  const canEdit = ['draft', 'rejected'].includes(rca.status);

  return (
    <Layout
      sidebar={(props) => <Sidebar projectId={projectId} {...props} />}
      header={({ onMenuToggle }) => (
        <Header
          title={rca.title}
          subtitle={`RCA · ${rca.status.replace('_', ' ')}`}
          onMenuToggle={onMenuToggle}
          actions={
            <button className="btn btn-secondary" onClick={() => navigate(`/projects/${projectId}/rca`)}>
              <ArrowLeft size={16} /> Back
            </button>
          }
        />
      )}
    >
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <Badge status={rca.severity} type="priority" />
        <span className={`badge badge-status-${rca.status === 'under_review' ? 'review' : rca.status === 'approved' ? 'done' : 'todo'}`}>
          {rca.status.replace('_', ' ')}
        </span>
      </div>

      {canEdit && (
        <div style={{ marginBottom: '1rem' }}>
          <button className="btn btn-primary" onClick={handleSubmit}>
            Submit for Review
          </button>
        </div>
      )}

      {sections.map((section) => (
        <div key={section._id} className="card rca-section" style={{ marginBottom: '1rem' }}>
          <div className="card-header"><h3>{section.title}</h3></div>
          <div className="card-body">
            {canEdit ? (
              <textarea
                className="form-textarea"
                defaultValue={section.content}
                onBlur={(e) => handleSectionSave(section._id, e.target.value)}
                style={{ minHeight: 100 }}
              />
            ) : (
              <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {section.content || 'No content'}
              </p>
            )}
          </div>
        </div>
      ))}

      {rca.status === 'under_review' && isReviewer && !hasReviewed && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div className="card-header"><h3>Your Review</h3></div>
          <div className="card-body">
            <form onSubmit={handleReview}>
              <div className="form-group">
                <label className="form-label">Decision</label>
                <select
                  className="form-select"
                  value={reviewForm.decision}
                  onChange={(e) => setReviewForm({ ...reviewForm, decision: e.target.value })}
                >
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Comment (required)</label>
                <textarea
                  className="form-textarea"
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  required
                />
              </div>
              <button className="btn btn-primary" type="submit">Submit Review</button>
            </form>
          </div>
        </div>
      )}

      {reviews.length > 0 && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div className="card-header"><h3>Reviews</h3></div>
          <div className="card-body">
            {reviews.map((r) => (
              <div key={r._id} className={`review-card review-decision-${r.decision}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <Avatar name={r.reviewer.name} size="avatar-sm" />
                  <strong style={{ fontSize: '0.85rem' }}>{r.reviewer.name}</strong>
                  <Badge status={r.decision === 'approved' ? 'done' : 'review'} />
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{r.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header"><h3>Discussion</h3></div>
        <div className="card-body">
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
          <form onSubmit={handleComment} style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
            <input className="form-input" placeholder="Add a comment..." value={comment} onChange={(e) => setComment(e.target.value)} />
            <button className="btn btn-primary btn-icon" type="submit"><Send size={16} /></button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
