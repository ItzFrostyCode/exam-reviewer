// Quiz state, the rules for moving through an exam, and saving progress.
import { mix, hash } from './utils.js';

const STORAGE_KEY = 'exam-reviewer:v1';

export const state = {
  subjects: [],
  cur: null,
  shuffle: false,
  items: [],
  ans: {},   // question index -> chosen answer
  skip: {},  // question index -> true if skipped
  pend: {},  // question index -> picked but not yet submitted
  i: 0,
  view: 'home',
  armed: false,
  hide: false,
  opened: {},
};

/** All questions from the selected terms of a subject, tagged with their term. */
export const picked = s =>
  s.terms.flatMap((t, k) => (s.sel[k] ? t.questions.map(q => ({ t: t.term, q })) : []));

export function start(list) {
  const S = state;
  S.items = (S.shuffle ? mix(list) : list).map(({ t, q }) => {
    const choices = [q.answer, ...q.wrong];
    return {
      t,
      q,
      o: S.shuffle ? mix(choices) : choices.sort((a, b) => hash(a + q.question) - hash(b + q.question)),
    };
  });
  S.ans = {}; S.skip = {}; S.pend = {};
  S.i = 0; S.armed = false; S.hide = false; S.view = 'exam';
}

export const answeredCount = () => Object.keys(state.ans).length;

/** 'ok' | 'no' | 'skip' | '' for question k. */
export const status = k => {
  const { ans, skip, items } = state;
  if (ans[k] === undefined) return skip[k] ? 'skip' : '';
  return ans[k] === items[k].q.answer ? 'ok' : 'no';
};

/** Index of the next unanswered question after the current one, or -1. */
export function nextOpen() {
  const { items, ans, i } = state;
  for (let k = 1; k <= items.length; k++) {
    const j = (i + k) % items.length;
    if (ans[j] === undefined) return j;
  }
  return -1;
}

/** Persist progress so a refresh or closing the app doesn't lose it. */
export function save() {
  const S = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      prefs: S.subjects.map(s => ({ id: s.id, sel: s.sel, shuffle: s.shuffle })),
      cur: S.cur && S.cur.id,
      shuffle: S.shuffle,
      view: S.view,
      items: S.view === 'home' ? [] : S.items,
      ans: S.ans, skip: S.skip, pend: S.pend, i: S.i, hide: S.hide,
    }));
  } catch { /* storage full or disabled: ignore */ }
}

export function restore() {
  const S = state;
  let d;
  try { d = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return; }
  if (!d || typeof d !== 'object') return;

  for (const p of d.prefs || []) {
    const s = S.subjects.find(x => x.id === p.id);
    if (s && Array.isArray(p.sel) && p.sel.length === s.sel.length) s.sel = p.sel.map(Boolean);
    if (s) s.shuffle = !!p.shuffle;
  }
  S.cur = S.subjects.find(x => x.id === d.cur) || S.subjects[0];

  const valid = Array.isArray(d.items) && d.items.length &&
    d.items.every(x => x && x.q && typeof x.q.answer === 'string' && Array.isArray(x.o));
  if (valid && ['exam', 'result', 'review'].includes(d.view)) {
    S.items = d.items;
    S.ans = d.ans || {}; S.skip = d.skip || {}; S.pend = d.pend || {};
    S.i = Number.isInteger(d.i) && d.i >= 0 && d.i < d.items.length ? d.i : 0;
    S.hide = !!d.hide; S.shuffle = !!d.shuffle; S.view = d.view;
  }
}
