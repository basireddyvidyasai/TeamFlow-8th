const mongoose = require('mongoose');

const RCA_STATUSES = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'closed'];

const rcaSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    relatedTask: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    status: { type: String, enum: RCA_STATUSES, default: 'draft' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedReviewers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    submittedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

rcaSchema.statics.RCA_STATUSES = RCA_STATUSES;

module.exports = mongoose.model('RCA', rcaSchema);
