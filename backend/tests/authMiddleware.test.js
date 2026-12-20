import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { authenticate, allowRoles } from '../middleware/auth.js';

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('authenticate rejects a missing bearer token', async () => {
  const response = createResponse();

  await authenticate({ headers: {} }, response, () => assert.fail('next should not be called'));

  assert.equal(response.statusCode, 401);
});

test('authenticate rejects a malformed bearer token', async () => {
  const response = createResponse();
  const request = { headers: { authorization: 'Bearer not.a.valid.jwt' } };

  await authenticate(request, response, () => assert.fail('next should not be called'));

  assert.equal(response.statusCode, 401);
});

test('authenticate rejects an expired signed token', async () => {
  const originalSecret = process.env.JWT_SECRET;
  const secret = randomBytes(32).toString('hex');
  process.env.JWT_SECRET = secret;
  const response = createResponse();
  const request = {
    headers: {
      authorization: `Bearer ${jwt.sign({ id: '507f1f77bcf86cd799439011' }, secret, { expiresIn: -1 })}`,
    },
  };

  await authenticate(request, response, () => assert.fail('next should not be called'));

  if (originalSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalSecret;
  assert.equal(response.statusCode, 401);
});

test('allowRoles denies a role that is not listed', () => {
  const response = createResponse();
  const next = () => assert.fail('next should not be called');

  allowRoles('admin')({ user: { role: 'user' } }, response, next);

  assert.equal(response.statusCode, 403);
});

test('allowRoles continues for an allowed role', () => {
  const response = createResponse();
  let continued = false;

  allowRoles('admin', 'it_employee')(
    { user: { role: 'it_employee' } },
    response,
    () => { continued = true; },
  );

  assert.equal(continued, true);
  assert.equal(response.statusCode, 200);
});
