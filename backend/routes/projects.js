const express = require('express');
const Project = require('../models/Project');
const ViewPreference = require('../models/ViewPreference');
const auth = require('../middleware/auth');
const { logActivity } = require('../services/activityService');

const router = express.Router();

router.use(auth);

router.get('/', async (req, res) => {
  try {
    const userId = req.user._id;
    const projects = await Project.find({
      $or: [{ owner: userId }, { members: userId }],
      status: 'active',
    })
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar')
      .sort({ updatedAt: -1 });
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description, color, members } = req.body;
    const project = await Project.create({
      name,
      description,
      color,
      owner: req.user._id,
      members: members || [],
    });
    await ViewPreference.create({
      user: req.user._id,
      project: project._id,
      viewMode: 'kanban',
    });
    await logActivity({
      entityType: 'project',
      entityId: project._id,
      project: project._id,
      action: 'created',
      actor: req.user._id,
    });
    const populated = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:projectId', async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const userId = req.user._id.toString();
    const isMember =
      project.owner._id.toString() === userId ||
      project.members.some((m) => m._id.toString() === userId);
    if (!isMember) return res.status(403).json({ error: 'Access denied' });

    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:projectId', async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const { name, description, color, settings, members } = req.body;
    if (name) project.name = name;
    if (description !== undefined) project.description = description;
    if (color) project.color = color;
    if (settings) project.settings = { ...project.settings.toObject(), ...settings };
    if (members) project.members = members;
    await project.save();

    const populated = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');
    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:projectId/view-preference', async (req, res) => {
  try {
    let pref = await ViewPreference.findOne({
      user: req.user._id,
      project: req.params.projectId,
    });
    if (!pref) {
      pref = await ViewPreference.create({
        user: req.user._id,
        project: req.params.projectId,
      });
    }
    res.json(pref);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:projectId/view-preference', async (req, res) => {
  try {
    const pref = await ViewPreference.findOneAndUpdate(
      { user: req.user._id, project: req.params.projectId },
      { $set: req.body },
      { new: true, upsert: true }
    );
    res.json(pref);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
