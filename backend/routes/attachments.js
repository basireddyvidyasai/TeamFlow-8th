const express = require('express');
const path = require('path');
const fs = require('fs');
const Attachment = require('../models/Attachment');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

router.get('/:attachmentId', async (req, res) => {
  try {
    const attachment = await Attachment.findById(req.params.attachmentId);
    if (!attachment) return res.status(404).json({ error: 'Attachment not found' });

    const filePath = path.resolve(attachment.path);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });

    res.download(filePath, attachment.originalName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
