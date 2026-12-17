import { emptyProfile } from './schema.js';

/**
 * Rule-based resume parser — works fully offline with no API key.
 *
 * Strategy:
 *   1. Pull contact details (email, phone, links) from the whole document with regexes.
 *   2. Split the text into sections by recognising common resume headings.
 *   3. Treat everything above the first heading as the header (name + headline).
 *   4. Parse each section with a small dedicated function.
 *
 * It is deliberately conservative: when unsure it leaves a field empty
 * rather than guessing.
 */

// ---------------------------------------------------------------------------
// Patterns
// ---------------------------------------------------------------------------

const MONTH =
  '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?';
const DATE = `(?:${MONTH}\\s*'?\\d{2,4}|\\d{1,2}[/.-]\\d{4}|(?:19|20)\\d{2})`;
const END = `(?:${DATE}|Present|Current|Now|Ongoing|Till Date|Today)`;
const DATE_RANGE_RE = new RegExp(`(${DATE})\\s*(?:–|—|-|to|until|~)\\s*(${END})`, 'i');
const SINGLE_DATE_RE = new RegExp(`(?:Expected\\s+)?(${END})`, 'i');

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/;
const URL_RE =
  /\b(?:https?:\/\/)?(?:www\.)?(?:[a-z0-9-]+\.)+(?:com|in|io|dev|me|org|net|app|co|ai|tech|xyz|site|page|vercel\.app|netlify\.app|github\.io)(?:\/[^\s,|)]*)?/gi;
const BULLET_RE = /^\s*(?:[•●▪◦‣∙·○■□➢➤►▸✓✔*–-]|\d+[.)])\s+/;

const SCORE_RE =
  /\b(?:C?GPA|SGPA|CPI|Percentage|Score|Marks)\s*[:\-–]?\s*\d+(?:\.\d+)?\s*(?:\/\s*\d+(?:\.\d+)?)?%?|\b\d{2}(?:\.\d+)?\s*%|\b\d(?:\.\d{1,2})?\s*\/\s*10(?:\.0)?\b/i;

const DEGREE_RE =
  /\b(?:B\.?\s?Tech|M\.?\s?Tech|B\.?\s?E\b|M\.?\s?E\b|B\.?\s?Sc|M\.?\s?Sc|B\.?\s?C\.?\s?A|M\.?\s?C\.?\s?A|B\.?\s?Com|M\.?\s?Com|B\.?\s?B\.?\s?A|M\.?\s?B\.?\s?A|B\.?\s?A\b|M\.?\s?A\b|Ph\.?\s?D|Bachelor(?:'s)?(?: of)?|Master(?:'s)?(?: of)?|Diploma|Associate|Doctor(?:ate)?|Intermediate|Matriculation|Senior Secondary|Higher Secondary|Secondary|High School|Class\s+(?:X|XII|10|12)(?:th)?|(?:10|12)th|HSC|SSC|CBSE|ICSE)\b[^,|\n]*/i;

const INSTITUTION_RE =
  /\b(?:University|Institute|College|School|Academy|Vidyalaya|Polytechnic|IIT|IIIT|NIT|BITS|IIM|Campus)\b/i;

const ROLE_RE =
  /\b(?:Engineer|Developer|Intern(?:ship)?|Analyst|Lead|Manager|Designer|Scientist|Consultant|Architect|Associate|Researcher|Research Assistant|Teaching Assistant|Assistant|Specialist|Administrator|Head|Coordinator|Member|Volunteer|Founder|Co-Founder|Officer|Trainee|Fellow|Mentor|Tutor|Programmer|SDE|Executive|Representative|Ambassador|Secretary|President|Captain)\b/i;

// Heading aliases → section keys. Order matters only for readability.
const SECTION_ALIASES = {
  summary: [
    'summary', 'professional summary', 'profile', 'profile summary', 'about', 'about me', 'objective',
    'career objective', 'professional profile', 'introduction', 'overview', 'personal statement',
  ],
  education: ['education', 'academic background', 'academics', 'academic details', 'educational qualifications', 'qualifications', 'education and training', 'academic qualifications'],
  experience: [
    'experience', 'work experience', 'professional experience', 'employment', 'employment history',
    'work history', 'internships', 'internship', 'internship experience', 'industry experience',
    'positions of responsibility', 'position of responsibility', 'leadership', 'leadership experience',
    'volunteer experience', 'volunteering', 'extracurricular activities', 'extra curricular activities',
    'relevant experience', 'professional background', 'experience and internships',
  ],
  skills: [
    'skills', 'technical skills', 'key skills', 'core skills', 'skills and interests', 'skills & interests',
    'technologies', 'tech stack', 'core competencies', 'competencies', 'technical proficiency',
    'technical expertise', 'areas of expertise', 'skill set', 'skillset', 'tools and technologies', 'programming skills',
    'technical skills and interests', 'relevant skills', 'soft skills',
  ],
  projects: ['projects', 'personal projects', 'academic projects', 'key projects', 'selected projects', 'technical projects', 'project experience', 'major projects', 'notable projects'],
  certifications: ['certifications', 'certification', 'certificates', 'licenses and certifications', 'licenses & certifications', 'courses', 'courses and certifications', 'courses & certifications', 'certifications and courses', 'online courses', 'trainings', 'training'],
  achievements: [
    'achievements', 'awards', 'honors', 'honours', 'awards and achievements', 'achievements and awards',
    'honors and awards', 'honours and awards', 'accomplishments', 'awards & achievements',
    'achievements & awards', 'scholastic achievements', 'competitive programming', 'publications',
  ],
  // Recognised so their content doesn't bleed into the previous section, but not rendered.
  ignore: ['hobbies', 'interests', 'languages', 'references', 'declaration', 'personal details', 'personal information', 'contact', 'contact information', 'coursework', 'relevant coursework'],
};

const HEADING_LOOKUP = new Map(
  Object.entries(SECTION_ALIASES).flatMap(([key, aliases]) => aliases.map((a) => [a, key])),
);

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const clean = (s) =>
  String(s ?? '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s|,;:–—-]+|[\s|,;:–—-]+$/g, '')
    .trim();

const stripBullet = (line) => line.replace(BULLET_RE, '').trim();
const isBullet = (line) => BULLET_RE.test(line);

const normaliseHeading = (line) =>
  line
    .toLowerCase()
    .replace(/[:•|_*#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Returns { key, rest } if the line is a section heading ("Skills" or "Skills: React, Node"). */
const detectHeading = (line) => {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 60) return null;

  const whole = normaliseHeading(trimmed);
  if (HEADING_LOOKUP.has(whole)) return { key: HEADING_LOOKUP.get(whole), rest: '' };

  // Inline form: "Technical Skills: Java, Python"
  const m = trimmed.match(/^([A-Za-z &/]{3,40}):\s*(.+)$/);
  if (m) {
    const head = normaliseHeading(m[1]);
    // "Languages: Java, Python" inside a skills block is a skill category, not a new section.
    const key = HEADING_LOOKUP.get(head);
    if (key && key !== 'ignore') return { key, rest: m[2] };
  }
  return null;
};

const extractDates = (line) => {
  const range = line.match(DATE_RANGE_RE);
  if (range) {
    return { startDate: clean(range[1]), endDate: clean(range[2]), rest: clean(line.replace(range[0], ' ')) };
  }
  const single = line.match(SINGLE_DATE_RE);
  if (single) {
    return { startDate: null, endDate: clean(single[1]), rest: clean(line.replace(single[0], ' ')) };
  }
  return { startDate: null, endDate: null, rest: line };
};

const hasDate = (line) => DATE_RANGE_RE.test(line) || new RegExp(`(?:^|\\s|\\()${DATE}(?:$|\\s|\\))`, 'i').test(line);

const withProtocol = (url) => (/^https?:\/\//i.test(url) ? url : `https://${url.replace(/^\/\//, '')}`);

const stripEmails = (text) => text.replace(new RegExp(EMAIL_RE.source, 'g'), ' ');

/**
 * Finds URLs in running text. To avoid treating tech names like "Socket.io"
 * or "Node.js" as links, a match must have a protocol, "www.", or a path.
 */
const findUrls = (line) =>
  (stripEmails(line).match(URL_RE) ?? [])
    .map((u) => u.replace(/[.,;)]+$/, ''))
    .filter((u) => /^(https?:\/\/|www\.)/i.test(u) || /\.[a-z]{2,}\/\S+/i.test(u));

/** Splits a list like "React, Node.js | SQL; Git" into items, ignoring commas inside parentheses. */
const splitList = (s) => {
  const items = [];
  let depth = 0;
  let current = '';
  for (const ch of s) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && /[,|;•·]/.test(ch)) {
      items.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  items.push(current);
  return items.map(clean).filter((x) => x && x.length <= 60);
};

/**
 * Joins wrapped lines back into logical lines. A line is treated as a
 * continuation of the previous bullet if it is not itself a bullet, has no
 * dates, and starts in lower case (or the bullet clearly hasn't finished).
 */
const joinWrappedLines = (lines) => {
  const out = [];
  const isDateOnly = (l) => {
    const d = extractDates(l);
    return Boolean(d.endDate) && !d.rest;
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const prev = out[out.length - 1];
    // A URL broken across lines: "github.com/user/" + "repo"
    if (prev && /\/$/.test(prev) && /^[\w.-]+/.test(line) && !isBullet(line)) {
      out[out.length - 1] = `${prev}${line}`;
      continue;
    }
    // A wrapped title / list: "Project | React, Socket.io," + "Node.js, MongoDB"
    // or a date printed on its own line under a title that has no date.
    const titleWrap =
      prev &&
      !isBullet(prev) &&
      !isBullet(line) &&
      !detectHeading(prev) &&
      !detectHeading(line) &&
      ((/[,|&]$/.test(prev) && !hasDate(prev)) || (isDateOnly(line) && !hasDate(prev)));
    if (titleWrap) {
      out[out.length - 1] = `${prev} ${line}`;
      continue;
    }
    const continuation =
      prev &&
      isBullet(prev) &&
      !isBullet(line) &&
      !hasDate(line) &&
      (/^[a-z(&]/.test(line) || /[,&(/-]$|\b(?:and|of|the|to|with|for|in|on|using|a|an)$/i.test(prev));
    if (continuation) out[out.length - 1] = `${prev} ${line}`;
    else out.push(line);
  }
  return out;
};

// ---------------------------------------------------------------------------
// Section splitting
// ---------------------------------------------------------------------------

const splitSections = (lines) => {
  const header = [];
  const sections = {};
  let current = null;

  for (const line of lines) {
    const heading = detectHeading(line);
    if (heading) {
      current = heading.key;
      sections[current] ??= [];
      if (heading.rest) sections[current].push(heading.rest);
      continue;
    }
    if (current) sections[current].push(line);
    else header.push(line);
  }
  return { header, sections };
};

// ---------------------------------------------------------------------------
// Contact + header
// ---------------------------------------------------------------------------

const extractContact = (text, embeddedLinks, headerLines = []) => {
  const contact = emptyProfile().contact;
  contact.email = text.match(EMAIL_RE)?.[0] ?? null;
  text = stripEmails(text);

  // A bare domain in the header (e.g. "janedoe.dev") is a personal website.
  const headerUrls = (stripEmails(headerLines.join(' ')).match(URL_RE) ?? []).filter(
    (u) => !/linkedin|github|leetcode|codeforces|codechef|hackerrank|kaggle|medium|twitter|x\.com|gitlab/i.test(u),
  );
  if (headerUrls[0]) contact.website = withProtocol(headerUrls[0].replace(/[.,;)]+$/, ''));

  // Phone: take the first match with at least 10 digits that isn't a date range / year list.
  for (const m of text.matchAll(new RegExp(PHONE_RE.source, 'g'))) {
    const digits = m[0].replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 13 && !/^(19|20)\d{2}\D+(19|20)\d{2}$/.test(m[0].trim())) {
      contact.phone = clean(m[0]);
      break;
    }
  }

  const urls = [
    ...embeddedLinks.filter((u) => /^https?:/i.test(u)),
    ...(text.match(URL_RE) ?? []),
  ]
    .map((u) => u.replace(/[.,;)]+$/, ''))
    .filter((u) => !/@/.test(u));

  const seen = new Set();
  for (const raw of urls) {
    const url = withProtocol(raw);
    const key = url.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    if (seen.has(key)) continue;
    seen.add(key);
    if (/linkedin\.com\/in\//i.test(url)) contact.linkedin ??= url;
    else if (/github\.com\/[^/]+\/?$/i.test(url)) contact.github ??= url;
    else if (/leetcode\.com|codeforces\.com|codechef\.com|hackerrank\.com|kaggle\.com|medium\.com|behance\.net|dribbble\.com|x\.com|twitter\.com|gitlab\.com/i.test(url)) {
      const label = url.match(/(leetcode|codeforces|codechef|hackerrank|kaggle|medium|behance|dribbble|gitlab|twitter|x)\./i)?.[1] ?? 'Link';
      contact.others.push({ label: label === 'x' ? 'X' : label[0].toUpperCase() + label.slice(1), url });
    }
  }
  return contact;
};

const looksLikeName = (line) => {
  const l = clean(line);
  if (!l || l.length > 40 || /[@\d]|https?:|www\./i.test(l)) return false;
  const words = l.split(/\s+/);
  return words.length >= 1 && words.length <= 5 && words.every((w) => /^[A-Za-z][A-Za-z.'-]*$/.test(w));
};

const isContactLine = (line) =>
  EMAIL_RE.test(line) ||
  /linkedin|github|https?:|www\./i.test(line) ||
  (PHONE_RE.test(line) && line.replace(/\D/g, '').length >= 10);

const parseHeader = (headerLines) => {
  let name = null;
  let headline = null;
  let location = null;
  const rest = [];

  for (const line of headerLines) {
    if (!name && looksLikeName(line)) {
      // Normalise ALL CAPS names: "ARJUN NAIR" → "Arjun Nair"
      const n = clean(line);
      name = n === n.toUpperCase() ? n.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : n;
      continue;
    }
    if (isContactLine(line)) {
      // Contact lines sometimes carry the city: "Jaipur, India | +91 ... | mail@x.com"
      for (const part of line.split(/[|•·]/).map(clean)) {
        if (part && !isContactLine(part) && /^[A-Za-z .]+,\s*[A-Za-z .]+$/.test(part) && part.length < 40) location ??= part;
      }
      continue;
    }
    rest.push(clean(line));
  }

  // First short, non-contact line after the name is the headline.
  const candidate = rest.find((l) => l && l.length <= 90 && !/[.]$/.test(l));
  if (candidate) {
    if (/^[A-Za-z .]+,\s*[A-Za-z .]+$/.test(candidate) && !ROLE_RE.test(candidate)) location ??= candidate;
    else headline = candidate;
  }
  // A longer paragraph in the header is effectively a summary.
  const summary = rest.filter((l) => l !== headline && l !== location && l.length > 90).join(' ') || null;
  return { name, headline, location, summary };
};

// ---------------------------------------------------------------------------
// Section parsers
// ---------------------------------------------------------------------------

const parseSummary = (lines) => clean(lines.map(stripBullet).join(' ')) || null;

const parseSkills = (lines) => {
  const groups = [];
  const general = [];
  for (const raw of lines) {
    const line = stripBullet(raw);
    const m = line.match(/^([A-Za-z][A-Za-z &/+.-]{1,40}?)\s*[:–—]\s*(.+)$/);
    if (m) {
      const items = splitList(m[2]);
      if (items.length) groups.push({ category: clean(m[1]), items });
    } else {
      general.push(...splitList(line));
    }
  }
  if (general.length) groups.push({ category: groups.length ? 'Other' : 'Skills', items: general });
  return groups;
};

/** Generic "entries made of a header line + bullets" splitter used by education/experience/projects. */
const splitEntries = (lines, isNewEntryHeader) => {
  const entries = [];
  let cur = null;
  for (const line of lines) {
    if (isBullet(line)) {
      if (!cur) {
        cur = { head: [], bullets: [] };
        entries.push(cur);
      }
      cur.bullets.push(stripBullet(line));
      continue;
    }
    if (!cur || isNewEntryHeader(line, cur)) {
      cur = { head: [line], bullets: [] };
      entries.push(cur);
    } else if (cur.bullets.length) {
      // Text after bullets that isn't a new header: treat as another bullet.
      cur.bullets.push(line);
    } else {
      cur.head.push(line);
    }
  }
  return entries;
};

const parseEducation = (lines) => {
  const entries = splitEntries(lines, (line, cur) => {
    const headText = cur.head.join(' ');
    // New entry when we see a second institution or a second degree.
    if (INSTITUTION_RE.test(line) && INSTITUTION_RE.test(headText)) return true;
    if (DEGREE_RE.test(line) && DEGREE_RE.test(headText) && cur.head.length >= 2) return true;
    return cur.bullets.length > 0;
  });

  return entries
    .map(({ head, bullets }) => {
      const joined = head.join(' | ');
      const { startDate, endDate, rest } = extractDates(joined);
      const score = rest.match(SCORE_RE)?.[0] ?? bullets.join(' ').match(SCORE_RE)?.[0] ?? null;
      const withoutScore = score ? rest.replace(score, ' ') : rest;
      const parts = withoutScore.split(/\s*[|]\s*|\s{2,}|\s[–—]\s/).map(clean).filter(Boolean);

      const institution = parts.find((p) => INSTITUTION_RE.test(p)) ?? parts.find((p) => !DEGREE_RE.test(p)) ?? null;
      const degreeRaw = parts.find((p) => p !== institution && DEGREE_RE.test(p)) ?? null;
      let degree = degreeRaw;
      let field = null;
      if (degreeRaw) {
        const fm = degreeRaw.match(/^(.*?)\s*(?:in|,|-|–)\s+(.+)$/i);
        if (fm && DEGREE_RE.test(fm[1])) {
          degree = clean(fm[1]);
          field = clean(fm[2]);
        }
      }
      const location = parts.find((p) => p !== institution && p !== degreeRaw && /^[A-Za-z .]+,\s*[A-Za-z .]+$/.test(p) && p.length < 40) ?? null;

      return {
        institution: institution ?? degree ?? '',
        degree: institution ? degree : null,
        field,
        startDate,
        endDate,
        score: score ? clean(score) : null,
        location,
        highlights: bullets.filter((b) => !(score && b.includes(score) && b.length < score.length + 15)),
      };
    })
    .filter((e) => e.institution);
};

const splitRoleCompany = (text) => {
  // "Software Engineer Intern at Acme Corp" / "Acme Corp | SDE Intern" / "Acme Corp — Intern"
  const at = text.match(/^(.*?)\s+(?:at|@)\s+(.+)$/i);
  if (at) return { role: clean(at[1]), company: clean(at[2]) };
  const parts = text.split(/\s*[|,]\s*|\s+[–—-]\s+/).map(clean).filter(Boolean);
  if (parts.length >= 2) {
    const roleIdx = parts.findIndex((p) => ROLE_RE.test(p));
    if (roleIdx >= 0) {
      const role = parts[roleIdx];
      const others = parts.filter((_, i) => i !== roleIdx);
      const company = others.find((p) => !/^[A-Za-z .]+,\s*[A-Za-z .]+$/.test(p)) ?? others[0];
      const location = others.find((p) => p !== company) ?? null;
      return { role, company, location };
    }
    return { role: parts[1], company: parts[0], location: parts[2] ?? null };
  }
  return ROLE_RE.test(text) ? { role: clean(text), company: null } : { role: null, company: clean(text) };
};

const parseExperience = (lines) => {
  const entries = splitEntries(lines, (line, cur) => {
    if (cur.bullets.length === 0) return cur.head.length >= 2 && hasDate(cur.head.join(' ')) && hasDate(line);
    // After bullets, a short line or a dated line starts a new entry.
    return hasDate(line) || (line.length < 70 && /^[A-Z]/.test(line) && !/[.]$/.test(line));
  });

  return entries
    .map(({ head, bullets }) => {
      let startDate = null;
      let endDate = null;
      const texts = [];
      for (const h of head) {
        const d = extractDates(h);
        if (d.endDate && !endDate) {
          startDate = d.startDate;
          endDate = d.endDate;
        }
        if (d.rest) texts.push(d.rest);
      }

      let role = null;
      let company = null;
      let location = null;
      if (texts.length >= 2) {
        // Two header lines (e.g. "Acme Corp | Bengaluru" + "SDE Intern"):
        // whichever line contains a role keyword is the role.
        const [a, b] = texts;
        const roleIsA = !(ROLE_RE.test(b) && !ROLE_RE.test(a));
        role = roleIsA ? a : b;
        company = roleIsA ? b : a;
        // Split a trailing location off the company line: "Acme Corp | Bengaluru, India"
        const loc = company.match(/^(.*?)\s*[|,–—]\s*([A-Za-z .]+(?:,\s*[A-Za-z .]+)?)$/);
        if (loc && !ROLE_RE.test(loc[2]) && !INSTITUTION_RE.test(loc[2])) {
          company = clean(loc[1]);
          location = clean(loc[2]);
        }
      } else if (texts.length === 1) {
        ({ role, company, location = null } = splitRoleCompany(texts[0]));
      }

      role = clean(role ?? '') || null;
      company = clean(company ?? '') || null;
      const typeSource = `${role ?? ''} ${company ?? ''}`;
      const employmentType = /intern/i.test(typeSource)
        ? 'Internship'
        : /volunteer/i.test(typeSource)
          ? 'Volunteer'
          : /freelance/i.test(typeSource)
            ? 'Freelance'
            : /part[- ]time/i.test(typeSource)
              ? 'Part-time'
              : null;

      return {
        role: role ?? company ?? '',
        company: role ? company : null,
        employmentType,
        location: location ? clean(location) : null,
        startDate,
        endDate,
        highlights: bullets.map(clean).filter(Boolean),
      };
    })
    .filter((e) => e.role);
};

const parseProjects = (lines) => {
  const entries = splitEntries(lines, (line, cur) => {
    if (cur.bullets.length) return !/^[a-z]/.test(line) && line.length < 100;
    // Two-line headers ("Name | Tech" then "Description...") are fine; a third short line is a new project.
    return cur.head.length >= 2 && line.length < 60 && !/^(tech|stack|tools|built with|technologies)/i.test(line);
  });

  return entries
    .map(({ head, bullets }) => {
      const first = head[0] ?? '';
      const { startDate, endDate, rest } = extractDates(first);
      const urls = [...head, ...bullets].flatMap(findUrls);
      let nameAndTech = rest;
      for (const u of findUrls(rest)) nameAndTech = nameAndTech.replace(u, ' ');
      nameAndTech = nameAndTech.replace(/\b(?:GitHub|Live|Demo|Link|Code|Source)\b/gi, ' ');

      let name = clean(nameAndTech);
      let subtitle = null;
      let technologies = [];
      // 1) "Name | React, Node"  2) "Name (React, Node)"  3) "Name: React, Node"
      const pipe = name.match(/^(.*?)\s*\|\s*(.+)$/);
      const paren = name.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
      const colon = name.match(/^(.*?):\s*(.+)$/);
      const techSplit = pipe ?? paren ?? colon;
      if (techSplit && (techSplit[2].includes(',') || techSplit[2].length < 40)) {
        name = clean(techSplit[1]);
        technologies = splitList(techSplit[2]);
      }
      // "DevCollab – Real-time Pair Programming Platform" → name + subtitle
      const dash = name.match(/^(.+?)\s+[–—-]\s+(.+)$/);
      if (dash) {
        if (!technologies.length && dash[2].includes(',')) {
          technologies = splitList(dash[2]);
        } else {
          subtitle = clean(dash[2]);
        }
        name = clean(dash[1]);
      }

      const descriptionLines = subtitle ? [subtitle] : [];
      const highlights = [];
      for (const line of [...head.slice(1), ...bullets]) {
        const tech = line.match(/^(?:Tech(?:nologies)?(?:\s*Stack)?|Stack|Tools|Built\s*with)\s*[:–—-]\s*(.+)$/i);
        if (tech) technologies = [...technologies, ...splitList(tech[1])];
        else if (head.includes(line)) descriptionLines.push(line);
        else highlights.push(line);
      }

      const date = endDate ? (startDate ? `${startDate} – ${endDate}` : endDate) : null;
      return {
        name: clean(name),
        description: clean(descriptionLines.join(' ')) || null,
        technologies: [...new Set(technologies.map(clean).filter(Boolean))],
        link: urls[0] ? withProtocol(urls[0]) : null,
        date,
        // The URL is shown as the card's link button, so drop it from bullet text.
        highlights: highlights
          .map((h) => (urls[0] ? h.replace(urls[0], ' ') : h))
          .map(clean)
          .filter(Boolean),
      };
    })
    .filter((p) => p.name && p.name.length <= 100);
};

const parseCertifications = (lines) =>
  lines
    .map(stripBullet)
    .filter(Boolean)
    .map((line) => {
      const { endDate, rest } = extractDates(line);
      const url = findUrls(rest)[0] ?? null;
      const text = clean((url ? rest.replace(url, ' ') : rest).replace(/\(\s*\)/g, ' '));
      // "Name – Issuer", "Name | Issuer", "Name by Issuer", "Name (Issuer)"
      const m =
        text.match(/^(.+?)\s+(?:[–—-]|by|from|@)\s+(.+)$/i) ??
        text.match(/^(.+?)\s*\|\s*(.+)$/) ??
        text.match(/^(.+?)\s*\(([^)]+)\)$/);
      return {
        name: clean(m ? m[1] : text),
        issuer: m ? clean(m[2]) || null : null,
        date: endDate,
        link: url ? withProtocol(url) : null,
      };
    })
    .filter((c) => c.name);

const parseAchievements = (lines) => lines.map(stripBullet).map(clean).filter(Boolean);

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * @param {{ text: string, links?: string[] }} input
 */
export const parseWithHeuristics = ({ text, links = [] }) => {
  const rawLines = text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const lines = joinWrappedLines(rawLines);
  const { header, sections } = splitSections(lines);

  const profile = emptyProfile();
  const head = parseHeader(header);
  profile.name = head.name;
  profile.headline = head.headline;
  profile.contact = extractContact(text, links, header);
  profile.contact.location = head.location;

  profile.summary = sections.summary ? parseSummary(sections.summary) : head.summary;
  if (sections.education) profile.education = parseEducation(sections.education);
  if (sections.experience) profile.experience = parseExperience(sections.experience);
  if (sections.skills) profile.skills = parseSkills(sections.skills);
  if (sections.projects) profile.projects = parseProjects(sections.projects);
  if (sections.certifications) profile.certifications = parseCertifications(sections.certifications);
  if (sections.achievements) profile.achievements = parseAchievements(sections.achievements);

  return profile;
};

// Exported for unit tests.
export const _internal = { detectHeading, extractDates, splitList, joinWrappedLines, parseHeader, extractContact };
