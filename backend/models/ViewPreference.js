const mongoose = require('mongoose');

const viewPreferenceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    viewMode: { type: String, enum: ['kanban', 'calendar', 'list'], default: 'kanban' },
    filters: {
      status: [String],
      priority: [String],
      assignee: [String],
      search: { type: String, default: '' },
    },
    sortBy: { type: String, default: 'dueDate' },
    sortOrder: { type: String, enum: ['asc', 'desc'], default: 'asc' },
  },
  { timestamps: true }
);

viewPreferenceSchema.index({ user: 1, project: 1 }, { unique: true });

module.exports = mongoose.model('ViewPreference', viewPreferenceSchema);
