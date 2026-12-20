import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { createCorsOriginOption } from '../config/cors.js';

test('CORS allows production and local origins but rejects unrelated origins', async (t) => {
  const app = express();
  app.use(cors({ origin: createCorsOriginOption('https://configured-client.example') }));
  app.post('/api/auth/login', (req, res) => res.json({ ok: true }));
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const url = `http://127.0.0.1:${server.address().port}/api/auth/login`;
  for (const origin of [
    'https://incident-management-syst-56fe4.web.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://configured-client.example',
  ]) {
    const response = await fetch(url, {
      method: 'OPTIONS',
      headers: {
        origin,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      },
    });
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
  }

  const rejected = await fetch(url, {
    method: 'OPTIONS',
    headers: {
      origin: 'https://untrusted.example',
      'access-control-request-method': 'POST',
    },
  });
  assert.equal(rejected.headers.get('access-control-allow-origin'), null);
});
