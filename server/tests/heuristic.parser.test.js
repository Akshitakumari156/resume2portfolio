import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWithHeuristics, _internal } from '../src/services/parser/heuristic.parser.js';
import { normalizeProfile } from '../src/services/parser/normalize.js';

const parse = (text, links = []) => normalizeProfile(parseWithHeuristics({ text, links }), { links });

test('detects headings, including inline "Heading: content" form', () => {
  assert.deepEqual(_internal.detectHeading('WORK EXPERIENCE'), { key: 'experience', rest: '' });
  assert.deepEqual(_internal.detectHeading('Technical Skills:'), { key: 'skills', rest: '' });
  assert.deepEqual(_internal.detectHeading('Skills: React, Node'), { key: 'skills', rest: 'React, Node' });
  // "Languages:" inside a skills block must NOT start a new (ignored) section
  assert.equal(_internal.detectHeading('Languages: Java, Python'), null);
  assert.equal(_internal.detectHeading('Built a dashboard used by 40 teams'), null);
});

test('extracts date ranges in common formats', () => {
  assert.deepEqual(_internal.extractDates('SDE Intern Jun 2024 - Present'), {
    startDate: 'Jun 2024',
    endDate: 'Present',
    rest: 'SDE Intern',
  });
  assert.equal(_internal.extractDates('College 2019 – 2023').startDate, '2019');
  assert.equal(_internal.extractDates('Project 03/2024 to 05/2024').endDate, '05/2024');
});

test('splitList ignores commas inside parentheses', () => {
  assert.deepEqual(_internal.splitList('React, AWS (EC2, S3), Docker'), ['React', 'AWS (EC2, S3)', 'Docker']);
});

test('parses a resume with a different layout (company line first, "at" style roles)', () => {
  const text = `PRIYA SHARMA
Backend Developer
priya.sharma@example.com • +1 415 555 0134 • github.com/priya-demo
PROFESSIONAL SUMMARY
Backend developer focused on distributed systems and APIs.
WORK EXPERIENCE
Data Engineer at Quantix Analytics Jan 2023 – Present
- Built streaming pipelines with Kafka and Spark processing 2M events per day.
- Reduced warehouse costs by 30% through partitioning.
Orbit Labs | San Francisco, CA
Backend Intern Jun 2022 – Aug 2022
- Implemented gRPC services in Go.
EDUCATION
Stanford University
M.S. in Computer Science 2021 – 2023 | GPA: 3.9/4.0
SKILLS
Go, Python, Kafka, Spark, PostgreSQL, Kubernetes
AWARDS
- Dean's List 2022`;

  const p = parse(text);
  assert.equal(p.name, 'Priya Sharma');
  assert.equal(p.headline, 'Backend Developer');
  assert.equal(p.contact.email, 'priya.sharma@example.com');
  assert.equal(p.contact.github, 'https://github.com/priya-demo');
  assert.match(p.summary, /distributed systems/);

  assert.equal(p.experience.length, 2);
  assert.equal(p.experience[0].role, 'Data Engineer');
  assert.equal(p.experience[0].company, 'Quantix Analytics');
  assert.equal(p.experience[0].endDate, 'Present');
  assert.equal(p.experience[0].highlights.length, 2);
  assert.equal(p.experience[1].role, 'Backend Intern');
  assert.equal(p.experience[1].company, 'Orbit Labs');
  assert.equal(p.experience[1].employmentType, 'Internship');

  assert.equal(p.education[0].institution, 'Stanford University');
  assert.match(p.education[0].score, /3\.9/);
  assert.deepEqual(p.skills[0].items, ['Go', 'Python', 'Kafka', 'Spark', 'PostgreSQL', 'Kubernetes']);
  assert.deepEqual(p.achievements, ["Dean's List 2022"]);
});

test('never invents data: missing sections stay empty', () => {
  const p = parse(`John Doe
john@example.com
EDUCATION
Springfield University 2020 - 2024
B.Sc. in Physics`);
  assert.equal(p.name, 'John Doe');
  assert.equal(p.headline, null);
  assert.equal(p.summary, null);
  assert.deepEqual(p.experience, []);
  assert.deepEqual(p.projects, []);
  assert.deepEqual(p.certifications, []);
  assert.equal(p.education.length, 1);
});

test('uses embedded PDF hyperlinks to recover LinkedIn', () => {
  const p = parse('Jane Roe\njane@example.com\nLinkedIn | GitHub\nSKILLS\nJava', [
    'https://www.linkedin.com/in/jane-roe-demo',
  ]);
  assert.equal(p.contact.linkedin, 'https://www.linkedin.com/in/jane-roe-demo');
});

test('does not mistake technology names for project links', () => {
  const p = parse(`Sam Lee
PROJECTS
ChatApp | Socket.io, Node.js 2024
- Realtime chat app.`);
  assert.equal(p.projects[0].name, 'ChatApp');
  assert.equal(p.projects[0].link, null);
  assert.deepEqual(p.projects[0].technologies, ['Socket.io', 'Node.js']);
});
