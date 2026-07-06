const mongoose = require('mongoose');

const taskRelationSchema = new mongoose.Schema(
  {
    sourceTask: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
    targetTask: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
    type: { type: String, enum: ['blocks', 'blocked_by'], required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

taskRelationSchema.index({ sourceTask: 1, targetTask: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('TaskRelation', taskRelationSchema);
