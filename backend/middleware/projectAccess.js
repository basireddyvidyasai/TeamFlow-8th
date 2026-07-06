const Project = require('../models/Project');

const projectAccess = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.body.project || req.query.project;
    if (!projectId) return next();

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const userId = req.user._id.toString();
    const isMember =
      project.owner.toString() === userId ||
      project.members.some((m) => m.toString() === userId);

    if (!isMember) return res.status(403).json({ error: 'Access denied' });

    req.project = project;
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = projectAccess;
