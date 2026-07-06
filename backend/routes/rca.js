const express = require('express');
const RCA = require('../models/RCA');
const RCASection = require('../models/RCASection');
const Review = require('../models/Review');
const Comment = require('../models/Comment');
const Attachment = require('../models/Attachment');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const { logActivity } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');

const router = express.Router();
router.use(auth);

const DEFAULT_SECTIONS = [
  { type: 'timeline', title: 'Timeline of Events', order: 0 },
  { type: 'contributing_factors', title: 'Contributing Factors', order: 1 },
  { type: 'corrective_actions', title: 'Corrective Actions', order: 2 },
  { type: 'preventive_measures', title: 'Preventive Measures', order: 3 },
];

router.get('/project/:projectId', async (req, res) => {
  try {
    const filter = { project: req.params.projectId };
    if (req.query.status) filter.status = { $in: req.query.status.split(',') };
    if (req.query.severity) filter.severity = { $in: req.query.severity.split(',') };

    const rcas = await RCA.find(filter)
      .populate('createdBy', 'name email avatar')
      .populate('assignedReviewers', 'name email avatar')
      .populate('relatedTask', 'title status')
      .sort({ createdAt: -1 });

    res.json(rcas);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, description, project, relatedTask, severity, assignedReviewers } = req.body;
    const rca = await RCA.create({
      title,
      description,
      project,
      relatedTask,
      severity,
      assignedReviewers: assignedReviewers || [],
      createdBy: req.user._id,
    });

    await RCASection.insertMany(
      DEFAULT_SECTIONS.map((s) => ({ ...s, rca: rca._id }))
    );

    await logActivity({
      entityType: 'rca',
      entityId: rca._id,
      project,
      action: 'created',
      actor: req.user._id,
    });

    const populated = await RCA.findById(rca._id)
      .populate('createdBy', 'name email avatar')
      .populate('assignedReviewers', 'name email avatar');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:rcaId', async (req, res) => {
  try {
    const rca = await RCA.findById(req.params.rcaId)
      .populate('createdBy', 'name email avatar')
      .populate('assignedReviewers', 'name email avatar')
      .populate('relatedTask', 'title status');

    if (!rca) return res.status(404).json({ error: 'RCA not found' });

    const [sections, reviews, comments, attachments] = await Promise.all([
      RCASection.find({ rca: rca._id }).sort({ order: 1 }),
      Review.find({ rca: rca._id }).populate('reviewer', 'name email avatar'),
      Comment.find({ rca: rca._id }).populate('author', 'name email avatar').sort({ createdAt: 1 }),
      Attachment.find({ rca: rca._id }).populate('uploadedBy', 'name email avatar'),
    ]);

    res.json({ rca, sections, reviews, comments, attachments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:rcaId', async (req, res) => {
  try {
    const rca = await RCA.findById(req.params.rcaId);
    if (!rca) return res.status(404).json({ error: 'RCA not found' });
    if (['closed', 'approved'].includes(rca.status)) {
      return res.status(400).json({ error: 'Cannot edit closed RCA' });
    }

    const { title, description, severity, assignedReviewers, relatedTask } = req.body;
    if (title) rca.title = title;
    if (description !== undefined) rca.description = description;
    if (severity) rca.severity = severity;
    if (relatedTask !== undefined) rca.relatedTask = relatedTask;
    if (assignedReviewers) rca.assignedReviewers = assignedReviewers;
    await rca.save();

    const populated = await RCA.findById(rca._id)
      .populate('createdBy', 'name email avatar')
      .populate('assignedReviewers', 'name email avatar');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:rcaId/submit', async (req, res) => {
  try {
    const rca = await RCA.findById(req.params.rcaId);
    if (!rca) return res.status(404).json({ error: 'RCA not found' });
    if (rca.status !== 'draft') return res.status(400).json({ error: 'RCA already submitted' });
    if (!rca.assignedReviewers.length) {
      return res.status(400).json({ error: 'At least one reviewer must be assigned' });
    }

    rca.status = 'under_review';
    rca.submittedAt = new Date();
    await rca.save();

    for (const reviewerId of rca.assignedReviewers) {
      await createNotification({
        userId: reviewerId,
        type: 'rca_submitted',
        title: 'RCA Submitted for Review',
        message: `"${rca.title}" requires your review`,
        link: `/projects/${rca.project}/rca/${rca._id}`,
        dedupeKey: `rca_submit_${rca._id}_${reviewerId}`,
      });
    }

    await logActivity({
      entityType: 'rca',
      entityId: rca._id,
      project: rca.project,
      action: 'submitted',
      actor: req.user._id,
    });

    res.json(rca);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:rcaId/sections/:sectionId', async (req, res) => {
  try {
    const section = await RCASection.findOneAndUpdate(
      { _id: req.params.sectionId, rca: req.params.rcaId },
      { $set: { content: req.body.content, title: req.body.title } },
      { new: true }
    );
    if (!section) return res.status(404).json({ error: 'Section not found' });
    res.json(section);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:rcaId/reviews', async (req, res) => {
  try {
    const { decision, comment } = req.body;
    if (!comment?.trim()) return res.status(400).json({ error: 'Comment is required' });

    const rca = await RCA.findById(req.params.rcaId);
    if (!rca) return res.status(404).json({ error: 'RCA not found' });
    if (rca.status !== 'under_review') {
      return res.status(400).json({ error: 'RCA is not under review' });
    }

    const isReviewer = rca.assignedReviewers.some(
      (r) => r.toString() === req.user._id.toString()
    );
    if (!isReviewer) return res.status(403).json({ error: 'Not assigned as reviewer' });

    const review = await Review.findOneAndUpdate(
      { rca: rca._id, reviewer: req.user._id },
      { decision, comment },
      { upsert: true, new: true }
    );

    await createNotification({
      userId: rca.createdBy,
      type: 'rca_review_decision',
      title: `RCA Review: ${decision}`,
      message: `${req.user.name} ${decision} "${rca.title}": ${comment}`,
      link: `/projects/${rca.project}/rca/${rca._id}`,
      dedupeKey: `rca_review_${rca._id}_${req.user._id}_${decision}`,
    });

    const allReviews = await Review.find({ rca: rca._id });
    const reviewerIds = rca.assignedReviewers.map((r) => r.toString());
    const reviewedIds = allReviews.map((r) => r.reviewer.toString());
    const allReviewed = reviewerIds.every((id) => reviewedIds.includes(id));

    if (allReviewed) {
      const hasRejection = allReviews.some((r) => r.decision === 'rejected');
      if (hasRejection) {
        rca.status = 'rejected';
      } else {
        rca.status = 'approved';
        rca.closedAt = new Date();
        await createNotification({
          userId: rca.createdBy,
          type: 'rca_approved',
          title: 'RCA Approved',
          message: `"${rca.title}" has been approved by all reviewers`,
          link: `/projects/${rca.project}/rca/${rca._id}`,
          dedupeKey: `rca_approved_${rca._id}`,
        });
      }
      await rca.save();
    }

    const populated = await Review.findById(review._id).populate('reviewer', 'name email avatar');
    const updatedRca = await RCA.findById(rca._id);
    res.json({ review: populated, rca: updatedRca });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:rcaId/comments', async (req, res) => {
  try {
    const rca = await RCA.findById(req.params.rcaId);
    if (!rca) return res.status(404).json({ error: 'RCA not found' });

    const mentionPattern = /@\[([^\]]+)\]\(([^)]+)\)/g;
    const mentions = [];
    let match;
    while ((match = mentionPattern.exec(req.body.content)) !== null) {
      mentions.push(match[2]);
    }

    const comment = await Comment.create({
      content: req.body.content,
      author: req.user._id,
      rca: rca._id,
      mentions,
    });

    const populated = await Comment.findById(comment._id).populate('author', 'name email avatar');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:rcaId/attachments', upload.single('file'), async (req, res) => {
  try {
    const rca = await RCA.findById(req.params.rcaId);
    if (!rca) return res.status(404).json({ error: 'RCA not found' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const attachment = await Attachment.create({
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
      uploadedBy: req.user._id,
      rca: rca._id,
    });

    const populated = await Attachment.findById(attachment._id).populate('uploadedBy', 'name email avatar');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
