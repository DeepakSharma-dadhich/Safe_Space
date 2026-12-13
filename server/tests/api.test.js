const test = require('node:test');
const assert = require('node:assert/strict');

const BASE = process.env.TEST_BASE_URL || 'http://localhost:5000';

const req = async (path, { method = 'GET', token, body } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

test('API health and auth guard return expected status codes', async () => {
  const health = await req('/');
  assert.equal(health.status, 200);
  assert.equal(health.data.message, 'Safe Space API running');

  const unauth = await req('/api/auth/me');
  assert.equal(unauth.status, 401);

  const badJwt = await req('/api/auth/me', { token: 'invalid.token.here' });
  assert.equal(badJwt.status, 401);
});

test('Demo @gmail.com login, profile, post, safety report, and upload validation work', async () => {
  const stamp = Date.now();
  const loginA = await req('/api/auth/login', {
    method: 'POST',
    body: { email: `smoke_a_${stamp}@gmail.com` },
  });
  assert.equal(loginA.status, 200);
  assert.ok(loginA.data.token);
  const tokenA = loginA.data.token;

  const loginB = await req('/api/auth/login', {
    method: 'POST',
    body: { email: `smoke_b_${stamp}@gmail.com` },
  });
  assert.equal(loginB.status, 200);
  const tokenB = loginB.data.token;
  const userBId = loginB.data.user._id;

  // Post creation and fetch
  const postRes = await req('/api/posts', {
    method: 'POST',
    token: tokenA,
    body: { content: 'Smoke test post', postType: 'text' },
  });
  assert.equal(postRes.status, 201);

  // Skill creation + unauthorized reject check
  const skillRes = await req('/api/skills', {
    method: 'POST',
    token: tokenA,
    body: { title: 'Test Guitar', category: 'music', creditCost: 10 },
  });
  assert.equal(skillRes.status, 201);
  const skillId = skillRes.data.skill._id;

  const reqSkill = await req(`/api/skills/${skillId}/request`, {
    method: 'POST',
    token: tokenB,
  });
  assert.equal(reqSkill.status, 200);

  // Non-owner cannot reject
  const badReject = await req('/api/skills/reject', {
    method: 'POST',
    token: tokenB,
    body: { skillId, userId: userBId },
  });
  assert.equal(badReject.status, 401);

  // Owner accepts
  const accept = await req('/api/skills/accept', {
    method: 'POST',
    token: tokenA,
    body: { skillId, userId: userBId },
  });
  assert.equal(accept.status, 200);

  // Cannot double-accept
  const doubleAccept = await req('/api/skills/accept', {
    method: 'POST',
    token: tokenA,
    body: { skillId, userId: userBId },
  });
  assert.equal(doubleAccept.status, 400);

  // Upload rejects invalid image format
  const badUpload = await req('/api/upload', {
    method: 'POST',
    token: tokenA,
    body: { image: 'not-an-image' },
  });
  assert.equal(badUpload.status, 400);

  // Report & block toggle
  const reportRes = await req('/api/safety/report', {
    method: 'POST',
    token: tokenA,
    body: { targetType: 'user', targetId: userBId, reason: 'Smoke test' },
  });
  assert.equal(reportRes.status, 201);

  const blockRes = await req(`/api/safety/block/${userBId}`, {
    method: 'POST',
    token: tokenA,
  });
  assert.equal(blockRes.status, 200);
  assert.equal(blockRes.data.blocked, true);

  const unblockRes = await req(`/api/safety/block/${userBId}`, {
    method: 'POST',
    token: tokenA,
  });
  assert.equal(unblockRes.status, 200);
  assert.equal(unblockRes.data.blocked, false);
});

test('Auto-quarantine on 2 post reports, non-admin guard, and admin moderation actions work', async () => {
  const stamp = Date.now();
  const [u1, u2, u3, admin] = await Promise.all([
    req('/api/auth/login', { method: 'POST', body: { email: `mod_u1_${stamp}@gmail.com` } }),
    req('/api/auth/login', { method: 'POST', body: { email: `mod_u2_${stamp}@gmail.com` } }),
    req('/api/auth/login', { method: 'POST', body: { email: `mod_u3_${stamp}@gmail.com` } }),
    req('/api/auth/login', { method: 'POST', body: { email: 'admin@gmail.com' } }),
  ]);

  assert.equal(admin.data.user.isAdmin, true);

  // Non-admin blocked from /api/admin/overview
  const forbidden = await req('/api/admin/overview', { token: u1.data.token });
  assert.equal(forbidden.status, 403);

  // Harmful keyword blocked upfront
  const harmful = await req('/api/posts', {
    method: 'POST',
    token: u1.data.token,
    body: { content: 'go die', postType: 'text' },
  });
  assert.equal(harmful.status, 400);

  // Create post by u1
  const created = await req('/api/posts', {
    method: 'POST',
    token: u1.data.token,
    body: { content: `Reported post ${stamp}`, postType: 'text' },
  });
  assert.equal(created.status, 201);
  const postId = created.data.post._id;

  // Report 1 by u2 -> still visible to u3, hidden from u2
  const r1 = await req('/api/safety/report', {
    method: 'POST',
    token: u2.data.token,
    body: { targetType: 'post', targetId: postId, reason: 'Inappropriate' },
  });
  assert.equal(r1.status, 201);
  assert.equal(r1.data.autoHidden, false);

  // Report 2 by u3 -> autoHidden becomes true
  const r2 = await req('/api/safety/report', {
    method: 'POST',
    token: u3.data.token,
    body: { targetType: 'post', targetId: postId, reason: 'Harassment' },
  });
  assert.equal(r2.status, 201);
  assert.equal(r2.data.autoHidden, true);

  // Admin sees report without any email field exposed
  const overview = await req('/api/admin/overview?status=open', { token: admin.data.token });
  assert.equal(overview.status, 200);
  const found = overview.data.reports.find(r => r.targetId === postId);
  assert.ok(found);
  assert.equal(found.reportedUser.email, undefined);

  // Admin deletes reported post
  const del = await req(`/api/admin/reports/${found._id}/action`, {
    method: 'POST',
    token: admin.data.token,
    body: { action: 'delete_post' },
  });
  assert.equal(del.status, 200);

  // Admin can list users (without emails) and mute/unmute
  const usersRes = await req('/api/admin/users', { token: admin.data.token });
  assert.equal(usersRes.status, 200);
  assert.ok(usersRes.data.users.length >= 1);
  assert.equal(usersRes.data.users[0].email, undefined);

  const muteRes = await req(`/api/admin/users/${u1.data.user._id}/action`, {
    method: 'POST',
    token: admin.data.token,
    body: { action: 'mute_24h' },
  });
  assert.equal(muteRes.status, 200);

  const blockedPost = await req('/api/posts', {
    method: 'POST',
    token: u1.data.token,
    body: { content: 'While muted', postType: 'text' },
  });
  assert.equal(blockedPost.status, 403);

  const unmuteRes = await req(`/api/admin/users/${u1.data.user._id}/action`, {
    method: 'POST',
    token: admin.data.token,
    body: { action: 'unmute' },
  });
  assert.equal(unmuteRes.status, 200);
});
