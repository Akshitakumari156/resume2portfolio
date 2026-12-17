import { useEffect, useRef, useState } from 'react';
import Icon from './components/Icon.jsx';
import UploadZone from './components/UploadZone.jsx';
import ProcessingView from './components/ProcessingView.jsx';
import ResultView from './components/ResultView.jsx';
import { getHealth, parseResume, renderPortfolio, validateFile } from './api.js';

const FALLBACK_ACCENTS = {
  indigo: '#6366f1',
  blue: '#2563eb',
  emerald: '#10b981',
  rose: '#f43f5e',
  amber: '#f59e0b',
  violet: '#8b5cf6',
};

const FEATURES = [
  { icon: 'zap', title: 'Zero manual entry', text: 'Upload once. Education, experience, skills and projects are extracted automatically.' },
  { icon: 'smartphone', title: 'Responsive by default', text: 'Looks polished on phones, tablets and desktops, with light & dark mode.' },
  { icon: 'shield', title: 'Honest & private', text: "Empty sections are hidden, nothing is invented, and your file is never stored." },
  { icon: 'download', title: 'Yours to keep', text: 'Download a single static HTML file and host it anywhere — GitHub Pages, Netlify, Vercel.' },
];

/**
 * App flow:  idle ──upload──▶ processing ──success──▶ done
 *                 ◀──error/cancel──┘                    │
 *                 ◀────────────── reset ────────────────┘
 */
export default function App() {
  const [stage, setStage] = useState('idle');
  const [file, setFile] = useState(null);
  const [step, setStep] = useState(0);
  const [uploadPct, setUploadPct] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [health, setHealth] = useState(null);
  const [accent, setAccent] = useState('indigo');
  const [recoloring, setRecoloring] = useState(false);
  const abortRef = useRef(null);
  const timersRef = useRef([]);

  useEffect(() => {
    getHealth().then(setHealth);
    return () => timersRef.current.forEach(clearTimeout);
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const start = async (f) => {
    const invalid = validateFile(f);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    setFile(f);
    setStage('processing');
    setStep(0);
    setUploadPct(0);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const data = await parseResume(f, {
        accent,
        signal: controller.signal,
        onUploadProgress: setUploadPct,
        onUploaded: () => {
          // The server works through these phases in one request; advance the
          // indicator so the user sees what's happening.
          setStep(1);
          timersRef.current.push(setTimeout(() => setStep((s) => Math.max(s, 2)), 900));
          timersRef.current.push(setTimeout(() => setStep((s) => Math.max(s, 3)), 2600));
        },
      });
      clearTimers();
      setStep(4);
      // Brief pause so the final checkmark is visible.
      await new Promise((r) => setTimeout(r, 350));
      setResult(data);
      setStage('done');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      clearTimers();
      setStage('idle');
      if (err.code !== 'ABORTED') setError(err.message);
    }
  };

  const loadSample = async (name) => {
    try {
      const res = await fetch(`/samples/${name}`);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      start(new File([blob], name, { type: 'application/pdf' }));
    } catch {
      setError('Could not load the sample resume.');
    }
  };

  const changeAccent = async (id) => {
    if (!result || id === accent) return;
    setAccent(id);
    setRecoloring(true);
    try {
      const data = await renderPortfolio(result.profile, id);
      setResult((r) => ({ ...r, html: data.html, meta: { ...r.meta, accent: id } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setRecoloring(false);
    }
  };

  const reset = () => {
    setStage('idle');
    setResult(null);
    setFile(null);
    setError(null);
  };

  return (
    <div className={`app stage-${stage}`}>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <button type="button" className="logo" onClick={reset} aria-label="Resume2Portfolio home">
            <img src="/favicon.svg" alt="" width="30" height="30" />
            <span>
              Resume<b>2</b>Portfolio
            </span>
          </button>
          {health && (
            <span className={`status ${health.parser === 'ai' ? 'ai' : ''}`} title="Active parsing engine">
              <span className="status-dot" />
              {health.parser === 'ai' ? 'AI parser active' : 'Offline parser active'}
            </span>
          )}
        </div>
      </header>

      {stage !== 'done' && (
        <main className="landing">
          <div className="glow" aria-hidden="true" />
          <div className="wrap landing-grid">
            <section className="intro">
              <span className="pill">
                <Icon name="sparkles" size={14} /> Resume → Portfolio in seconds
              </span>
              <h1>
                Turn your resume into a <span className="grad">stunning portfolio</span> website.
              </h1>
              <p className="lead">
                Upload a PDF resume and get a professional, responsive personal website, generated automatically. No forms, no
                copy-pasting, no design skills needed.
              </p>
              <ol className="mini-steps">
                <li>
                  <span>1</span>Upload PDF
                </li>
                <li>
                  <span>2</span>We parse & structure it
                </li>
                <li>
                  <span>3</span>Preview & download
                </li>
              </ol>
            </section>

            <section className="action" aria-label="Upload">
              {stage === 'processing' ? (
                <ProcessingView fileName={file?.name} step={step} uploadPct={uploadPct} onCancel={() => abortRef.current?.abort()} />
              ) : (
                <>
                  <UploadZone onFile={start} onSample={loadSample} disabled={stage === 'processing'} />
                  {error && (
                    <div className="error" role="alert">
                      <Icon name="alert" size={18} />
                      <span>{error}</span>
                      <button type="button" aria-label="Dismiss error" onClick={() => setError(null)}>
                        <Icon name="x" size={16} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          <section className="wrap features">
            {FEATURES.map((f) => (
              <div key={f.title} className="feature">
                <span className="feature-icon">
                  <Icon name={f.icon} size={20} />
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </section>
        </main>
      )}

      {stage === 'done' && result && (
        <main className="wrap wide">
          {error && (
            <div className="error" role="alert">
              <Icon name="alert" size={18} />
              <span>{error}</span>
              <button type="button" aria-label="Dismiss error" onClick={() => setError(null)}>
                <Icon name="x" size={16} />
              </button>
            </div>
          )}
          <ResultView
            result={result}
            accents={health?.accents ?? FALLBACK_ACCENTS}
            accent={accent}
            onAccent={changeAccent}
            recoloring={recoloring}
            onReset={reset}
          />
        </main>
      )}

      <footer className="site-footer">
        <div className="wrap">Built for the Work2Hire Full Stack assessment · Your resume is processed in memory and never stored.</div>
      </footer>
    </div>
  );
}
