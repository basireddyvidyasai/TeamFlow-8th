const mongoose = require('mongoose');

const TASK_STATUSES = ['backlog', 'todo', 'in_progress', 'review', 'done'];
const TASK_PRIORITIES = ['low', 'medium', 'high', 'critical'];

const STATUS_TRANSITIONS = {
  backlog: ['todo'],
  todo: ['in_progress', 'backlog'],
  in_progress: ['review', 'todo'],
  review: ['done', 'in_progress'],
  done: ['review'],
};

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    status: { type: String, enum: TASK_STATUSES, default: 'backlog' },
    priority: { type: String, enum: TASK_PRIORITIES, default: 'medium' },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dueDate: { type: Date, default: null },
    parentTask: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    position: { type: Number, default: 0 },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

taskSchema.index({ project: 1, status: 1 });
taskSchema.index({ project: 1, dueDate: 1 });
taskSchema.index({ assignee: 1 });

taskSchema.statics.TASK_STATUSES = TASK_STATUSES;
taskSchema.statics.TASK_PRIORITIES = TASK_PRIORITIES;
taskSchema.statics.STATUS_TRANSITIONS = STATUS_TRANSITIONS;
taskSchema.statics.isValidTransition = function (from, to) {
  return STATUS_TRANSITIONS[from]?.includes(to) ?? false;
};

module.exports = mongoose.model('Task', taskSchema);
