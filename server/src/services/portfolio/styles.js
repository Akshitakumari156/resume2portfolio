/**
 * Inline stylesheet for the generated portfolio. Kept inline so the
 * downloaded index.html is a single, self-contained static file.
 *
 * `--accent` / `--accent-2` are injected per portfolio (accent picker).
 */
export const portfolioCss = String.raw`
*,*::before,*::after{box-sizing:border-box}
:root{
  --bg:#f7f8fc; --bg-soft:#eef1f8; --surface:#ffffff; --text:#0f172a; --muted:#5b6478; --border:#e3e7f0;
  --chip:#eef2ff; --chip-text:#3730a3; --shadow:0 1px 2px rgba(15,23,42,.04),0 8px 24px -12px rgba(15,23,42,.12);
  --hero-bg:#0b1020; --hero-text:#f8fafc; --hero-muted:#a5b0c8;
  --radius:16px; --maxw:1120px;
  color-scheme:light;
}
:root[data-theme="dark"]{
  --bg:#0a0d17; --bg-soft:#0f1424; --surface:#121829; --text:#e8ecf5; --muted:#97a1b8; --border:#1f2740;
  --chip:#1a2140; --chip-text:#c7d2fe; --shadow:0 1px 2px rgba(0,0,0,.3),0 12px 32px -16px rgba(0,0,0,.6);
  --hero-bg:#060912; color-scheme:dark;
}
@media (prefers-color-scheme:dark){
  :root:not([data-theme="light"]){
    --bg:#0a0d17; --bg-soft:#0f1424; --surface:#121829; --text:#e8ecf5; --muted:#97a1b8; --border:#1f2740;
    --chip:#1a2140; --chip-text:#c7d2fe; --shadow:0 1px 2px rgba(0,0,0,.3),0 12px 32px -16px rgba(0,0,0,.6);
    --hero-bg:#060912; color-scheme:dark;
  }
}
html{scroll-behavior:smooth;scroll-padding-top:80px}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.65 'Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:hidden}
h1,h2,h3{font-family:'Space Grotesk','Inter',system-ui,sans-serif;line-height:1.15;margin:0;letter-spacing:-.02em}
a{color:inherit}
img{max-width:100%}
.container{width:100%;max-width:var(--maxw);margin:0 auto;padding:0 20px}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:6px}

/* ---------- Nav ---------- */
.nav{position:fixed;inset:0 0 auto 0;z-index:50;transition:background .25s,border-color .25s,backdrop-filter .25s;border-bottom:1px solid transparent}
.nav.scrolled{background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:saturate(1.4) blur(14px);-webkit-backdrop-filter:saturate(1.4) blur(14px);border-color:var(--border)}
.nav .container{display:flex;align-items:center;justify-content:space-between;height:64px;gap:16px}
.brand{font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:1.05rem;text-decoration:none;color:var(--hero-text);letter-spacing:.02em;white-space:nowrap}
.brand span{color:var(--accent)}
.nav.scrolled .brand{color:var(--text)}
.nav-links{display:flex;align-items:center;gap:4px;list-style:none;margin:0;padding:0}
.nav-links a{display:block;padding:8px 12px;border-radius:999px;font-size:.9rem;font-weight:500;text-decoration:none;color:var(--hero-muted);transition:color .2s,background .2s}
.nav.scrolled .nav-links a{color:var(--muted)}
.nav-links a:hover,.nav-links a.active{color:var(--hero-text);background:rgba(255,255,255,.08)}
.nav.scrolled .nav-links a:hover,.nav.scrolled .nav-links a.active{color:var(--text);background:var(--bg-soft)}
.nav-actions{display:flex;align-items:center;gap:6px}
.icon-btn{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:transparent;color:var(--hero-text);cursor:pointer;transition:background .2s,border-color .2s}
.nav.scrolled .icon-btn{color:var(--text);border-color:var(--border)}
.icon-btn:hover{background:rgba(127,127,127,.12)}
.icon-btn svg{width:18px;height:18px}
.menu-btn{display:none}
.theme-btn .moon{display:none}
:root[data-theme="dark"] .theme-btn .sun{display:none}
:root[data-theme="dark"] .theme-btn .moon{display:block}

/* ---------- Hero ---------- */
.hero{position:relative;background:var(--hero-bg);color:var(--hero-text);padding:132px 0 96px;overflow:hidden;isolation:isolate}
.hero::before{content:"";position:absolute;inset:-20%;z-index:-1;background:
  radial-gradient(40% 50% at 85% 15%,color-mix(in srgb,var(--accent) 55%,transparent),transparent 70%),
  radial-gradient(35% 45% at 10% 90%,color-mix(in srgb,var(--accent-2) 45%,transparent),transparent 70%);
  filter:blur(20px);opacity:.75;animation:drift 18s ease-in-out infinite alternate}
.hero::after{content:"";position:absolute;inset:0;z-index:-1;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:56px 56px;mask-image:radial-gradient(70% 70% at 50% 40%,#000,transparent)}
@keyframes drift{to{transform:translate3d(-4%,3%,0) scale(1.06)}}
.hero-grid{display:grid;grid-template-columns:1fr auto;align-items:center;gap:48px}
.eyebrow{display:inline-flex;align-items:center;gap:10px;font-size:.9rem;color:var(--hero-muted);margin-bottom:18px}
.eyebrow .dot{width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 4px rgba(34,197,94,.18)}
.hero h1{font-size:clamp(2.6rem,7vw,5rem);font-weight:700}
.hero h1 .accent-dot{color:var(--accent)}
.hero .headline{margin:18px 0 0;font-size:clamp(1.1rem,2.4vw,1.45rem);font-weight:500;background:linear-gradient(90deg,#fff,color-mix(in srgb,var(--accent) 60%,#fff));-webkit-background-clip:text;background-clip:text;color:transparent}
.hero .tagline{margin:16px 0 0;max-width:620px;color:var(--hero-muted);font-size:1.05rem}
.hero-meta{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:22px;color:var(--hero-muted);font-size:.92rem}
.hero-meta span{display:inline-flex;align-items:center;gap:6px}
.hero-meta svg{width:16px;height:16px;opacity:.8}
.cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.btn{display:inline-flex;align-items:center;gap:8px;padding:12px 20px;border-radius:999px;font-weight:600;font-size:.95rem;text-decoration:none;transition:transform .2s,box-shadow .2s,background .2s;border:1px solid transparent}
.btn svg{width:18px;height:18px}
.btn-primary{background:var(--accent);color:#fff;box-shadow:0 10px 30px -10px var(--accent)}
.btn-primary:hover{transform:translateY(-2px)}
.btn-ghost{border-color:rgba(255,255,255,.2);color:var(--hero-text)}
.btn-ghost:hover{background:rgba(255,255,255,.08)}
.avatar{width:220px;height:220px;border-radius:50%;display:grid;place-items:center;font-family:'Space Grotesk',sans-serif;font-size:4.5rem;font-weight:700;color:#fff;background:linear-gradient(135deg,var(--accent),var(--accent-2));box-shadow:0 30px 80px -30px var(--accent),inset 0 0 0 8px rgba(255,255,255,.12);position:relative}
.avatar::after{content:"";position:absolute;inset:-14px;border-radius:50%;border:1px dashed rgba(255,255,255,.22);animation:spin 40s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}

/* ---------- Sections ---------- */
section.block{padding:88px 0}
section.block:nth-of-type(even){background:var(--bg-soft)}
.section-head{display:flex;align-items:baseline;gap:14px;margin-bottom:36px}
.section-head .num{font-family:'Space Grotesk',sans-serif;color:var(--accent);font-weight:600;font-size:.95rem}
.section-head h2{font-size:clamp(1.7rem,3.5vw,2.3rem)}
.section-head .line{flex:1;height:1px;background:var(--border);margin-left:8px;align-self:center}
.card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow)}
.muted{color:var(--muted)}

/* About */
.about-grid{display:grid;grid-template-columns:1.6fr 1fr;gap:28px;align-items:start}
.about-text{font-size:1.08rem;margin:0}
.facts{padding:22px;display:grid;gap:14px}
.fact{display:flex;gap:12px;align-items:flex-start;font-size:.95rem;min-width:0}
.fact .ico{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent)}
.fact .ico svg{width:18px;height:18px}
.fact .label{display:block;font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.fact .value{display:block;overflow-wrap:anywhere;font-weight:500}
.fact a{text-decoration:none}
.fact a:hover{color:var(--accent)}

/* Timeline (experience) */
.timeline{position:relative;display:grid;gap:22px;padding-left:28px}
.timeline::before{content:"";position:absolute;left:7px;top:8px;bottom:8px;width:2px;background:linear-gradient(var(--accent),color-mix(in srgb,var(--accent-2) 40%,transparent))}
.t-item{position:relative;padding:24px}
.t-item::before{content:"";position:absolute;left:-28px;top:30px;width:16px;height:16px;border-radius:50%;background:var(--surface);border:3px solid var(--accent)}
.t-top{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 16px}
.t-item h3{font-size:1.2rem}
.t-company{margin-top:4px;color:var(--accent);font-weight:600}
.t-date{font-size:.88rem;color:var(--muted);white-space:nowrap;font-weight:500}
.badge{display:inline-block;margin-left:8px;padding:2px 10px;border-radius:999px;font-size:.72rem;font-weight:600;letter-spacing:.03em;vertical-align:middle;background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent)}
.bullets{margin:14px 0 0;padding-left:18px;color:var(--muted)}
.bullets li{margin:6px 0}
.bullets li::marker{color:var(--accent)}

/* Projects */
.projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:22px}
.project{padding:26px;display:flex;flex-direction:column;transition:transform .25s,border-color .25s,box-shadow .25s;position:relative;overflow:hidden}
.project::before{content:"";position:absolute;inset:0 0 auto 0;height:3px;background:linear-gradient(90deg,var(--accent),var(--accent-2));opacity:0;transition:opacity .25s}
.project:hover{transform:translateY(-4px);border-color:color-mix(in srgb,var(--accent) 45%,var(--border))}
.project:hover::before{opacity:1}
.p-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.p-icon{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent)}
.p-icon svg{width:22px;height:22px}
.p-link{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:10px;color:var(--muted);transition:color .2s,background .2s}
.p-link:hover{color:var(--accent);background:var(--bg-soft)}
.p-link svg{width:18px;height:18px}
.project h3{margin-top:18px;font-size:1.2rem}
.p-date{font-size:.85rem;color:var(--muted);margin-top:4px}
.project p{margin:10px 0 0;color:var(--muted)}
.project .bullets{font-size:.95rem}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:18px}
.tag{font-size:.78rem;font-weight:600;padding:4px 10px;border-radius:8px;background:var(--chip);color:var(--chip-text)}

/* Skills */
.skills{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px}
.skill-group{padding:24px}
.skill-group h3{font-size:1rem;font-family:'Inter',sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:14px}
.chips{display:flex;flex-wrap:wrap;gap:10px}
.chip{padding:8px 14px;border-radius:999px;font-size:.9rem;font-weight:500;background:var(--surface);border:1px solid var(--border);transition:border-color .2s,color .2s,transform .2s}
.chip:hover{border-color:var(--accent);color:var(--accent);transform:translateY(-1px)}

/* Education */
.edu{display:grid;gap:18px}
.edu-item{padding:24px;display:grid;grid-template-columns:auto 1fr auto;gap:18px;align-items:start}
.edu-icon{display:grid;place-items:center;width:48px;height:48px;border-radius:12px;background:linear-gradient(135deg,var(--accent),var(--accent-2));color:#fff}
.edu-icon svg{width:24px;height:24px}
.edu-item h3{font-size:1.15rem}
.edu-degree{margin-top:4px;font-weight:500}
.edu-score{display:inline-block;margin-top:10px;padding:4px 12px;border-radius:999px;font-size:.85rem;font-weight:600;background:color-mix(in srgb,var(--accent) 12%,transparent);color:var(--accent)}

/* Certs & achievements */
.two-col{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px;align-items:start}
.list-card{padding:26px}
.list-card h3{font-size:1.15rem;display:flex;align-items:center;gap:10px;margin-bottom:16px}
.list-card h3 svg{width:22px;height:22px;color:var(--accent)}
.cert{display:flex;justify-content:space-between;gap:12px;padding:14px 0;border-top:1px solid var(--border)}
.cert:first-of-type{border-top:0;padding-top:0}
.cert-name{font-weight:600}
.cert-name a{text-decoration:none}
.cert-name a:hover{color:var(--accent)}
.cert-meta{font-size:.88rem;color:var(--muted)}
.ach{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.ach li{display:flex;gap:12px;color:var(--muted)}
.ach li svg{flex:none;width:20px;height:20px;margin-top:3px;color:var(--accent)}

/* Contact */
.contact{text-align:center;background:var(--hero-bg)!important;color:var(--hero-text);position:relative;overflow:hidden;isolation:isolate}
.contact::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(50% 80% at 50% 120%,color-mix(in srgb,var(--accent) 50%,transparent),transparent 70%)}
.contact h2{font-size:clamp(2rem,5vw,3.2rem)}
.contact p{color:var(--hero-muted);max-width:560px;margin:16px auto 0}
.contact .cta{justify-content:center}
.socials{display:flex;justify-content:center;flex-wrap:wrap;gap:12px;margin-top:28px}
.social{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:12px;border:1px solid rgba(255,255,255,.14);color:var(--hero-muted);text-decoration:none;font-size:.92rem;transition:color .2s,border-color .2s,background .2s}
.social:hover{color:#fff;border-color:var(--accent);background:rgba(255,255,255,.05)}
.social svg{width:18px;height:18px}
footer{background:var(--hero-bg);color:var(--hero-muted);text-align:center;padding:22px 0 30px;font-size:.85rem;border-top:1px solid rgba(255,255,255,.06)}

/* Reveal on scroll */
.reveal{opacity:0;transform:translateY(18px);transition:opacity .6s ease,transform .6s ease}
.reveal.in{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.reveal{opacity:1;transform:none}html{scroll-behavior:auto}}
.no-js .reveal{opacity:1;transform:none}

/* ---------- Responsive ---------- */
@media (max-width:900px){
  .hero-grid{grid-template-columns:1fr}
  .avatar{width:120px;height:120px;font-size:2.6rem;order:-1}
  .avatar::after{inset:-10px}
  .about-grid{grid-template-columns:1fr}
}
@media (max-width:760px){
  .menu-btn{display:inline-grid}
  .nav-links{position:absolute;top:64px;left:12px;right:12px;flex-direction:column;align-items:stretch;padding:10px;border-radius:16px;background:var(--surface);border:1px solid var(--border);box-shadow:var(--shadow);display:none}
  .nav-links.open{display:flex}
  .nav-links a,.nav.scrolled .nav-links a{color:var(--text);padding:12px 14px}
  .nav-links a:hover,.nav-links a.active{background:var(--bg-soft)!important;color:var(--text)!important}
  .hero{padding:108px 0 72px}
  section.block{padding:64px 0}
  .projects{grid-template-columns:1fr}
  .edu-item{grid-template-columns:auto 1fr}
  .edu-item .t-date{grid-column:2}
  .t-item,.project,.skill-group,.list-card,.edu-item{padding:20px}
  .timeline{padding-left:22px}
  .t-item::before{left:-22px}
  .timeline::before{left:4px}
  .cert{flex-direction:column;gap:2px}
}
@media print{
  .nav,.contact .cta{display:none}
  .hero{padding:40px 0;background:#fff;color:#000}
  .reveal{opacity:1;transform:none}
}
`;
