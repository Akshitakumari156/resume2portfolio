import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Force the offline parser so tests are deterministic and never call a paid API.
process.env.PARSER_MODE = 'heuristic';
const { createApp } = await import('../src/app.js');

const here = path.dirname(fileURLToPath(import.meta.url));
const samplePdf = path.resolve(here, '../../samples/sample-resume-full.pdf');

let server;
let base;
before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

const upload = (buffer, filename, type = 'application/pdf') => {
  const form = new FormData();
  form.append('resume', new Blob([buffer], { type }), filename);
  return fetch(`${base}/resume/parse`, { method: 'POST', body: form });
};

test('GET /api/health', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.data.status, 'ok');
});

test('POST /api/resume/parse → profile + portfolio HTML', { skip: !fs.existsSync(samplePdf) && 'run `npm run samples` first' }, async () => {
  const res = await upload(fs.readFileSync(samplePdf), 'resume.pdf');
  assert.equal(res.status, 200);
  const { data } = await res.json();
  assert.equal(data.profile.name, 'Aarav Mehta');
  assert.equal(data.profile.experience.length, 2);
  assert.ok(data.profile.projects.length >= 3);
  assert.equal(data.meta.parser, 'heuristic');
  assert.match(data.html, /Aarav Mehta/);
});

test('rejects requests without a file', async () => {
  const res = await fetch(`${base}/resume/parse`, { method: 'POST', body: new FormData() });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, 'NO_FILE');
});

test('rejects non-PDF uploads by type', async () => {
  const res = await upload(Buffer.from('hello'), 'notes.txt', 'text/plain');
  assert.equal(res.status, 415);
  assert.equal((await res.json()).error.code, 'UNSUPPORTED_FILE_TYPE');
});

test('rejects files that pretend to be PDFs', async () => {
  const res = await upload(Buffer.from('PK\u0003\u0004 this is really a zip'), 'fake.pdf');
  assert.equal(res.status, 415);
  assert.equal((await res.json()).error.code, 'INVALID_PDF');
});

test('rejects corrupted PDFs gracefully', async () => {
  const res = await upload(Buffer.from('%PDF-1.7\n garbage garbage'), 'broken.pdf');
  assert.equal(res.status, 422);
  assert.equal((await res.json()).error.code, 'PDF_UNREADABLE');
});

test('POST /api/portfolio/render re-renders with a new accent', async () => {
  const res = await fetch(`${base}/portfolio/render`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profile: { name: 'Test User', skills: [{ category: 'X', items: ['Go'] }] }, accent: 'rose' }),
  });
  assert.equal(res.status, 200);
  const { data } = await res.json();
  assert.equal(data.meta.accent, 'rose');
  assert.match(data.html, /--accent:#f43f5e/);
});

test('POST /api/portfolio/render validates its body', async () => {
  const res = await fetch(`${base}/portfolio/render`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nope: true }),
  });
  assert.equal(res.status, 400);
});

test('unknown API routes return JSON 404', async () => {
  const res = await fetch(`${base}/does-not-exist`);
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error.code, 'NOT_FOUND');
});
