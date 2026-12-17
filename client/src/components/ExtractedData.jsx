import { useState } from 'react';
import Icon from './Icon.jsx';

/** Shows what the parser understood, so users can trust (and verify) the result. */
export default function ExtractedData({ profile }) {
  const [copied, setCopied] = useState(false);
  const c = profile.contact;

  const stats = [
    { label: 'Experience', value: profile.experience.length },
    { label: 'Projects', value: profile.projects.length },
    { label: 'Education', value: profile.education.length },
    { label: 'Skills', value: profile.skills.reduce((n, g) => n + g.items.length, 0) },
    { label: 'Certifications', value: profile.certifications.length },
    { label: 'Achievements', value: profile.achievements.length },
  ];

  const contactRows = [
    ['Email', c.email],
    ['Phone', c.phone],
    ['Location', c.location],
    ['Website', c.website],
    ['LinkedIn', c.linkedin],
    ['GitHub', c.github],
    ...c.others.map((o) => [o.label, o.url]),
  ].filter(([, v]) => v);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(profile, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be unavailable (e.g. non-secure context) */
    }
  };

  return (
    <div className="data-view">
      <div className="data-hero">
        <div>
          <h3>{profile.name ?? 'Name not found'}</h3>
          <p className="muted">{profile.headline ?? 'No headline on resume'}</p>
        </div>
      </div>

      <div className="stat-grid">
        {stats.map((s) => (
          <div key={s.label} className={`stat ${s.value ? '' : 'empty'}`}>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
      <p className="hint">
        Sections with <strong>0</strong> items weren't found on the resume, so they're left out of the portfolio. Nothing is made up.
      </p>

      <div className="data-grid">
        {contactRows.length > 0 && (
          <div className="data-card">
            <h4>Contact</h4>
            <dl>
              {contactRows.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        {profile.skills.length > 0 && (
          <div className="data-card">
            <h4>Skills</h4>
            {profile.skills.map((g) => (
              <div key={g.category} className="data-skill">
                <span className="muted small">{g.category}</span>
                <div className="mini-chips">
                  {g.items.map((i) => (
                    <span key={i}>{i}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        {profile.experience.length > 0 && (
          <div className="data-card">
            <h4>Experience</h4>
            <ul className="data-list">
              {profile.experience.map((e, i) => (
                <li key={i}>
                  <strong>{e.role}</strong>
                  {e.company && <> · {e.company}</>}
                  <span className="muted small"> {[e.startDate, e.endDate].filter(Boolean).join(' – ')}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {profile.projects.length > 0 && (
          <div className="data-card">
            <h4>Projects</h4>
            <ul className="data-list">
              {profile.projects.map((p, i) => (
                <li key={i}>
                  <strong>{p.name}</strong>
                  {p.technologies.length > 0 && <span className="muted small"> · {p.technologies.join(', ')}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {profile.education.length > 0 && (
          <div className="data-card">
            <h4>Education</h4>
            <ul className="data-list">
              {profile.education.map((e, i) => (
                <li key={i}>
                  <strong>{e.institution}</strong>
                  {e.degree && <> · {[e.degree, e.field].filter(Boolean).join(' in ')}</>}
                  {e.score && <span className="muted small"> · {e.score}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <details className="json-box">
        <summary>
          <Icon name="code" size={16} /> Raw structured JSON
          <button type="button" className="btn btn-light small" onClick={(e) => (e.preventDefault(), copy())}>
            <Icon name={copied ? 'check' : 'copy'} size={14} /> {copied ? 'Copied' : 'Copy'}
          </button>
        </summary>
        <pre>{JSON.stringify(profile, null, 2)}</pre>
      </details>
    </div>
  );
}
