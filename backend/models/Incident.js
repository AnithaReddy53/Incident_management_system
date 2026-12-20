import mongoose from 'mongoose';

export const INCIDENT_STATUSES = [
  'Open',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
];

const updateSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: INCIDENT_STATUSES },
  },
  { timestamps: true },
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    category: {
      type: String,
      required: true,
      enum: ['Hardware', 'Software', 'Network', 'Access', 'Other'],
    },
    priority: {
      type: String,
      required: true,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'Open',
      required: true,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolution: { type: String, trim: true, maxlength: 2000, default: '' },
    updates: { type: [updateSchema], default: [] },
  },
  { timestamps: true },
);

incidentSchema.index({ createdBy: 1, createdAt: -1 });
incidentSchema.index({ assignedTo: 1, status: 1 });

export default mongoose.model('Incident', incidentSchema);
