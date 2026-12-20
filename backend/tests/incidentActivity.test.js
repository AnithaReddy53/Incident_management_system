import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import express from 'express';
import { createServer } from 'node:http';
import jwt from 'jsonwebtoken';
import Incident from '../models/Incident.js';
import User from '../models/User.js';
import incidentRoutes from '../routes/incidents.js';

test('Admin and IT status updates persist and return prior and new activity', async (t) => {
  const originalFindById = User.findById;
  const originalFindOne = Incident.findOne;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');

  let actor;
  let incident;
  User.findById = () => ({ select: async () => actor });
  Incident.findOne = () => ({ populate: async () => incident });

  const app = express();
  app.use(express.json());
  app.use('/api/incidents', incidentRoutes);
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    User.findById = originalFindById;
    Incident.findOne = originalFindOne;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}/api/incidents`;
  for (const [id, role, name] of [
    ['507f1f77bcf86cd799439011', 'admin', 'Admin User'],
    ['507f1f77bcf86cd799439012', 'it_employee', 'IT User'],
  ]) {
    actor = { _id: id, id, name, email: `${role}@example.com`, role, active: true };
    incident = makeIncident(actor);

    const response = await fetch(`${baseUrl}/507f1f77bcf86cd799439099/status`, {
      method: 'PATCH',
      headers: {
        authorization: `Bearer ${jwt.sign({ id, role }, process.env.JWT_SECRET)}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ status: 'In Progress', message: `${name} started work.` }),
    });

    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(incident.saveCount, 1);
    assert.equal(result.incident.status, 'In Progress');
    assert.equal(result.incident.updates.length, 2);
    assert.equal(result.incident.updates[0].message, 'Earlier work note.');
    assert.equal(result.incident.updates[1].message, `${name} started work.`);
    assert.equal(result.incident.updates[1].author.name, name);
    assert.equal(result.incident.updates[1].status, 'In Progress');
    assert.ok(result.incident.updates[1].createdAt);
  }
});

function makeIncident(actor) {
  return {
    _id: '507f1f77bcf86cd799439099',
    status: 'Assigned',
    assignedTo: actor.role === 'it_employee' ? actor.id : null,
    resolution: '',
    updates: [{
      _id: '507f1f77bcf86cd799439098',
      author: { _id: '507f1f77bcf86cd799439097', name: 'Previous User' },
      message: 'Earlier work note.',
      status: 'Assigned',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    }],
    saveCount: 0,
    async save() {
      this.saveCount += 1;
      const latestUpdate = this.updates[this.updates.length - 1];
      latestUpdate._id ||= '507f1f77bcf86cd799439096';
      latestUpdate.createdAt ||= new Date();
    },
    async populate() {
      for (const update of this.updates) {
        if (typeof update.author === 'string') {
          update.author = { _id: update.author, name: actor.name, role: actor.role };
        }
      }
      return this;
    },
  };
}
