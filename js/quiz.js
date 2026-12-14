// Quiz state and the rules for moving through an exam.
import { mix, hash } from './utils.js';

export const state = {
  subjects: [],
  cur: null,
  shuffle: false,
  items: [],
  ans: [],
  skip: [],
  pend: [],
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
  S.ans = []; S.skip = []; S.pend = [];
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
