const ActivityLog = require('../models/ActivityLog');

async function logActivity({ entityType, entityId, project, action, actor, changes = {}, context = '' }) {
  await ActivityLog.create({ entityType, entityId, project, action, actor, changes, context });
}

module.exports = { logActivity };
