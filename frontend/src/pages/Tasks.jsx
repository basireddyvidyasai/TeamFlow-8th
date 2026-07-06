import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Download, Search, Kanban, Calendar, List } from 'lucide-react';
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isToday, isSameDay,
} from 'date-fns';
import api from '../api';
import Sidebar from '../components/Sidebar';
import Header, { Layout } from '../components/Header';
import { Modal, Badge, Avatar, Loading, EmptyState } from '../components/ui';
import { STATUS_ORDER, formatStatus, formatDate, isOverdue } from '../utils/helpers';

function KanbanView({ tasks, onTaskClick, onStatusChange }) {
  const grouped = STATUS_ORDER.reduce((acc, status) => {
    acc[status] = tasks.filter((t) => t.status === status);
    return acc;
  }, {});

  return (
    <div className="kanban-board">
      {STATUS_ORDER.map((status) => (
        <div key={status} className="kanban-column">
          <div className="kanban-column-header">
            <h3>
              <Badge status={status} />
              <span className="kanban-count">{grouped[status].length}</span>
            </h3>
          </div>
          <div className="kanban-cards">
            {grouped[status].map((task) => (
              <div key={task._id} className="task-card" onClick={() => onTaskClick(task._id)}>
                <div className="task-card-title">{task.title}</div>
                <div className="task-card-meta">
                  <Badge status={task.priority} type="priority" />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {task.dueDate && (
                      <span className={`task-card-due ${isOverdue(task.dueDate, task.status) ? 'overdue' : ''}`}>
                        {formatDate(task.dueDate)}
                      </span>
                    )}
                    {task.assignee && <Avatar name={task.assignee.name} size="avatar-sm" />}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CalendarView({ tasks, onTaskClick, currentMonth, setCurrentMonth }) {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart);
  const calEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const tasksByDate = tasks.reduce((acc, task) => {
    if (!task.dueDate) return acc;
    const key = format(new Date(task.dueDate), 'yyyy-MM-dd');
    if (!acc[key]) acc[key] = [];
    acc[key].push(task);
    return acc;
  }, {});

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <button className="btn btn-secondary btn-sm" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}>
          ← Prev
        </button>
        <h3 style={{ fontWeight: 600 }}>{format(currentMonth, 'MMMM yyyy')}</h3>
        <button className="btn btn-secondary btn-sm" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}>
          Next →
        </button>
      </div>
      <div className="calendar-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="calendar-day-header">{d}</div>
        ))}
        {days.map((day) => {
          const key = format(day, 'yyyy-MM-dd');
          const dayTasks = tasksByDate[key] || [];
          return (
            <div
              key={key}
              className={`calendar-day ${!isSameMonth(day, currentMonth) ? 'other-month' : ''} ${isToday(day) ? 'today' : ''}`}
            >
              <div className="calendar-day-number">{format(day, 'd')}</div>
              {dayTasks.map((t) => (
                <div key={t._id} className="calendar-task" onClick={() => onTaskClick(t._id)} title={t.title}>
                  {t.title}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ListView({ tasks, onTaskClick, sortBy, sortOrder, onSort }) {
  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'status', label: 'Status' },
    { key: 'priority', label: 'Priority' },
    { key: 'assignee', label: 'Assignee' },
    { key: 'dueDate', label: 'Due Date' },
  ];

  return (
    <div className="card" style={{ overflow: 'auto' }}>
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} onClick={() => onSort(col.key)} style={{ cursor: 'pointer' }}>
                {col.label} {sortBy === col.key ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task._id} onClick={() => onTaskClick(task._id)}>
              <td style={{ fontWeight: 500 }}>{task.title}</td>
              <td><Badge status={task.status} /></td>
              <td><Badge status={task.priority} type="priority" /></td>
              <td>{task.assignee?.name || '—'}</td>
              <td className={isOverdue(task.dueDate, task.status) ? 'overdue' : ''}>
                {formatDate(task.dueDate)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Tasks() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('kanban');
  const [filters, setFilters] = useState({ search: '', status: '', priority: '' });
  const [sortBy, setSortBy] = useState('dueDate');
  const [sortOrder, setSortOrder] = useState('asc');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', assignee: '', dueDate: '' });

  const loadTasks = useCallback(async () => {
    const params = {};
    if (filters.status) params.status = filters.status;
    if (filters.priority) params.priority = filters.priority;
    if (filters.search) params.search = filters.search;
    params.sortBy = sortBy;
    params.sortOrder = sortOrder;

    const data = await api.tasks.list(projectId, params);
    setTasks(data.tasks);
  }, [projectId, filters, sortBy, sortOrder]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      api.projects.getViewPreference(projectId),
      api.auth.users(),
    ])
      .then(([pref, userList]) => {
        if (cancelled) return;
        if (pref.viewMode) setViewMode(pref.viewMode);
        if (pref.sortBy) setSortBy(pref.sortBy);
        if (pref.sortOrder) setSortOrder(pref.sortOrder);
        setUsers(userList);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [projectId]);

  useEffect(() => {
    if (loading) return;
    loadTasks();
  }, [loading, loadTasks]);

  const handleViewChange = async (mode) => {
    setViewMode(mode);
    await api.projects.setViewPreference(projectId, { viewMode: mode });
  };

  const handleSort = (col) => {
    if (sortBy === col) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(col);
      setSortOrder('asc');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.tasks.create({
      ...form,
      project: projectId,
      assignee: form.assignee || null,
      dueDate: form.dueDate || null,
    });
    setShowCreate(false);
    setForm({ title: '', description: '', priority: 'medium', assignee: '', dueDate: '' });
    loadTasks();
  };

  const handleExport = async () => {
    const params = {};
    if (filters.status) params.status = filters.status;
    if (filters.priority) params.priority = filters.priority;
    if (filters.search) params.search = filters.search;

    const blob = await api.tasks.export(projectId, params);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tasks-export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <Loading />;

  return (
    <Layout
      sidebar={(props) => <Sidebar projectId={projectId} {...props} />}
      header={({ onMenuToggle }) => (
        <Header title="Tasks" subtitle="Manage project work items" onMenuToggle={onMenuToggle} />
      )}
    >
      <div className="toolbar">
        <div className="toolbar-left">
          <div className="view-toggle">
            {[
              { mode: 'kanban', icon: Kanban, label: 'Kanban' },
              { mode: 'calendar', icon: Calendar, label: 'Calendar' },
              { mode: 'list', icon: List, label: 'List' },
            ].map(({ mode, icon: Icon, label }) => (
              <button
                key={mode}
                className={`view-toggle-btn ${viewMode === mode ? 'active' : ''}`}
                onClick={() => handleViewChange(mode)}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="form-input"
              style={{ paddingLeft: 32, width: 200 }}
              placeholder="Search tasks..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <select
            className="form-select"
            style={{ width: 'auto' }}
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="">All Statuses</option>
            {STATUS_ORDER.map((s) => <option key={s} value={s}>{formatStatus(s)}</option>)}
          </select>
        </div>
        <div className="toolbar-right">
          <button className="btn btn-secondary" onClick={handleExport}>
            <Download size={16} /> Export CSV
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Task
          </button>
        </div>
      </div>

      {tasks.length === 0 ? (
        <EmptyState title="No tasks found" description="Create a task or adjust your filters" />
      ) : (
        <>
          {viewMode === 'kanban' && (
            <KanbanView tasks={tasks} onTaskClick={(id) => navigate(`/projects/${projectId}/tasks/${id}`)} />
          )}
          {viewMode === 'calendar' && (
            <CalendarView
              tasks={tasks}
              onTaskClick={(id) => navigate(`/projects/${projectId}/tasks/${id}`)}
              currentMonth={currentMonth}
              setCurrentMonth={setCurrentMonth}
            />
          )}
          {viewMode === 'list' && (
            <ListView
              tasks={tasks}
              onTaskClick={(id) => navigate(`/projects/${projectId}/tasks/${id}`)}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={handleSort}
            />
          )}
        </>
      )}

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Task"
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
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input className="form-input" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Assignee</label>
            <select className="form-select" value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })}>
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
            </select>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
