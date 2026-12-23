import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

// Run offline: remove keys so no test calls a paid or external service.
for (const key of ['GEMINI_API_KEY', 'GOOGLE_MAPS_API_KEY', 'VITE_GOOGLE_MAPS_API_KEY', 'N8N_WEBHOOK_URL']) {
  delete process.env[key];
}

let server: Server;
let base = '';

before(async () => {
  const { createServerApp } = await import('../server/src/index');
  await new Promise<void>((resolve) => {
    server = createServerApp().listen(0, '127.0.0.1', () => resolve());
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

const post = (path: string, body: unknown) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

const reportPothole = async (): Promise<string> => {
  const res = await post('/api/incidents', {
    description: 'Large pothole on main road near school',
    latitude: 12.935,
    longitude: 77.624,
  });
  assert.equal(res.status, 201);
  return (await res.json()).id;
};

test('health check responds', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'healthy');
});

test('rejects a report with no description', async () => {
  assert.equal((await post('/api/incidents', { latitude: 12.9, longitude: 77.6 })).status, 400);
});

test('rejects a report with no location', async () => {
  assert.equal((await post('/api/incidents', { description: 'Pothole' })).status, 400);
});

test('unknown incident returns 404', async () => {
  assert.equal((await fetch(`${base}/api/incidents/NOPE`)).status, 404);
});

test('a pothole report is classified and dispatched to a team', async () => {
  const id = await reportPothole();
  let incident: any;
  for (let i = 0; i < 50; i++) {
    incident = await (await fetch(`${base}/api/incidents/${id}`)).json();
    if (incident.status === 'DISPATCHED') break;
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.equal(incident.status, 'DISPATCHED');
  assert.equal(incident.type, 'ROAD_DAMAGE');
  assert.ok(incident.assignedTeamId);
  assert.ok(incident.actions.some((a: any) => a.tool === 'createWorkOrder'));
});

test('a lookalike bank link is high risk', async () => {
  const res = await post('/api/cyber/scan', { url: 'http://sbi-kyc-update.xyz/login' });
  assert.equal((await res.json()).riskLevel, 'HIGH_RISK');
});

test('a known good site is safe', async () => {
  const res = await post('/api/cyber/scan', { url: 'https://www.onlinesbi.sbi' });
  assert.equal((await res.json()).riskLevel, 'SAFE');
});

// Known bugs. `todo` tests report the failure without failing the run.
// Remove the `todo` flag when the bug is fixed.
test('does not resolve an incident without evidence', { todo: 'verify route accepts an empty body' }, async () => {
  const id = await reportPothole();
  await post(`/api/incidents/${id}/verify`, {});
  const incident = await (await fetch(`${base}/api/incidents/${id}`)).json();
  assert.notEqual(incident.status, 'RESOLVED');
});

test('transcription without an API key is not a success', { todo: 'returns success with empty text' }, async () => {
  const res = await post('/api/voice/transcribe', { audio: 'AAAA', audioBase64: 'AAAA', mimeType: 'audio/webm' });
  assert.notEqual((await res.json()).success, true);
});
