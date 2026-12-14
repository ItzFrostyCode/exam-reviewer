// Entry point: loads data, wires up events, registers the service worker.
import { loadSubjects } from './data.js';
import { state, picked, start, status, nextOpen } from './quiz.js';
import { render } from './views.js';

const app = document.getElementById('app');
const draw = () => render(app);

app.addEventListener('toggle', e => {
  const g = e.target.dataset.g;
  if (g) state.opened[g] = e.target.open;
}, true);

app.addEventListener('change', e => {
  const { s, n } = e.target.dataset;
  if (s === undefined) return;
  const subj = state.subjects[n];
  if (s === 'sh') subj.shuffle = e.target.checked;
  else subj.sel[s] = e.target.checked;
  draw();
});

app.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const S = state;
  const { a, k, j, n } = b.dataset;
  if (n !== undefined) { S.cur = S.subjects[n]; S.shuffle = S.cur.shuffle; }

  if (k !== undefined) {
    if (S.ans[S.i] === undefined) { S.pend[S.i] = S.items[S.i].o[k]; S.armed = false; }
    draw();
    return;
  }
  if (a === 'end' && !S.armed) { S.armed = true; draw(); return; }
  S.armed = false;

  if (j !== undefined) S.i = +j;
  switch (a) {
    case 'prev': S.i--; break;
    case 'check':
      if (S.pend[S.i] !== undefined && S.ans[S.i] === undefined) { S.ans[S.i] = S.pend[S.i]; S.skip[S.i] = false; }
      break;
    case 'next': { const m = nextOpen(); S.i = m >= 0 ? m : S.i + 1; break; }
    case 'skip': S.skip[S.i] = true; S.i = nextOpen(); break;
    case 'submit':
    case 'end': S.view = 'result'; S.hide = false; break;
    case 'home': S.view = 'home'; break;
    case 'hide': S.hide = !S.hide; break;
    case 'start': start(picked(S.cur)); break;
    case 'review': start(picked(S.cur)); S.view = 'review'; break;
    case 'again': start(S.items); break;
    case 'missed': start(S.items.filter((_, m) => status(m) === 'no')); break;
  }
  draw();
  if (a !== 'hide' && a !== 'check') scrollTo(0, 0);
});

(async () => {
  try {
    state.subjects = await loadSubjects();
    state.cur = state.subjects[0];
    draw();
  } catch (err) {
    app.innerHTML = `<p>Could not load questions. ${err.message}</p>`;
  }
})();

if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
}
