import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import express from 'express';
import { createServer } from 'node:http';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import authRoutes from '../routes/auth.js';

test('role-specific login accepts matching users and signs their id and role', async (t) => {
  const originalFindOne = User.findOne;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');

  const accounts = new Map([
    ['employee@example.com', makeAccount('employee-id', 'employee@example.com', 'user')],
    ['admin@example.com', makeAccount('admin-id', 'admin@example.com', 'admin')],
    ['it@example.com', makeAccount('it-id', 'it@example.com', 'it_employee')],
  ]);
  User.findOne = ({ email }) => ({
    select: async () => accounts.get(email) || null,
  });

  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    User.findOne = originalFindOne;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}/api/auth`;
  for (const [path, email, id, role] of [
    ['/login', 'employee@example.com', 'employee-id', 'user'],
    ['/admin-login', 'admin@example.com', 'admin-id', 'admin'],
    ['/it-login', 'it@example.com', 'it-id', 'it_employee'],
  ]) {
    const response = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: 'correct-password' }),
    });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(result.user, { id, name: 'Test Account', email, role });
    const payload = jwt.verify(result.token, process.env.JWT_SECRET);
    assert.deepEqual({ id: payload.id, role: payload.role }, { id, role });
    assert.equal(payload.exp - payload.iat, 24 * 60 * 60);
  }

  const wrongRoleResponse = await fetch(`${baseUrl}/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com', password: 'correct-password' }),
  });
  assert.equal(wrongRoleResponse.status, 401);
});

function makeAccount(id, email, role) {
  return {
    _id: id,
    id,
    name: 'Test Account',
    email,
    role,
    active: true,
    comparePassword: async (password) => password === 'correct-password',
  };
}
