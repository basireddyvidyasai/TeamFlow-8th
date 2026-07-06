const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    rca: { type: mongoose.Schema.Types.ObjectId, ref: 'RCA', required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    decision: { type: String, enum: ['approved', 'rejected'], required: true },
    comment: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

reviewSchema.index({ rca: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
