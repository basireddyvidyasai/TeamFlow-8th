require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), override: true });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const RCA = require('../models/RCA');
const RCASection = require('../models/RCASection');
const ViewPreference = require('../models/ViewPreference');

async function seed() {
  await connectDB();
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    RCA.deleteMany({}),
    RCASection.deleteMany({}),
    ViewPreference.deleteMany({}),
  ]);

  const users = await User.create([
    { name: 'Alex Chen', email: 'alex@teamflow.dev', password: 'password123' },
    { name: 'Jordan Lee', email: 'jordan@teamflow.dev', password: 'password123' },
    { name: 'Sam Rivera', email: 'sam@teamflow.dev', password: 'password123' },
    { name: 'Taylor Kim', email: 'taylor@teamflow.dev', password: 'password123' },
  ]);

  const project = await Project.create({
    name: 'Platform Redesign',
    description: 'Modernize the core platform with new architecture and improved UX',
    owner: users[0]._id,
    members: [users[1]._id, users[2]._id, users[3]._id],
    color: '#6366f1',
  });

  for (const user of users) {
    await ViewPreference.create({ user: user._id, project: project._id, viewMode: 'kanban' });
  }

  const tasks = await Task.insertMany([
    { title: 'Design system audit', description: 'Review existing components', project: project._id, status: 'done', priority: 'high', assignee: users[1]._id, reporter: users[0]._id, dueDate: new Date('2026-06-15'), position: 0 },
    { title: 'API gateway migration', description: 'Move to new gateway', project: project._id, status: 'in_progress', priority: 'critical', assignee: users[0]._id, reporter: users[0]._id, dueDate: new Date('2026-07-20'), position: 1 },
    { title: 'Auth service refactor', description: 'Implement OAuth2 flows', project: project._id, status: 'review', priority: 'high', assignee: users[2]._id, reporter: users[0]._id, dueDate: new Date('2026-07-10'), position: 2 },
    { title: 'Dashboard analytics', description: 'Build reporting widgets', project: project._id, status: 'todo', priority: 'medium', assignee: users[3]._id, reporter: users[1]._id, dueDate: new Date('2026-07-25'), position: 3 },
    { title: 'Mobile responsive layout', description: 'Tablet and phone views', project: project._id, status: 'todo', priority: 'medium', assignee: users[1]._id, reporter: users[0]._id, dueDate: new Date('2026-07-30'), position: 4 },
    { title: 'Performance benchmarks', description: 'Load testing suite', project: project._id, status: 'backlog', priority: 'low', assignee: null, reporter: users[2]._id, dueDate: new Date('2026-08-05'), position: 5 },
    { title: 'Notification pipeline', description: 'Email and in-app alerts', project: project._id, status: 'in_progress', priority: 'high', assignee: users[3]._id, reporter: users[0]._id, dueDate: new Date('2026-07-15'), position: 6 },
    { title: 'RCA workflow module', description: 'Investigation and review flow', project: project._id, status: 'done', priority: 'critical', assignee: users[2]._id, reporter: users[0]._id, dueDate: new Date('2026-06-28'), position: 7 },
  ]);

  const rca = await RCA.create({
    title: 'Production outage - API timeout cascade',
    description: 'Multiple services experienced cascading timeouts on June 28',
    project: project._id,
    relatedTask: tasks[7]._id,
    severity: 'critical',
    status: 'under_review',
    createdBy: users[0]._id,
    assignedReviewers: [users[1]._id, users[3]._id],
    submittedAt: new Date(),
  });

  await RCASection.insertMany([
    { rca: rca._id, type: 'timeline', title: 'Timeline of Events', content: '14:00 - Alert triggered\n14:05 - On-call paged\n14:30 - Root cause identified', order: 0 },
    { rca: rca._id, type: 'contributing_factors', title: 'Contributing Factors', content: 'Missing circuit breaker on downstream service', order: 1 },
    { rca: rca._id, type: 'corrective_actions', title: 'Corrective Actions', content: 'Deploy circuit breaker patch', order: 2 },
    { rca: rca._id, type: 'preventive_measures', title: 'Preventive Measures', content: 'Add integration tests for timeout scenarios', order: 3 },
  ]);

  console.log('Seed complete!');
  console.log('Login: alex@teamflow.dev / password123');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
