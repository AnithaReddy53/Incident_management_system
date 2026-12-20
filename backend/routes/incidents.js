import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import Incident, { INCIDENT_STATUSES } from '../models/Incident.js';
import User from '../models/User.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
const populateFields = [
  { path: 'createdBy', select: 'name email' },
  { path: 'assignedTo', select: 'name email' },
  { path: 'updates.author', select: 'name role' },
];

function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) return res.status(400).json({ message: result.array()[0].msg });
  next();
}

async function findVisibleIncident(req, res) {
  const query = { _id: req.params.id };
  if (req.user.role === 'user') query.createdBy = req.user.id;
  if (req.user.role === 'it_employee') query.assignedTo = req.user.id;
  const incident = await Incident.findOne(query).populate(populateFields);
  if (!incident) res.status(404).json({ message: 'Incident not found.' });
  return incident;
}

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = {};
    if (req.user.role === 'user') query.createdBy = req.user.id;
    if (req.user.role === 'it_employee') query.assignedTo = req.user.id;
    const incidents = await Incident.find(query)
      .populate(populateFields)
      .sort({ updatedAt: -1 });
    res.json({ incidents });
  }),
);

router.post(
  '/',
  allowRoles('user'),
  [
    body('title').trim().isLength({ min: 4, max: 120 }).withMessage('Title must be 4–120 characters.'),
    body('description').trim().isLength({ min: 10, max: 5000 }).withMessage('Description must be at least 10 characters.'),
    body('category').isIn(['Hardware', 'Software', 'Network', 'Access', 'Other']).withMessage('Choose a valid category.'),
    body('priority').isIn(['Low', 'Medium', 'High', 'Critical']).withMessage('Choose a valid priority.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const incident = await Incident.create({
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      priority: req.body.priority,
      createdBy: req.user.id,
    });
    await incident.populate(populateFields);
    res.status(201).json({ incident });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const incident = await findVisibleIncident(req, res);
    if (incident) res.json({ incident });
  }),
);

router.patch(
  '/:id/assign',
  allowRoles('admin'),
  [
    body('assignedTo').isMongoId().withMessage('Choose a valid IT employee.'),
    body('note').optional().trim().isLength({ max: 1000 }).withMessage('Note must be at most 1000 characters.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const employee = await User.findOne({
      _id: req.body.assignedTo,
      role: 'it_employee',
      active: true,
    });
    if (!employee) return res.status(400).json({ message: 'Choose an active IT employee account.' });

    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found.' });
    if (incident.status === 'Resolved' || incident.status === 'Closed') {
      return res.status(400).json({ message: 'Resolved or closed incidents cannot be assigned.' });
    }

    const reassigned = incident.assignedTo && incident.assignedTo.toString() !== employee.id;
    incident.assignedTo = employee.id;
    if (incident.status === 'Open') incident.status = 'Assigned';
    incident.updates.push({
      author: req.user.id,
      message: req.body.note || (reassigned ? `Reassigned to ${employee.name}.` : `Assigned to ${employee.name}.`),
      status: incident.status,
    });
    await incident.save();
    await incident.populate(populateFields);
    res.json({ incident });
  }),
);

router.patch(
  '/:id/status',
  allowRoles('admin', 'it_employee'),
  [
    body('status').isIn(INCIDENT_STATUSES).withMessage('Choose a valid status.'),
    body('message').trim().isLength({ min: 3, max: 1000 }).withMessage('Add a work note between 3 and 1000 characters.'),
    body('resolution').optional().trim().isLength({ max: 2000 }).withMessage('Resolution must be at most 2000 characters.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const incident = await findVisibleIncident(req, res);
    if (!incident) return;
    if (incident.status === 'Closed') {
      return res.status(400).json({ message: 'Closed incidents cannot be updated.' });
    }
    const allowedTransitions = {
      Open: ['Open'],
      Assigned: ['Assigned', 'In Progress'],
      'In Progress': ['In Progress', 'Resolved'],
      Resolved: ['Resolved', 'Closed'],
    };
    if (!allowedTransitions[incident.status].includes(req.body.status)) {
      return res.status(400).json({ message: `An incident in ${incident.status} cannot move to ${req.body.status}.` });
    }
    if (req.body.status === 'Closed' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only an admin can close an incident.' });
    }
    if (req.body.status === 'Resolved' && !req.body.resolution?.trim()) {
      return res.status(400).json({ message: 'Provide resolution details before resolving the incident.' });
    }

    incident.status = req.body.status;
    if (req.body.status === 'Resolved') incident.resolution = req.body.resolution.trim();
    incident.updates.push({
      author: req.user.id,
      message: req.body.message,
      status: req.body.status,
    });
    await incident.save();
    await incident.populate(populateFields);
    res.json({ incident });
  }),
);

export default router;
