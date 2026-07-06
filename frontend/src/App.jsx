import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Loading } from './components/ui';
import Login from './pages/Login';
import Register from './pages/Register';
import Projects from './pages/Projects';
import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import TaskDetail from './pages/TaskDetail';
import RCAList from './pages/RCAList';
import RCADetail from './pages/RCADetail';
import Settings from './pages/Settings';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return user ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<PrivateRoute><Projects /></PrivateRoute>} />
      <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
      <Route path="/projects/:projectId" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/projects/:projectId/tasks" element={<PrivateRoute><Tasks /></PrivateRoute>} />
      <Route path="/projects/:projectId/tasks/:taskId" element={<PrivateRoute><TaskDetail /></PrivateRoute>} />
      <Route path="/projects/:projectId/rca" element={<PrivateRoute><RCAList /></PrivateRoute>} />
      <Route path="/projects/:projectId/rca/:rcaId" element={<PrivateRoute><RCADetail /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
