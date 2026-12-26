import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequestGet, onRequestPost } from '../functions/api/archive.js';

const posts = [
  { id: 21, title: 'First', type: 'image', url: '/uploads/example.jpg' },
  { id: 24, title: 'Second', type: 'text', content: 'Body', hidden: true },
];

function archive(initial = posts) {
  let data = initial;
  const env = {
    ADMIN_PASSWORD: 'local test',
    ARCHIVE_KV: {
      get: async () => data,
      put: async (key, value) => {
        assert.equal(key, 'archive');
        data = JSON.parse(value);
      },
    },
  };

  function request(admin, body) {
    return new Request('https://example.org/api/archive', {
      headers: admin ? { Authorization: 'Bearer local%20test' } : {},
      method: body ? 'POST' : 'GET',
      body: body && JSON.stringify(body),
    });
  }

  return {
    env,
    read: (admin = false) => onRequestGet({ env, request: request(admin) }),
    save: (items, admin = true) => onRequestPost({ env, request: request(admin, items) }),
  };
}

test('legacy posts stay public and only admins receive hidden posts', async () => {
  const api = archive();
  const response = await api.read();
  assert.deepEqual(await response.json(), [posts[0]]);
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  assert.deepEqual(await (await api.read(true)).json(), posts);
  assert.equal((await api.save([], false)).status, 401);
  api.env.ADMIN_PASSWORD = undefined;
  assert.equal((await api.read(true)).status, 401);
  assert.equal((await api.save([])).status, 401);
});

test('hiding everything and republishing preserves IDs and contents', async () => {
  const api = archive();
  const hidden = posts.map(item => ({ ...item, hidden: true }));
  assert.equal((await api.save(hidden)).status, 200);
  assert.deepEqual(await (await api.read()).json(), []);
  assert.deepEqual(await (await api.read(true)).json(), hidden);
  const visible = hidden.map(item => ({ ...item, hidden: false }));
  assert.equal((await api.save(visible)).status, 200);
  assert.deepEqual(await (await api.read()).json(), visible);
  assert.equal((await api.save([])).status, 200);
  assert.deepEqual(await (await api.read()).json(), []);
});

test('bad writes and storage errors do not replace saved posts with sample data', async () => {
  const api = archive();
  assert.equal((await api.save([{ ...posts[0], hidden: 'false' }])).status, 400);
  assert.equal((await api.save([posts[0], posts[0]])).status, 400);
  api.env.ARCHIVE_KV.put = async () => { throw new Error('Unavailable'); };
  assert.equal((await api.save([])).status, 503);
  assert.deepEqual(await (await api.read(true)).json(), posts);
  api.env.ARCHIVE_KV.get = async () => { throw new Error('Unavailable'); };
  assert.equal((await api.read()).status, 503);
  assert.equal((await api.read(true)).status, 503);
});
