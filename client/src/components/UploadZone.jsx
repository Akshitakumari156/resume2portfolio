import { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { MAX_FILE_MB } from '../api.js';

/**
 * Drag-and-drop + click-to-browse PDF picker. Fully keyboard accessible
 * (the drop area is a real button).
 */
export default function UploadZone({ onFile, onSample, disabled }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const pick = (files) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  return (
    <div className="upload-card">
      <button
        type="button"
        className={`dropzone ${dragging ? 'is-dragging' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) pick(e.dataTransfer.files);
        }}
        disabled={disabled}
        aria-label="Upload your resume PDF"
      >
        <span className="dropzone-icon">
          <Icon name="upload" size={28} />
        </span>
        <span className="dropzone-title">{dragging ? 'Drop it here!' : 'Drag & drop your resume'}</span>
        <span className="dropzone-sub">
          or <u>browse files</u> · PDF only · up to {MAX_FILE_MB} MB
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = ''; // allow re-selecting the same file
        }}
      />
      <div className="sample-row">
        <span>No resume handy?</span>
        <button type="button" className="link-btn" onClick={() => onSample('sample-resume-full.pdf')} disabled={disabled}>
          Try a sample resume
        </button>
        <span className="dot-sep">·</span>
        <button type="button" className="link-btn" onClick={() => onSample('sample-resume-minimal.pdf')} disabled={disabled}>
          Try a minimal one
        </button>
      </div>
    </div>
  );
}
