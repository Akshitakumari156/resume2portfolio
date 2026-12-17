import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import ExtractedData from './ExtractedData.jsx';

const DEVICES = [
  { id: 'desktop', icon: 'monitor', label: 'Desktop', width: '100%' },
  { id: 'tablet', icon: 'tablet', label: 'Tablet', width: '820px' },
  { id: 'mobile', icon: 'phone', label: 'Mobile', width: '390px' },
];

const slug = (s) =>
  (s ?? 'portfolio')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'portfolio';

export default function ResultView({ result, accents, accent, onAccent, recoloring, onReset }) {
  const [tab, setTab] = useState('preview');
  const [device, setDevice] = useState('desktop');
  const { profile, html, meta } = result;

  const blobUrl = useMemo(() => URL.createObjectURL(new Blob([html], { type: 'text/html' })), [html]);
  useEffect(() => () => URL.revokeObjectURL(blobUrl), [blobUrl]);
  const fileName = `${slug(profile.name)}-portfolio.html`;
  const width = DEVICES.find((d) => d.id === device)?.width;

  return (
    <div className="result">
      <div className="result-head">
        <div>
          <button type="button" className="back-btn" onClick={onReset}>
            <Icon name="arrowLeft" size={16} /> Upload another resume
          </button>
          <h2>
            {profile.name ? `${profile.name.split(' ')[0]}'s portfolio is ready` : 'Your portfolio is ready'} <span className="wave">🎉</span>
          </h2>
          <div className="badges">
            <span className={`badge ${meta.parser === 'ai' ? 'badge-ai' : 'badge-offline'}`}>
              <Icon name={meta.parser === 'ai' ? 'sparkles' : 'shield'} size={14} />
              {meta.parser === 'ai' ? 'Parsed with Claude AI' : 'Parsed with built-in offline parser'}
            </span>
            {meta.processingMs != null && <span className="badge">{(meta.processingMs / 1000).toFixed(1)}s</span>}
            {meta.pages != null && <span className="badge">{meta.pages} page{meta.pages === 1 ? '' : 's'}</span>}
          </div>
        </div>
        <div className="result-actions">
          <a className="btn btn-light" href={blobUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="external" size={16} /> Open in new tab
          </a>
          <a className="btn btn-primary" href={blobUrl} download={fileName}>
            <Icon name="download" size={16} /> Download HTML
          </a>
        </div>
      </div>

      {meta.warnings?.length > 0 && (
        <div className="notice" role="note">
          <Icon name="alert" size={18} />
          <div>
            {meta.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
          </div>
        </div>
      )}

      <div className="toolbar">
        <div className="segmented" role="tablist" aria-label="View">
          <button role="tab" aria-selected={tab === 'preview'} className={tab === 'preview' ? 'on' : ''} onClick={() => setTab('preview')}>
            <Icon name="eye" size={16} /> Preview
          </button>
          <button role="tab" aria-selected={tab === 'data'} className={tab === 'data' ? 'on' : ''} onClick={() => setTab('data')}>
            <Icon name="layers" size={16} /> Extracted data
          </button>
        </div>

        {tab === 'preview' && (
          <div className="toolbar-right">
            <div className="swatches" role="radiogroup" aria-label="Accent colour">
              {Object.entries(accents).map(([id, color]) => (
                <button
                  key={id}
                  role="radio"
                  aria-checked={accent === id}
                  aria-label={`${id} accent`}
                  title={id}
                  className={`swatch ${accent === id ? 'on' : ''}`}
                  style={{ '--c': color }}
                  disabled={recoloring}
                  onClick={() => onAccent(id)}
                />
              ))}
            </div>
            <div className="segmented devices" aria-label="Preview device">
              {DEVICES.map((d) => (
                <button key={d.id} className={device === d.id ? 'on' : ''} onClick={() => setDevice(d.id)} title={d.label} aria-label={`${d.label} preview`}>
                  <Icon name={d.icon} size={16} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {tab === 'preview' ? (
        <div className={`stage stage-${device}`}>
          <div className="browser" style={{ maxWidth: width }}>
            <div className="browser-bar">
              <span />
              <span />
              <span />
              <div className="browser-url">{slug(profile.name)}.portfolio</div>
            </div>
            <iframe
              title="Generated portfolio preview"
              srcDoc={html}
              // Scripts may run (theme toggle, menu) but the page is isolated from this app's origin.
              sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
              className={recoloring ? 'dim' : ''}
            />
          </div>
        </div>
      ) : (
        <ExtractedData profile={profile} />
      )}
    </div>
  );
}
