import { esc, html, joinParts } from '../../utils/html.js';
import { portfolioCss } from './styles.js';

/**
 * Renders a structured profile into a single, self-contained static HTML
 * page (inline CSS + a few lines of vanilla JS, no build step required).
 *
 * Every section is optional: a section is rendered only when the profile
 * actually contains data for it, and the nav bar only links to sections
 * that exist. All user data is HTML-escaped.
 */

export const ACCENTS = {
  indigo: ['#6366f1', '#06b6d4'],
  blue: ['#2563eb', '#7c3aed'],
  emerald: ['#10b981', '#0ea5e9'],
  rose: ['#f43f5e', '#f59e0b'],
  amber: ['#f59e0b', '#ef4444'],
  violet: ['#8b5cf6', '#ec4899'],
};
export const DEFAULT_ACCENT = 'indigo';

// --- Inline SVG icons (Feather-style, MIT) ---------------------------------
const svg = (path) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const icons = {
  mail: svg('<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="m22 6-10 7L2 6"/>'),
  phone: svg('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>'),
  pin: svg('<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'),
  globe: svg('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'),
  linkedin: svg('<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/>'),
  github: svg('<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>'),
  link: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
  external: svg('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>'),
  folder: svg('<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>'),
  cap: svg('<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>'),
  award: svg('<circle cx="12" cy="8" r="7"/><path d="M8.21 13.89 7 23l5-3 5 3-1.21-9.12"/>'),
  star: svg('<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>'),
  briefcase: svg('<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>'),
  send: svg('<path d="m22 2-11 11M22 2l-7 20-4-9-9-4 20-7z"/>'),
  sun: svg('<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>'),
  moon: svg('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'),
  menu: svg('<path d="M3 12h18M3 6h18M3 18h18"/>'),
};

// --- Helpers ----------------------------------------------------------------
const initials = (name) =>
  (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '★';

const dateRange = (start, end) => (start && end ? `${start} – ${end}` : start || end || '');

const prettyUrl = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

const extLink = (url, inner, attrs = '') =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"${attrs}>${inner}</a>`;

const bullets = (items) =>
  items?.length ? html`<ul class="bullets">${items.map((b) => `<li>${esc(b)}</li>`)}</ul>` : '';

/** First sentence of the summary, used as the hero tagline. */
const firstSentence = (text) => {
  if (!text) return null;
  const m = text.match(/^(.{20,220}?[.!?])(\s|$)/);
  return m ? m[1] : text.length <= 220 ? text : null;
};

// --- Sections ---------------------------------------------------------------
const renderAbout = (p) => {
  const c = p.contact;
  const current = p.experience[0];
  const latestEdu = p.education[0];
  const facts = [
    c.location && { icon: icons.pin, label: 'Location', value: esc(c.location) },
    current && {
      icon: icons.briefcase,
      label: current.endDate && !/present|current|now|ongoing/i.test(current.endDate) ? 'Most recent' : 'Currently',
      value: esc(joinParts([current.role, current.company], ' @ ')),
    },
    latestEdu && {
      icon: icons.cap,
      label: 'Education',
      value: esc(joinParts([latestEdu.degree, latestEdu.institution], ', ')),
    },
    c.email && { icon: icons.mail, label: 'Email', value: `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` },
  ].filter(Boolean);

  return { text: p.summary, facts };
};

const sectionHead = (num, title) =>
  html`<div class="section-head reveal"><span class="num">${String(num).padStart(2, '0')}.</span><h2>${esc(title)}</h2><span class="line"></span></div>`;

const SECTIONS = [
  {
    id: 'about',
    title: 'About Me',
    has: (p) => Boolean(p.summary),
    render: (p) => {
      const { text, facts } = renderAbout(p);
      return html`<div class="about-grid">
        <p class="about-text reveal">${esc(text)}</p>
        ${facts.length
          ? html`<div class="card facts reveal">${facts.map(
              (f) => html`<div class="fact"><span class="ico">${f.icon}</span><span><span class="label">${f.label}</span><span class="value">${f.value}</span></span></div>`,
            )}</div>`
          : ''}
      </div>`;
    },
  },
  {
    id: 'experience',
    title: 'Experience',
    has: (p) => p.experience.length > 0,
    render: (p) =>
      html`<div class="timeline">${p.experience.map(
        (e) => html`<article class="card t-item reveal">
          <div class="t-top">
            <div>
              <h3>${esc(e.role)}${e.employmentType ? html`<span class="badge">${esc(e.employmentType)}</span>` : ''}</h3>
              ${e.company || e.location ? html`<div class="t-company">${esc(joinParts([e.company, e.location]))}</div>` : ''}
            </div>
            ${dateRange(e.startDate, e.endDate) ? html`<span class="t-date">${esc(dateRange(e.startDate, e.endDate))}</span>` : ''}
          </div>
          ${bullets(e.highlights)}
        </article>`,
      )}</div>`,
  },
  {
    id: 'projects',
    title: 'Featured Projects',
    nav: 'Projects',
    has: (p) => p.projects.length > 0,
    render: (p) =>
      html`<div class="projects">${p.projects.map(
        (pr) => html`<article class="card project reveal">
          <div class="p-top">
            <span class="p-icon">${icons.folder}</span>
            ${pr.link ? extLink(pr.link, `${/github\.com/i.test(pr.link) ? icons.github : icons.external}<span class="sr-only">Open ${esc(pr.name)}</span>`, ' class="p-link"') : ''}
          </div>
          <h3>${esc(pr.name)}</h3>
          ${pr.date ? html`<div class="p-date">${esc(pr.date)}</div>` : ''}
          ${pr.description ? html`<p>${esc(pr.description)}</p>` : ''}
          ${bullets(pr.highlights)}
          ${pr.technologies.length ? html`<div class="tags">${pr.technologies.map((t) => `<span class="tag">${esc(t)}</span>`)}</div>` : ''}
        </article>`,
      )}</div>`,
  },
  {
    id: 'skills',
    title: 'Skills',
    has: (p) => p.skills.length > 0,
    render: (p) =>
      html`<div class="skills">${p.skills.map(
        (g) => html`<div class="card skill-group reveal"><h3>${esc(g.category)}</h3><div class="chips">${g.items.map((i) => `<span class="chip">${esc(i)}</span>`)}</div></div>`,
      )}</div>`,
  },
  {
    id: 'education',
    title: 'Education',
    has: (p) => p.education.length > 0,
    render: (p) =>
      html`<div class="edu">${p.education.map(
        (e) => html`<article class="card edu-item reveal">
          <span class="edu-icon">${icons.cap}</span>
          <div>
            <h3>${esc(e.institution)}</h3>
            ${e.degree || e.field ? html`<div class="edu-degree">${esc(joinParts([e.degree, e.field], ' in '))}</div>` : ''}
            ${e.location ? html`<div class="muted">${esc(e.location)}</div>` : ''}
            ${e.score ? html`<span class="edu-score">${esc(e.score)}</span>` : ''}
            ${bullets(e.highlights)}
          </div>
          ${dateRange(e.startDate, e.endDate) ? html`<span class="t-date">${esc(dateRange(e.startDate, e.endDate))}</span>` : ''}
        </article>`,
      )}</div>`,
  },
  {
    id: 'achievements',
    title: 'Certifications & Achievements',
    nav: 'Achievements',
    has: (p) => p.certifications.length > 0 || p.achievements.length > 0,
    render: (p) =>
      html`<div class="two-col">
        ${p.certifications.length
          ? html`<div class="card list-card reveal"><h3>${icons.award} Certifications</h3>${p.certifications.map(
              (c) => html`<div class="cert">
                <div><div class="cert-name">${c.link ? extLink(c.link, esc(c.name)) : esc(c.name)}</div>${c.issuer ? html`<div class="cert-meta">${esc(c.issuer)}</div>` : ''}</div>
                ${c.date ? html`<div class="cert-meta">${esc(c.date)}</div>` : ''}
              </div>`,
            )}</div>`
          : ''}
        ${p.achievements.length
          ? html`<div class="card list-card reveal"><h3>${icons.star} Achievements</h3><ul class="ach">${p.achievements.map(
              (a) => `<li>${icons.star}<span>${esc(a)}</span></li>`,
            )}</ul></div>`
          : ''}
      </div>`,
  },
];

const socialLinks = (c) =>
  [
    c.linkedin && { url: c.linkedin, icon: icons.linkedin, label: 'LinkedIn' },
    c.github && { url: c.github, icon: icons.github, label: 'GitHub' },
    c.website && { url: c.website, icon: icons.globe, label: prettyUrl(c.website) },
    ...c.others.map((o) => ({ url: o.url, icon: icons.link, label: o.label })),
  ].filter(Boolean);

const renderContact = (p) => {
  const c = p.contact;
  const socials = socialLinks(c);
  if (!c.email && !c.phone && !socials.length) return '';
  const firstName = p.name?.split(/\s+/)[0];
  return html`<section id="contact" class="block contact">
    <div class="container reveal">
      <h2>Let's work together.</h2>
      <p>${firstName ? `I'm ${esc(firstName)} — ` : ''}open to new opportunities and collaborations. Feel free to reach out.</p>
      <div class="cta">
        ${c.email ? html`<a class="btn btn-primary" href="mailto:${esc(c.email)}">${icons.send} Say hello</a>` : ''}
        ${c.phone ? html`<a class="btn btn-ghost" href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}">${icons.phone} ${esc(c.phone)}</a>` : ''}
      </div>
      ${socials.length ? html`<div class="socials">${socials.map((s) => extLink(s.url, `${s.icon}<span>${esc(s.label)}</span>`, ' class="social"'))}</div>` : ''}
    </div>
  </section>`;
};

// --- Page -------------------------------------------------------------------
/**
 * @param {import('../parser/schema.js').ProfileSchema} profile normalised profile
 * @param {{ accent?: keyof typeof ACCENTS }} [options]
 * @returns {string} complete HTML document
 */
export const renderPortfolio = (profile, { accent = DEFAULT_ACCENT } = {}) => {
  const p = profile;
  const [a1, a2] = ACCENTS[accent] ?? ACCENTS[DEFAULT_ACCENT];
  const name = p.name ?? 'My Portfolio';
  const c = p.contact;

  const present = SECTIONS.filter((s) => s.has(p));
  const hasContact = Boolean(c.email || c.phone || socialLinks(c).length);
  const navItems = [...present.map((s) => ({ id: s.id, label: s.nav ?? s.title })), ...(hasContact ? [{ id: 'contact', label: 'Contact' }] : [])];

  const brand = p.name ? p.name.split(/\s+/)[0].toUpperCase() : 'PORTFOLIO';
  const tagline = firstSentence(p.summary);
  const description = p.headline ? `${name} — ${p.headline}` : `${name} — Portfolio`;
  const metaBits = [
    c.location && `<span>${icons.pin}${esc(c.location)}</span>`,
    c.email && `<span>${icons.mail}${esc(c.email)}</span>`,
  ].filter(Boolean);
  const heroSocials = [c.github && { url: c.github, icon: icons.github, label: 'GitHub' }, c.linkedin && { url: c.linkedin, icon: icons.linkedin, label: 'LinkedIn' }].filter(Boolean);

  return html`<!doctype html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}${p.headline ? ` | ${esc(p.headline)}` : ''}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(description)}">
<meta name="theme-color" content="#0b1020">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='${a1}'/><text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' font-family='Arial' font-weight='700' font-size='28' fill='white'>${initials(p.name)}</text></svg>`)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<style>:root{--accent:${a1};--accent-2:${a2}}${portfolioCss}</style>
</head>
<body>
<header class="nav" id="nav">
  <div class="container">
    <a class="brand" href="#top">${esc(brand)}<span>.</span></a>
    <nav aria-label="Primary">
      <ul class="nav-links" id="nav-links">${navItems.map((n) => `<li><a href="#${n.id}">${esc(n.label)}</a></li>`)}</ul>
    </nav>
    <div class="nav-actions">
      <button class="icon-btn theme-btn" id="theme-btn" type="button" aria-label="Toggle dark mode"><span class="sun">${icons.sun}</span><span class="moon">${icons.moon}</span></button>
      ${navItems.length ? html`<button class="icon-btn menu-btn" id="menu-btn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nav-links">${icons.menu}</button>` : ''}
    </div>
  </div>
</header>

<main id="top">
  <section class="hero">
    <div class="container hero-grid">
      <div>
        <div class="eyebrow"><span class="dot"></span>Hello, I'm</div>
        <h1>${esc(name)}<span class="accent-dot">.</span></h1>
        ${p.headline ? html`<p class="headline">${esc(p.headline)}</p>` : ''}
        ${tagline ? html`<p class="tagline">${esc(tagline)}</p>` : ''}
        ${metaBits.length ? html`<div class="hero-meta">${metaBits}</div>` : ''}
        <div class="cta">
          ${present.some((s) => s.id === 'projects') ? html`<a class="btn btn-primary" href="#projects">${icons.folder} View my work</a>` : hasContact ? html`<a class="btn btn-primary" href="#contact">${icons.send} Get in touch</a>` : ''}
          ${heroSocials.map((s) => extLink(s.url, `${s.icon} ${s.label}`, ' class="btn btn-ghost"'))}
        </div>
      </div>
      <div class="avatar" aria-hidden="true">${esc(initials(p.name))}</div>
    </div>
  </section>

  ${present.map(
    (s, i) => html`<section id="${s.id}" class="block"><div class="container">${sectionHead(i + 1, s.title)}${s.render(p)}</div></section>`,
  )}
  ${renderContact(p)}
</main>

<footer>
  <div class="container">© ${new Date().getFullYear()} ${esc(name)} · Generated from resume with Resume2Portfolio</div>
</footer>

<script>
(function(){
  var root=document.documentElement; root.classList.remove('no-js');
  // Theme: remember the visitor's choice if storage is available.
  try{var t=localStorage.getItem('portfolio-theme'); if(t) root.setAttribute('data-theme',t);}catch(e){}
  document.getElementById('theme-btn').addEventListener('click',function(){
    var dark=root.getAttribute('data-theme')==='dark'||(!root.getAttribute('data-theme')&&matchMedia('(prefers-color-scheme: dark)').matches);
    var next=dark?'light':'dark'; root.setAttribute('data-theme',next);
    try{localStorage.setItem('portfolio-theme',next);}catch(e){}
  });
  // Nav background on scroll
  var nav=document.getElementById('nav');
  var onScroll=function(){nav.classList.toggle('scrolled',window.scrollY>20);};
  onScroll(); window.addEventListener('scroll',onScroll,{passive:true});
  // Mobile menu
  var menuBtn=document.getElementById('menu-btn'), links=document.getElementById('nav-links');
  if(menuBtn){menuBtn.addEventListener('click',function(){var o=links.classList.toggle('open');menuBtn.setAttribute('aria-expanded',String(o));});
    links.addEventListener('click',function(e){if(e.target.tagName==='A'){links.classList.remove('open');menuBtn.setAttribute('aria-expanded','false');}});}
  // Reveal on scroll + active nav link
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12});
    document.querySelectorAll('.reveal').forEach(function(el){io.observe(el);});
    var navLinks=document.querySelectorAll('.nav-links a');
    var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){navLinks.forEach(function(a){a.classList.toggle('active',a.getAttribute('href')==='#'+e.target.id);});}});},{rootMargin:'-45% 0px -50% 0px'});
    document.querySelectorAll('main section[id]').forEach(function(s){so.observe(s);});
  } else { document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('in');}); }
})();
</script>
</body>
</html>`;
};
