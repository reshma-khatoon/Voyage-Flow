const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');

let server;
let port = 5100;

test('auth and search endpoints are available', async (t) => {
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(port), NODE_ENV: 'test' },
    stdio: 'pipe'
  });

  const waitForServer = async () => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/api/health`);
        if (response.ok) {
          return;
        }
      } catch (error) {
        // ignore and retry
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    throw new Error('Server did not become ready');
  };

  await waitForServer();

  const root = await fetch(`http://127.0.0.1:${port}/api/health`);
  assert.equal(root.status, 200);
  const rootBody = await root.json();
  assert.equal(rootBody.message, 'VoyageFlow backend is running.');

  const loginRes = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'demo@voyageflow.com', password: 'demo1234' })
  });

  const loginBody = await loginRes.json();
  assert.equal(loginRes.status, 200);
  assert.equal(loginBody.success, true);
  assert.equal(loginBody.user.email, 'demo@voyageflow.com');

  const searchRes = await fetch(`http://127.0.0.1:${port}/api/search?q=maldives`);
  const searchBody = await searchRes.json();
  assert.equal(searchRes.status, 200);
  assert.equal(searchBody.success, true);
  assert.ok(Array.isArray(searchBody.data.destinations));

  server.kill('SIGTERM');
  await new Promise((resolve) => setTimeout(resolve, 200));
});
