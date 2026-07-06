const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const taskRoutes = require('./routes/tasks');
const rcaRoutes = require('./routes/rca');
const notificationRoutes = require('./routes/notifications');
const analyticsRoutes = require('./routes/analytics');
const attachmentRoutes = require('./routes/attachments');

const app = express();
const PORT = Number(process.env.PORT) || 5001;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/rca', rcaRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/attachments', attachmentRoutes);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

function startServer() {
  const server = app.listen(PORT, () => {
    console.log(`TeamFlow API running on port ${PORT}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\nPort ${PORT} is already in use.`);
      console.error('Another backend may already be running.');
      console.error('\nFix options:');
      console.error(`  1. Stop the other process:  netstat -ano | findstr :${PORT}`);
      console.error('     Then kill it:           taskkill /PID <PID> /F');
      console.error(`  2. Use a different port in backend/.env:  PORT=5001`);
      console.error('     (Also update frontend/vite.config.js proxy if you change the port)\n');
      process.exit(1);
    }
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}

connectDB()
  .then(startServer)
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
