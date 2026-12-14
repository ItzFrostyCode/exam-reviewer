// Entry point: loads data, wires up events, registers the service worker.
import { loadSubjects } from './data.js';
import { state, picked, start, status, nextOpen, save, restore } from './quiz.js';
import { render } from './views.js';

const app = document.getElementById('app');
const draw = () => { render(app); save(); };

app.addEventListener('toggle', e => {
  const g = e.target.dataset && e.target.dataset.g;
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

function act(b) {
  const S = state;
  const { a, k, j, n } = b.dataset;
  if (n !== undefined) { S.cur = S.subjects[n]; S.shuffle = S.cur.shuffle; }

  // Picking a choice
  if (k !== undefined) {
    if (S.ans[S.i] === undefined) { S.pend[S.i] = S.items[S.i].o[k]; S.armed = false; }
    draw();
    return;
  }
  // Two-tap confirm for ending an exam early
  if (a === 'end' && !S.armed) { S.armed = true; draw(); return; }
  S.armed = false;

  if (j !== undefined) S.i = +j;
  switch (a) {
    case 'prev': if (S.i > 0) S.i--; break;
    case 'check':
      if (S.pend[S.i] !== undefined && S.ans[S.i] === undefined) {
        S.ans[S.i] = S.pend[S.i];
        delete S.skip[S.i];
        delete S.pend[S.i];
      }
      break;
    case 'next': {
      const m = nextOpen();
      S.i = m >= 0 ? m : Math.min(S.i + 1, S.items.length - 1);
      break;
    }
    case 'skip': {
      S.skip[S.i] = true;
      const m = nextOpen();
      if (m >= 0) S.i = m;
      break;
    }
    case 'submit':
    case 'end': S.view = 'result'; S.hide = false; break;
    case 'home': S.view = 'home'; break;
    case 'hide': S.hide = !S.hide; break;
    case 'start': start(picked(S.cur)); break;
    case 'review': start(picked(S.cur)); S.view = 'review'; break;
    case 'again': start(S.items.map(({ t, q }) => ({ t, q }))); break;
    case 'missed': start(S.items.filter((_, m) => status(m) === 'no').map(({ t, q }) => ({ t, q }))); break;
  }
  draw();

  if (a === 'check') {
    const f = app.querySelector('.feedback');
    if (f) f.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } else if (a !== 'hide') {
    scrollTo(0, 0);
  }
}

app.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b && !b.disabled) act(b);
});

// Keyboard: 1-4 / A-D pick, Enter submit/next, arrows move.
addEventListener('keydown', e => {
  if (state.view !== 'exam' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLInputElement) return;
  const key = e.key.toLowerCase();
  const pickIdx = '1234'.indexOf(key) >= 0 ? '1234'.indexOf(key) : 'abcd'.indexOf(key);
  let b = null;
  if (key.length === 1 && pickIdx >= 0) b = app.querySelector(`.opt[data-k="${pickIdx}"]`);
  else if (key === 'enter' && !(e.target instanceof HTMLButtonElement)) b = app.querySelector('.actions .main');
  else if (key === 'arrowleft') b = app.querySelector('[data-a="prev"]');
  else if (key === 'arrowright') b = app.querySelector('[data-a="next"]');
  if (b && !b.disabled) { e.preventDefault(); act(b); }
});

(async () => {
  try {
    state.subjects = await loadSubjects();
    state.cur = state.subjects[0];
    restore();
    draw();
  } catch (err) {
    app.innerHTML = `<section class="card"><h2>Could not load questions</h2><p class="meta">${err.message}</p><button class="main" onclick="location.reload()">Try again</button></section>`;
  }
})();

if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
}
