const express = require('express');
const mongoose = require('mongoose');
const Task = require('../models/Task');
const RCA = require('../models/RCA');
const ActivityLog = require('../models/ActivityLog');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

router.get('/project/:projectId', async (req, res) => {
  try {
    const projectId = new mongoose.Types.ObjectId(req.params.projectId);
    const now = new Date();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [
      totalTasks,
      completedTasks,
      tasksByStatus,
      tasksByPriority,
      workloadByAssignee,
      velocityByWeek,
      rcaStats,
      recentActivity,
    ] = await Promise.all([
      Task.countDocuments({ project: projectId }),
      Task.countDocuments({ project: projectId, status: 'done' }),
      Task.aggregate([
        { $match: { project: projectId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { project: projectId } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { project: projectId, assignee: { $ne: null }, status: { $ne: 'done' } } },
        { $group: { _id: '$assignee', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user',
          },
        },
        { $unwind: '$user' },
        { $project: { name: '$user.name', count: 1 } },
      ]),
      Task.aggregate([
        {
          $match: {
            project: projectId,
            status: 'done',
            updatedAt: { $gte: thirtyDaysAgo },
          },
        },
        {
          $group: {
            _id: { $week: '$updatedAt' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      RCA.aggregate([
        { $match: { project: projectId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      ActivityLog.find({ project: projectId })
        .populate('actor', 'name avatar')
        .sort({ createdAt: -1 })
        .limit(10),
    ]);

    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const overdueTasks = await Task.countDocuments({
      project: projectId,
      dueDate: { $lt: now },
      status: { $ne: 'done' },
    });

    const healthScore = Math.max(
      0,
      Math.min(100, completionRate - overdueTasks * 5)
    );

    res.json({
      completionRate,
      totalTasks,
      completedTasks,
      overdueTasks,
      healthScore,
      tasksByStatus: Object.fromEntries(tasksByStatus.map((s) => [s._id, s.count])),
      tasksByPriority: Object.fromEntries(tasksByPriority.map((p) => [p._id, p.count])),
      workloadByAssignee,
      velocityByWeek,
      rcaStats: Object.fromEntries(rcaStats.map((r) => [r._id, r.count])),
      recentActivity,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
