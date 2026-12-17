const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes text for safe insertion into HTML text or attribute values. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** Joins truthy values with a separator. */
export const joinParts = (parts, sep = ' · ') => parts.filter(Boolean).join(sep);

/** Tagged-template helper: renders arrays by joining, skips null/false. */
export const html = (strings, ...values) =>
  strings.reduce((out, str, i) => {
    const v = values[i - 1];
    const rendered = Array.isArray(v) ? v.join('') : v === null || v === undefined || v === false ? '' : v;
    return out + rendered + str;
  });
