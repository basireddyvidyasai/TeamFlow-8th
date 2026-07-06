import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import Sidebar from '../components/Sidebar';
import Header, { Layout } from '../components/Header';
import { Loading } from '../components/ui';
import { formatRelativeTime } from '../utils/helpers';

export default function Dashboard() {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.projects.get(projectId),
      api.analytics.project(projectId),
    ]).then(([p, a]) => {
      setProject(p);
      setAnalytics(a);
    }).finally(() => setLoading(false));
  }, [projectId]);

  if (loading) return <Loading />;

  const healthClass = analytics.healthScore >= 70 ? 'health-good' : analytics.healthScore >= 40 ? 'health-warning' : 'health-danger';
  const maxStatus = Math.max(...Object.values(analytics.tasksByStatus || {}), 1);
  const maxWorkload = Math.max(...(analytics.workloadByAssignee || []).map((w) => w.count), 1);

  return (
    <Layout
      sidebar={(props) => <Sidebar projectId={projectId} {...props} />}
      header={({ onMenuToggle }) => (
        <Header
          title={project?.name}
          subtitle="Project Dashboard"
          onMenuToggle={onMenuToggle}
        />
      )}
    >
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-label">Completion Rate</div>
          <div className="stat-card-value">{analytics.completionRate}%</div>
          <div className="stat-card-trend trend-up">{analytics.completedTasks} of {analytics.totalTasks} tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Overdue Tasks</div>
          <div className="stat-card-value" style={{ color: analytics.overdueTasks > 0 ? 'var(--danger)' : 'inherit' }}>
            {analytics.overdueTasks}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Project Health</div>
          <div className="stat-card-value">{analytics.healthScore}</div>
          <div className="health-meter">
            <div className={`health-meter-fill ${healthClass}`} style={{ width: `${analytics.healthScore}%` }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">RCA Investigations</div>
          <div className="stat-card-value">
            {Object.values(analytics.rcaStats || {}).reduce((a, b) => a + b, 0)}
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <div className="card-header"><h3>Tasks by Status</h3></div>
          <div className="card-body">
            <div className="chart-bar-container">
              {Object.entries(analytics.tasksByStatus || {}).map(([status, count]) => (
                <div key={status} className="chart-bar-row">
                  <span className="chart-bar-label">{status.replace('_', ' ')}</span>
                  <div className="chart-bar-track">
                    <div className="chart-bar-fill" style={{ width: `${(count / maxStatus) * 100}%` }} />
                  </div>
                  <span className="chart-bar-value">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Workload by Assignee</h3></div>
          <div className="card-body">
            {analytics.workloadByAssignee?.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No active assignments</p>
            ) : (
              <div className="chart-bar-container">
                {analytics.workloadByAssignee.map((w) => (
                  <div key={w._id} className="chart-bar-row">
                    <span className="chart-bar-label">{w.name}</span>
                    <div className="chart-bar-track">
                      <div className="chart-bar-fill" style={{ width: `${(w.count / maxWorkload) * 100}%` }} />
                    </div>
                    <span className="chart-bar-value">{w.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Recent Activity</h3></div>
          <div className="card-body">
            {analytics.recentActivity?.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No recent activity</p>
            ) : (
              analytics.recentActivity.map((a) => (
                <div key={a._id} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.85rem' }}>
                  <strong>{a.actor?.name}</strong> {a.action} {a.entityType}
                  <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
                    {formatRelativeTime(a.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
