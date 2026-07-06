const express = require('express');
const Task = require('../models/Task');
const TaskRelation = require('../models/TaskRelation');
const Comment = require('../models/Comment');
const Attachment = require('../models/Attachment');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const { logActivity } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');
const { getDependencyWarnings, getAssigneeOverload } = require('../services/taskWarningService');

const router = express.Router();
router.use(auth);

function buildTaskFilter(query, projectId) {
  const filter = { project: projectId };
  if (query.status) filter.status = { $in: query.status.split(',') };
  if (query.priority) filter.priority = { $in: query.priority.split(',') };
  if (query.assignee) filter.assignee = { $in: query.assignee.split(',') };
  if (query.search) {
    filter.$or = [
      { title: { $regex: query.search, $options: 'i' } },
      { description: { $regex: query.search, $options: 'i' } },
    ];
  }
  return filter;
}

router.get('/project/:projectId', async (req, res) => {
  try {
    const filter = buildTaskFilter(req.query, req.params.projectId);
    const sortBy = req.query.sortBy || 'position';
    const sortOrder = req.query.sortOrder === 'desc' ? -1 : 1;

    const tasks = await Task.find(filter)
      .populate('assignee', 'name email avatar')
      .populate('reporter', 'name email avatar')
      .sort({ [sortBy]: sortOrder });

    const relations = await TaskRelation.find({
      $or: [
        { sourceTask: { $in: tasks.map((t) => t._id) } },
        { targetTask: { $in: tasks.map((t) => t._id) } },
      ],
    });

    res.json({ tasks, relations });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/project/:projectId/export', async (req, res) => {
  try {
    const filter = buildTaskFilter(req.query, req.params.projectId);
    const tasks = await Task.find(filter)
      .populate('assignee', 'name email')
      .populate('reporter', 'name email')
      .sort({ createdAt: -1 });

    const headers = ['ID', 'Title', 'Status', 'Priority', 'Assignee', 'Reporter', 'Due Date', 'Created'];
    const rows = tasks.map((t) => [
      t._id,
      `"${t.title.replace(/"/g, '""')}"`,
      t.status,
      t.priority,
      t.assignee?.name || '',
      t.reporter?.name || '',
      t.dueDate ? t.dueDate.toISOString().split('T')[0] : '',
      t.createdAt.toISOString(),
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=tasks-export.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, description, project, priority, assignee, dueDate, parentTask, tags } = req.body;
    const count = await Task.countDocuments({ project });
    const task = await Task.create({
      title,
      description,
      project,
      priority,
      assignee: assignee || null,
      dueDate,
      parentTask,
      tags,
      reporter: req.user._id,
      position: count,
    });

    const warnings = [
      ...(await getDependencyWarnings(task._id, task.status)),
      ...(await getAssigneeOverload(assignee, project, task._id)),
    ];

    if (assignee && assignee !== req.user._id.toString()) {
      await createNotification({
        userId: assignee,
        type: 'task_assigned',
        title: 'Task Assigned',
        message: `You were assigned to "${title}"`,
        link: `/projects/${project}/tasks/${task._id}`,
        dedupeKey: `task_assigned_${task._id}_${assignee}`,
      });
    }

    await logActivity({
      entityType: 'task',
      entityId: task._id,
      project,
      action: 'created',
      actor: req.user._id,
      changes: { title, status: task.status },
    });

    const populated = await Task.findById(task._id)
      .populate('assignee', 'name email avatar')
      .populate('reporter', 'name email avatar');

    res.status(201).json({ task: populated, warnings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:taskId', async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId)
      .populate('assignee', 'name email avatar')
      .populate('reporter', 'name email avatar')
      .populate('parentTask', 'title status');

    if (!task) return res.status(404).json({ error: 'Task not found' });

    const [comments, attachments, relations] = await Promise.all([
      Comment.find({ task: task._id }).populate('author', 'name email avatar').sort({ createdAt: 1 }),
      Attachment.find({ task: task._id }).populate('uploadedBy', 'name email avatar'),
      TaskRelation.find({
        $or: [{ sourceTask: task._id }, { targetTask: task._id }],
      }).populate('sourceTask targetTask', 'title status'),
    ]);

    res.json({ task, comments, attachments, relations });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:taskId', async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const changes = {};
    const { title, description, priority, assignee, dueDate, status, position, tags } = req.body;

    if (title) { changes.title = { from: task.title, to: title }; task.title = title; }
    if (description !== undefined) task.description = description;
    if (priority) { changes.priority = { from: task.priority, to: priority }; task.priority = priority; }
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (position !== undefined) task.position = position;
    if (tags) task.tags = tags;

    if (status && status !== task.status) {
      if (!Task.isValidTransition(task.status, status)) {
        return res.status(400).json({
          error: `Invalid status transition from ${task.status} to ${status}`,
          allowed: Task.STATUS_TRANSITIONS[task.status],
        });
      }
      changes.status = { from: task.status, to: status };
      task.status = status;
    }

    const warnings = [
      ...(status ? await getDependencyWarnings(task._id, status) : []),
      ...(await getAssigneeOverload(task.assignee, task.project, task._id)),
    ];

    const prevAssignee = task.assignee?.toString();
    if (assignee !== undefined) {
      task.assignee = assignee || null;
      if (assignee && assignee !== prevAssignee && assignee !== req.user._id.toString()) {
        await createNotification({
          userId: assignee,
          type: 'task_assigned',
          title: 'Task Assigned',
          message: `You were assigned to "${task.title}"`,
          link: `/projects/${task.project}/tasks/${task._id}`,
          dedupeKey: `task_assigned_${task._id}_${assignee}`,
        });
      }
    }

    await task.save();

    if (changes.status) {
      const notifyUsers = [task.assignee, task.reporter].filter(Boolean);
      for (const uid of notifyUsers) {
        if (uid.toString() === req.user._id.toString()) continue;
        await createNotification({
          userId: uid,
          type: 'task_status_changed',
          title: 'Task Status Changed',
          message: `"${task.title}" moved to ${status}`,
          link: `/projects/${task.project}/tasks/${task._id}`,
          dedupeKey: `status_${task._id}_${status}_${uid}`,
        });
      }
    }

    await logActivity({
      entityType: 'task',
      entityId: task._id,
      project: task.project,
      action: 'updated',
      actor: req.user._id,
      changes,
    });

    const populated = await Task.findById(task._id)
      .populate('assignee', 'name email avatar')
      .populate('reporter', 'name email avatar');

    res.json({ task: populated, warnings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:taskId/comments', async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const mentionPattern = /@\[([^\]]+)\]\(([^)]+)\)/g;
    const mentions = [];
    let match;
    while ((match = mentionPattern.exec(req.body.content)) !== null) {
      mentions.push(match[2]);
    }

    const comment = await Comment.create({
      content: req.body.content,
      author: req.user._id,
      task: task._id,
      mentions,
    });

    for (const userId of mentions) {
      if (userId === req.user._id.toString()) continue;
      await createNotification({
        userId,
        type: 'mention',
        title: 'You were mentioned',
        message: `${req.user.name} mentioned you in "${task.title}"`,
        link: `/projects/${task.project}/tasks/${task._id}`,
        dedupeKey: `mention_${comment._id}_${userId}`,
      });
    }

    const populated = await Comment.findById(comment._id).populate('author', 'name email avatar');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:taskId/attachments', upload.single('file'), async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const attachment = await Attachment.create({
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
      uploadedBy: req.user._id,
      task: task._id,
    });

    const populated = await Attachment.findById(attachment._id).populate('uploadedBy', 'name email avatar');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:taskId/relations', async (req, res) => {
  try {
    const { targetTaskId, type } = req.body;
    const sourceTask = await Task.findById(req.params.taskId);
    if (!sourceTask) return res.status(404).json({ error: 'Task not found' });

    const relation = await TaskRelation.create({
      sourceTask: req.params.taskId,
      targetTask: targetTaskId,
      type,
      createdBy: req.user._id,
    });

    res.status(201).json(relation);
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'Relation already exists' });
    res.status(500).json({ error: err.message });
  }
});

router.delete('/relations/:relationId', async (req, res) => {
  try {
    await TaskRelation.findByIdAndDelete(req.params.relationId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
