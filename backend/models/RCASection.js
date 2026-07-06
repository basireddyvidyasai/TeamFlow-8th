const mongoose = require('mongoose');

const rcaSectionSchema = new mongoose.Schema(
  {
    rca: { type: mongoose.Schema.Types.ObjectId, ref: 'RCA', required: true },
    type: {
      type: String,
      enum: ['timeline', 'contributing_factors', 'corrective_actions', 'preventive_measures'],
      required: true,
    },
    title: { type: String, required: true },
    content: { type: String, default: '' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

rcaSectionSchema.index({ rca: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('RCASection', rcaSectionSchema);
