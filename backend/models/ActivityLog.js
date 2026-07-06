const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    entityType: { type: String, enum: ['task', 'rca', 'project', 'comment'], required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    action: { type: String, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changes: { type: mongoose.Schema.Types.Mixed, default: {} },
    context: { type: String, default: '' },
  },
  { timestamps: true }
);

activityLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
activityLogSchema.index({ project: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
