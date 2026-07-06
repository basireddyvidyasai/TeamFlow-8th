const Task = require('../models/Task');
const TaskRelation = require('../models/TaskRelation');

async function getDependencyWarnings(taskId, newStatus) {
  const warnings = [];
  const relations = await TaskRelation.find({
    $or: [{ sourceTask: taskId }, { targetTask: taskId }],
  }).populate('sourceTask targetTask', 'title status');

  for (const rel of relations) {
    const taskIdStr = taskId.toString();

    if (rel.type === 'blocks' && rel.sourceTask._id.toString() === taskIdStr) {
      if (rel.targetTask.status !== 'done' && newStatus === 'done') {
        warnings.push({
          type: 'dependency',
          message: `Task "${rel.targetTask.title}" is still blocked by this task`,
        });
      }
    }

    if (rel.type === 'blocks' && rel.targetTask._id.toString() === taskIdStr) {
      if (rel.sourceTask.status !== 'done' && ['in_progress', 'review', 'done'].includes(newStatus)) {
        warnings.push({
          type: 'dependency',
          message: `This task is blocked by "${rel.sourceTask.title}" which is not done`,
        });
      }
    }

    if (rel.type === 'blocked_by' && rel.sourceTask._id.toString() === taskIdStr) {
      if (rel.targetTask.status !== 'done' && ['in_progress', 'review', 'done'].includes(newStatus)) {
        warnings.push({
          type: 'dependency',
          message: `This task is blocked by "${rel.targetTask.title}" which is not done`,
        });
      }
    }
  }
  return warnings;
}

async function getAssigneeOverload(assigneeId, projectId, excludeTaskId = null) {
  if (!assigneeId) return [];
  const query = {
    assignee: assigneeId,
    project: projectId,
    status: { $nin: ['done'] },
  };
  if (excludeTaskId) query._id = { $ne: excludeTaskId };

  const activeTasks = await Task.countDocuments(query);
  if (activeTasks >= 5) {
    return [{ type: 'overload', message: `Assignee has ${activeTasks} active tasks in this project` }];
  }
  return [];
}

module.exports = { getDependencyWarnings, getAssigneeOverload };
