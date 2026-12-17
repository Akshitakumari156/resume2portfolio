/**
 * Thin API client. Uses XMLHttpRequest for the upload so we can show real
 * upload progress (fetch has no upload-progress events).
 */

export const MAX_FILE_MB = 5;

export class ApiError extends Error {
  constructor(message, code = 'ERROR') {
    super(message);
    this.code = code;
  }
}

const parseError = (status, body) => {
  if (body?.error?.message) return new ApiError(body.error.message, body.error.code);
  if (status === 0) return new ApiError('Cannot reach the server. Is the backend running?', 'NETWORK');
  // A 5xx with no JSON body comes from the dev proxy / a gateway, not from our
  // API (which always answers with JSON) — i.e. the backend is down.
  if (status >= 500)
    return new ApiError(
      'Cannot reach the backend server. Make sure it is running (npm run dev) and try again.',
      'BACKEND_UNAVAILABLE',
    );
  if (status === 413) return new ApiError(`File is too large. Maximum size is ${MAX_FILE_MB} MB.`, 'FILE_TOO_LARGE');
  return new ApiError(`Unexpected server error (${status}). Please try again.`, 'HTTP_' + status);
};

/**
 * @param {File} file
 * @param {{ accent?: string, onUploadProgress?: (pct:number)=>void, onUploaded?: ()=>void, signal?: AbortSignal }} opts
 */
export const parseResume = (file, { accent, onUploadProgress, onUploaded, signal } = {}) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const form = new FormData();
    form.append('resume', file);
    if (accent) form.append('accent', accent);

    xhr.open('POST', '/api/resume/parse');
    xhr.responseType = 'json';
    xhr.timeout = 180_000;

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onUploadProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.upload.onload = () => onUploaded?.();
    xhr.onload = () => {
      const body = xhr.response;
      if (xhr.status >= 200 && xhr.status < 300 && body?.success) resolve(body.data);
      else reject(parseError(xhr.status, body));
    };
    xhr.onerror = () => reject(parseError(0));
    xhr.ontimeout = () => reject(new ApiError('The server took too long to respond. Please try again.', 'TIMEOUT'));
    xhr.onabort = () => reject(new ApiError('Upload cancelled.', 'ABORTED'));
    signal?.addEventListener('abort', () => xhr.abort());

    xhr.send(form);
  });

export const renderPortfolio = async (profile, accent) => {
  let res;
  try {
    res = await fetch('/api/portfolio/render', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile, accent }),
    });
  } catch {
    throw parseError(0);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) throw parseError(res.status, body);
  return body.data;
};

export const getHealth = async () => {
  try {
    const res = await fetch('/api/health');
    const body = await res.json();
    return body?.data ?? null;
  } catch {
    return null;
  }
};

/** Client-side validation for instant feedback (the server re-validates everything). */
export const validateFile = (file) => {
  if (!file) return 'Please choose a file.';
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (!isPdf) return `"${file.name}" is not a PDF. Please upload your resume as a .pdf file.`;
  if (file.size === 0) return 'This file is empty.';
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `File is too large (${(file.size / 1048576).toFixed(1)} MB). Maximum is ${MAX_FILE_MB} MB.`;
  return null;
};
