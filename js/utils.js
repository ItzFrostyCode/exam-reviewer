// Small, pure helpers shared by the app.

/** Turn a trailing ellipsis into a fill-in-the-blank. */
export const ask = s => s.replace(/…$/, ' _____.');

/** Fisher–Yates shuffle (returns a new array). */
export const mix = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** FNV-1a hash, used for a stable (non-random) choice order. */
export const hash = s => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};

/** Button markup helper. */
export const btn = (action, text, cls = '', disabled = false, subject) =>
  `<button data-a="${action}" class="${cls}"${disabled ? ' disabled' : ''}${subject === undefined ? '' : ` data-n="${subject}"`}>${text}</button>`;
