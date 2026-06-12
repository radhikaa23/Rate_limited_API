import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';

const startServer = async () => {
  const app = createApp();
  const server = http.createServer(app);

  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      }),
  };
};

const signup = async (baseUrl) => {
  const response = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      name: 'Demo User',
      email: `user-${Date.now()}@example.com`,
      password: 'secret123',
    }),
  });

  assert.equal(response.status, 201);
  return response.json();
};

test('signup returns a JWT session and user payload', async () => {
  const { baseUrl, close } = await startServer();

  try {
    const payload = await signup(baseUrl);
    assert.equal(typeof payload.token, 'string');
    assert.equal(typeof payload.user.id, 'string');
  } finally {
    await close();
  }
});

test('protected task route requires authentication', async () => {
  const { baseUrl, close } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/api/v1/task`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    assert.equal(response.status, 401);
    const payload = await response.json();
    assert.equal(payload.error, 'Authorization token is required');
  } finally {
    await close();
  }
});

test('authenticated user can submit a task and load dashboard analytics', async () => {
  const { baseUrl, close } = await startServer();

  try {
    const session = await signup(baseUrl);
    const headers = {
      authorization: `Bearer ${session.token}`,
      'content-type': 'application/json',
    };

    const taskResponse = await fetch(`${baseUrl}/api/v1/task`, {
      method: 'POST',
      headers,
      body: JSON.stringify({}),
    });

    assert.equal(taskResponse.status, 200);

    const dashboardResponse = await fetch(`${baseUrl}/api/dashboard/overview`, {
      headers: {
        authorization: `Bearer ${session.token}`,
      },
    });

    assert.equal(dashboardResponse.status, 200);
    const overview = await dashboardResponse.json();
    assert.equal(overview.summary.totalRequests, 1);
    assert.equal(typeof overview.summary.remainingTokens.second, 'number');
    assert.ok(Array.isArray(overview.traffic));
    assert.ok(Array.isArray(overview.topEndpoints));
  } finally {
    await close();
  }
});

test('GET /docs/openapi.yaml returns the OpenAPI document', async () => {
  const { baseUrl, close } = await startServer();

  try {
    const response = await fetch(`${baseUrl}/docs/openapi.yaml`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /yaml|text\/plain/i);
  } finally {
    await close();
  }
});
