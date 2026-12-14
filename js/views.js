// Pure-ish render functions: state in, HTML string out.
import { ask, btn } from './utils.js';
import { state, picked, answeredCount, status, nextOpen } from './quiz.js';

function options(x, pick, show, live) {
  return x.o.map((t, k) => {
    const c = !show ? (t === pick ? 'sel' : '') : t === x.q.answer ? 'ok' : t === pick ? 'no' : '';
    const tag = live ? 'button' : 'div';
    const attrs = live ? ` data-k="${k}"${show ? ' disabled' : ''}` : '';
    const mark = c === 'ok' ? ' ✓' : c === 'no' ? ' ✗' : '';
    return `<${tag} class="opt ${c}"${attrs}><b>${'ABCD'[k]}.</b><span>${t}${mark}</span></${tag}>`;
  }).join('');
}

const sheet = (x, n, pick) =>
  `<section class="q"><div class="meta">${x.t}</div><h2>${n}. ${ask(x.q.question)}</h2>${options(x, pick, !state.hide)}${state.hide ? '' : `<p>${x.q.explanation}</p>`}</section>`;

function home() {
  const { subjects, opened } = state;
  return subjects.map((s, m) => {
    const total = picked(s).length;
    const terms = s.terms.map((t, k) => {
      const n = t.questions.length;
      return `<label class="pick"><input type="checkbox" data-n="${m}" data-s="${k}"${n && s.sel[k] ? ' checked' : ''}${n ? '' : ' disabled'}>${t.term} (${n ? n + ' questions' : 'waiting for handout'})</label>`;
    }).join('');
    return `<details data-g="${s.id}"${opened[s.id] ? ' open' : ''}><summary>${s.name}<span class="when">${s.when}</span></summary>` +
      `<section class="q"><h2>What to take</h2>${terms}` +
      `<label class="pick"><input type="checkbox" data-n="${m}" data-s="sh"${s.shuffle ? ' checked' : ''}>Shuffle questions and choices</label>` +
      btn('start', `Start exam (${total} questions)`, 'main', !total, m) + btn('review', 'Review', '', !total, m) +
      `</section></details>`;
  }).join('');
}

function exam() {
  const { items, ans, pend, i, armed } = state;
  const n = items.length, x = items[i], a = ans[i], j = nextOpen(), all = answeredCount() === n;
  const feedback = a === undefined
    ? `<p class="hint">Pick an answer, then press Submit answer to see if you are right.</p>`
    : `<p role="status">${a === x.q.answer ? 'Correct.' : 'Wrong.'} ${x.q.explanation}</p>`;
  const action = a === undefined
    ? btn('check', 'Submit answer', 'main', pend[i] === undefined)
    : btn('next', j >= 0 && j < i ? 'Next skipped' : 'Next', 'main', j < 0 && i === n - 1);
  return `<div class="exam"><div><section class="q"><div class="meta">${x.t}, question ${i + 1} of ${n}</div><h2>${ask(x.q.question)}</h2>${options(x, a !== undefined ? a : pend[i], a !== undefined, true)}${feedback}</section>` +
    btn('prev', 'Prev', '', i === 0) + btn('skip', 'Skip', '', a !== undefined) + action +
    `<p class="meta">${answeredCount()} of ${n} answered${all ? '. You can now finish the exam.' : ''}</p>` +
    (all ? btn('submit', 'Finish exam', 'main') : '') + btn('end', armed ? 'Tap again to end exam' : 'End exam') +
    `</div><aside><p class="meta">Green is right, red is wrong, yellow is skipped.</p><div class="nums">${items.map((_, k) => `<button data-j="${k}" class="${status(k)}${k === i ? ' cur' : ''}">${k + 1}</button>`).join('')}</div></aside></div>`;
}

function result() {
  const { items, ans } = state;
  const n = items.length;
  const score = items.filter((_, k) => status(k) === 'ok').length;
  const wrong = items.filter((_, k) => status(k) === 'no').length;
  return `<h1>Score: ${score} / ${n} (${Math.round(score / n * 100)}%)</h1><p>${wrong} wrong, ${n - answeredCount()} not answered.</p>` +
    (wrong ? btn('missed', `Take mistakes (${wrong})`, 'main') : '') + btn('again', 'Take again') + btn('home', 'Home') +
    items.map((x, k) => (status(k) === 'no' ? sheet(x, k + 1, ans[k]) : '')).join('');
}

function review() {
  const { cur, items, hide, opened } = state;
  return btn('home', 'Home') + btn('hide', hide ? 'Show answers' : 'Hide answers') + btn('start', 'Start exam', 'main') +
    cur.terms.map(({ term, topic }) => {
      const g = items.filter(x => x.t === term);
      if (!g.length) return '';
      const key = cur.id + term;
      return `<details data-g="${key}"${opened[key] ? ' open' : ''}><summary>${term}${topic ? ': ' + topic : ''} (${g.length})</summary>` +
        g.map((x, k) => `<section class="q"><h2>${k + 1}. ${ask(x.q.question)}</h2>${hide ? '' : `<div><b>Answer: ${x.q.answer}</b></div><p>${x.q.explanation}</p>`}</section>`).join('') +
        `</details>`;
    }).join('');
}

const VIEWS = { home, exam, result, review };

export function render(app) {
  app.innerHTML = VIEWS[state.view]();
  if (state.view === 'exam') {
    const g = app.querySelector('.nums');
    g.scrollTop = g.querySelector('.cur').offsetTop - g.clientHeight / 2;
  }
}
