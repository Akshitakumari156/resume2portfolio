import Icon from './Icon.jsx';

export const STEPS = [
  { icon: 'upload', title: 'Uploading resume', sub: 'Sending your PDF securely' },
  { icon: 'file', title: 'Extracting text', sub: 'Reading content and links from the PDF' },
  { icon: 'cpu', title: 'Structuring your profile', sub: 'Education, experience, skills & projects' },
  { icon: 'globe', title: 'Generating portfolio', sub: 'Designing your static website' },
];

export default function ProcessingView({ fileName, step, uploadPct, onCancel }) {
  return (
    <div className="processing card-lg" role="status" aria-live="polite">
      <div className="processing-head">
        <div className="spinner" aria-hidden="true" />
        <div>
          <h2>Building your portfolio…</h2>
          <p className="muted">{fileName}</p>
        </div>
      </div>
      <ol className="steps">
        {STEPS.map((s, i) => {
          const state = i < step ? 'done' : i === step ? 'active' : 'todo';
          return (
            <li key={s.title} className={`step ${state}`}>
              <span className="step-icon">{state === 'done' ? <Icon name="check" size={18} /> : <Icon name={s.icon} size={18} />}</span>
              <span className="step-text">
                <strong>{s.title}</strong>
                <small>{i === 0 && state === 'active' ? `${uploadPct}% uploaded` : s.sub}</small>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="progress" aria-hidden="true">
        <div className="progress-bar" style={{ width: `${Math.min(100, step * 25 + (step === 0 ? uploadPct / 4 : 12))}%` }} />
      </div>
      <button type="button" className="btn btn-ghost-dark small" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
