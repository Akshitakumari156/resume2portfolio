import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeProfile, safeUrl, isProfileEmpty } from '../src/services/parser/normalize.js';
import { renderPortfolio } from '../src/services/portfolio/template.js';

test('safeUrl adds https and rejects dangerous protocols', () => {
  assert.equal(safeUrl('github.com/user'), 'https://github.com/user');
  assert.equal(safeUrl('javascript:alert(1)'), null);
  assert.equal(safeUrl('data:text/html,hi'), null);
  assert.equal(safeUrl('not a url'), null);
});

test('normalizeProfile removes placeholders, empty entries and duplicate skills', () => {
  const p = normalizeProfile({
    name: '  Ada Lovelace ',
    headline: 'N/A',
    contact: { email: 'mailto:ada@example.com', others: [{ label: 'x', url: 'javascript:void(0)' }] },
    skills: [
      { category: 'Languages', items: ['Python', 'python', ''] },
      { category: 'Other', items: ['Python'] },
    ],
    experience: [{ role: '', company: '', highlights: [] }],
    achievements: ['', 'Won a prize', 'won a prize'],
  });
  assert.equal(p.name, 'Ada Lovelace');
  assert.equal(p.headline, null);
  assert.equal(p.contact.email, 'ada@example.com');
  assert.deepEqual(p.contact.others, []);
  assert.deepEqual(p.skills, [{ category: 'Languages', items: ['Python'] }]);
  assert.deepEqual(p.experience, []);
  assert.deepEqual(p.achievements, ['Won a prize']);
});

test('isProfileEmpty detects non-resume content', () => {
  assert.equal(isProfileEmpty(normalizeProfile({})), true);
  assert.equal(isProfileEmpty(normalizeProfile({ name: 'A B' })), false);
});

test('portfolio hides sections that have no data', () => {
  const htmlOut = renderPortfolio(
    normalizeProfile({
      name: 'Riya Kapoor',
      contact: { email: 'riya@example.com' },
      skills: [{ category: 'Skills', items: ['Python'] }],
    }),
  );
  assert.match(htmlOut, /id="skills"/);
  assert.match(htmlOut, /id="contact"/);
  for (const missing of ['about', 'experience', 'projects', 'education', 'achievements']) {
    assert.doesNotMatch(htmlOut, new RegExp(`id="${missing}"`), `${missing} should be hidden`);
    assert.doesNotMatch(htmlOut, new RegExp(`href="#${missing}"`), `${missing} nav link should be hidden`);
  }
});

test('portfolio escapes HTML from the resume (no XSS)', () => {
  const htmlOut = renderPortfolio(
    normalizeProfile({ name: '<script>alert(1)</script>', summary: '"><img src=x onerror=alert(1)>' }),
  );
  assert.doesNotMatch(htmlOut, /<script>alert\(1\)<\/script>/);
  assert.doesNotMatch(htmlOut, /<img src=x/);
  assert.match(htmlOut, /&lt;script&gt;/);
});

test('portfolio is a complete, responsive HTML document', () => {
  const htmlOut = renderPortfolio(normalizeProfile({ name: 'Test User', headline: 'Engineer' }), { accent: 'emerald' });
  assert.match(htmlOut, /^<!doctype html>/);
  assert.match(htmlOut, /name="viewport"/);
  assert.match(htmlOut, /@media \(max-width:760px\)/);
  assert.match(htmlOut, /--accent:#10b981/);
  assert.match(htmlOut, /<title>Test User \| Engineer<\/title>/);
});
