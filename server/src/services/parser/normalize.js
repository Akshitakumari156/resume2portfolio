import { ProfileSchema, emptyProfile } from './schema.js';

/**
 * Post-processing applied to the output of BOTH parsers so the template can
 * trust the data:
 *  - trims strings, turns "", "N/A", "null" into null
 *  - drops empty array entries and empty sections (→ no blank sections on the page)
 *  - de-duplicates skills
 *  - makes every link an absolute, safe http(s) URL (rejects javascript: etc.)
 *  - fills LinkedIn / GitHub from embedded PDF links if the parser missed them
 */

const PLACEHOLDER = /^(n\/?a|none|null|undefined|-|—|nil|not (?:mentioned|available|provided))$/i;

const s = (value) => {
  if (value === null || value === undefined) return null;
  const v = String(value).replace(/\s+/g, ' ').trim();
  return v && !PLACEHOLDER.test(v) ? v : null;
};

const list = (arr) => (Array.isArray(arr) ? arr.map(s).filter(Boolean) : []);

const uniqCaseInsensitive = (arr) => {
  const seen = new Set();
  return arr.filter((x) => {
    const k = x.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

/** Returns a safe absolute http(s) URL or null. */
export const safeUrl = (value) => {
  const v = s(value);
  if (!v) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v.replace(/^\/+/, '')}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.')) return null;
    return url.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
};

const safeEmail = (value) => {
  const v = s(value)?.replace(/^mailto:/i, '');
  return v && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null;
};

export const normalizeProfile = (raw, { links = [] } = {}) => {
  // Validate shape leniently: merge onto an empty profile so missing keys never crash.
  const base = emptyProfile();
  const p = { ...base, ...(raw ?? {}), contact: { ...base.contact, ...(raw?.contact ?? {}) } };

  const contact = {
    email: safeEmail(p.contact.email),
    phone: s(p.contact.phone),
    location: s(p.contact.location),
    website: safeUrl(p.contact.website),
    linkedin: safeUrl(p.contact.linkedin),
    github: safeUrl(p.contact.github),
    others: (p.contact.others ?? [])
      .map((o) => ({ label: s(o?.label) ?? 'Link', url: safeUrl(o?.url) }))
      .filter((o) => o.url),
  };

  // Recover profile links that were only present as PDF hyperlink annotations.
  for (const link of links) {
    const url = safeUrl(link);
    if (!url) continue;
    if (!contact.linkedin && /linkedin\.com\/in\//i.test(url)) contact.linkedin = url;
    else if (!contact.github && /^https?:\/\/(www\.)?github\.com\/[^/]+$/i.test(url)) contact.github = url;
    if (!contact.email && /^mailto:/i.test(link)) contact.email = safeEmail(link);
  }
  // Don't repeat LinkedIn/GitHub/website inside "others".
  const primary = new Set([contact.website, contact.linkedin, contact.github].filter(Boolean));
  contact.others = contact.others.filter(
    (o, i, all) => !primary.has(o.url) && all.findIndex((x) => x.url === o.url) === i,
  );

  const profile = {
    name: s(p.name),
    headline: s(p.headline),
    summary: s(p.summary),
    contact,
    education: (p.education ?? [])
      .map((e) => ({
        institution: s(e?.institution),
        degree: s(e?.degree),
        field: s(e?.field),
        startDate: s(e?.startDate),
        endDate: s(e?.endDate),
        score: s(e?.score),
        location: s(e?.location),
        highlights: list(e?.highlights),
      }))
      .filter((e) => e.institution || e.degree),
    experience: (p.experience ?? [])
      .map((e) => ({
        role: s(e?.role),
        company: s(e?.company),
        employmentType: s(e?.employmentType),
        location: s(e?.location),
        startDate: s(e?.startDate),
        endDate: s(e?.endDate),
        highlights: list(e?.highlights),
      }))
      .filter((e) => e.role || e.company),
    skills: (() => {
      const seen = new Set();
      return (p.skills ?? [])
        .map((g) => ({
          category: s(g?.category) ?? 'Skills',
          items: uniqCaseInsensitive(list(g?.items)).filter((item) => {
            const k = item.toLowerCase();
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          }),
        }))
        .filter((g) => g.items.length);
    })(),
    projects: (p.projects ?? [])
      .map((pr) => ({
        name: s(pr?.name),
        description: s(pr?.description),
        technologies: uniqCaseInsensitive(list(pr?.technologies)),
        link: safeUrl(pr?.link),
        date: s(pr?.date),
        highlights: list(pr?.highlights),
      }))
      .filter((pr) => pr.name),
    certifications: (p.certifications ?? [])
      .map((c) => ({ name: s(c?.name), issuer: s(c?.issuer), date: s(c?.date), link: safeUrl(c?.link) }))
      .filter((c) => c.name),
    achievements: uniqCaseInsensitive(list(p.achievements)),
  };

  // Final guard: the result must match the schema the template expects.
  return ProfileSchema.parse({
    ...profile,
    education: profile.education.map((e) => ({ ...e, institution: e.institution ?? e.degree })),
    experience: profile.experience.map((e) => ({ ...e, role: e.role ?? e.company })),
  });
};

/** True when the profile has nothing worth rendering. */
export const isProfileEmpty = (profile) =>
  !profile.name &&
  !profile.summary &&
  !profile.education.length &&
  !profile.experience.length &&
  !profile.skills.length &&
  !profile.projects.length;
