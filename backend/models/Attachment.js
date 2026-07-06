const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    rca: { type: mongoose.Schema.Types.ObjectId, ref: 'RCA', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Attachment', attachmentSchema);
