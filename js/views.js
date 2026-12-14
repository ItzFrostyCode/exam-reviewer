// Render functions: state in, HTML string out.
import { ask, btn } from './utils.js';
import { state, picked, answeredCount, status, nextOpen } from './quiz.js';

const DESKTOP = matchMedia('(min-width: 761px)');

function options(x, pick, show, live) {
  return x.o.map((t, k) => {
    const c = !show ? (t === pick ? 'sel' : '') : t === x.q.answer ? 'ok' : t === pick ? 'no' : '';
    const tag = live ? 'button' : 'div';
    const attrs = live ? ` data-k="${k}"${show ? ' disabled' : ''}` : '';
    const mark = c === 'ok' ? ' ✓' : c === 'no' ? ' ✗' : '';
    return `<${tag} class="opt ${c}"${attrs}><b>${'ABCD'[k]}</b><span>${t}${mark}</span></${tag}>`;
  }).join('');
}

const sheet = (x, n, pick) =>
  `<section class="card"><div class="meta">${x.t}</div><h2>${n}. ${ask(x.q.question)}</h2>` +
  `${options(x, pick, true)}<p class="feedback ok"><strong>Answer: ${x.q.answer}</strong>${x.q.explanation}</p></section>`;

function home() {
  const { subjects, opened } = state;
  return `<header class="hero"><h1>Exam Reviewer</h1><p class="meta">Open a subject, choose the terms, then start.</p></header>` +
    subjects.map((s, m) => {
      const total = picked(s).length;
      const terms = s.terms.map((t, k) => {
        const n = t.questions.length;
        return `<label class="pick${n ? '' : ' off'}"><input type="checkbox" data-n="${m}" data-s="${k}"${n && s.sel[k] ? ' checked' : ''}${n ? '' : ' disabled'}>` +
          `<span class="grow"><b>${t.term}</b><span class="when">${t.topic}</span></span><small>${n ? n : 'soon'}</small></label>`;
      }).join('');
      const isOpen = opened[s.id] ?? m === 0;
      return `<details data-g="${s.id}"${isOpen ? ' open' : ''}><summary>${s.name}<span class="when">${s.when}</span></summary>` +
        `<section class="card"><h2>What to take</h2>${terms}` +
        `<label class="pick"><input type="checkbox" data-n="${m}" data-s="sh"${s.shuffle ? ' checked' : ''}><span class="grow">Shuffle questions and choices</span></label>` +
        `<div class="row" style="margin:.9rem 0 0">${btn('start', `Start exam (${total})`, 'main', !total, m)}${btn('review', 'Review', '', !total, m)}</div>` +
        `</section></details>`;
    }).join('');
}

function exam() {
  const { items, ans, pend, i, armed, opened } = state;
  const n = items.length, x = items[i], a = ans[i], j = nextOpen(), done = answeredCount(), all = done === n;
  const feedback = a === undefined
    ? `<p class="hint">Pick an answer, then tap Submit.</p>`
    : a === x.q.answer
      ? `<p class="feedback ok" role="status"><strong>Correct!</strong>${x.q.explanation}</p>`
      : `<p class="feedback no" role="status"><strong>Wrong.</strong>Answer: <b>${x.q.answer}</b>. ${x.q.explanation}</p>`;
  const action = a === undefined
    ? btn('check', 'Submit', 'main', pend[i] === undefined)
    : all ? btn('submit', 'Finish', 'main')
    : btn('next', j >= 0 && j < i ? 'Next skipped' : 'Next', 'main', j < 0 && i === n - 1);
  const listOpen = opened.nums ?? DESKTOP.matches;

  return `<div class="exam"><div>` +
    `<div class="top"><span class="meta">${x.t}</span><span class="count">${i + 1} / ${n}</span></div>` +
    `<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${done}"><span style="width:${(done / n) * 100}%"></span></div>` +
    `<section class="card"><h2>${ask(x.q.question)}</h2>${options(x, a !== undefined ? a : pend[i], a !== undefined, true)}${feedback}</section>` +
    `<div class="actions">${btn('prev', 'Prev', '', i === 0)}${a === undefined ? btn('skip', 'Skip') : ''}${action}</div>` +
    `<p class="meta">${done} of ${n} answered${all ? ' — tap Finish to see your score.' : ''}</p>` +
    (all ? '' : `<div class="row">${btn('end', armed ? 'Tap again to end and see score' : 'End exam')}</div>`) +
    `</div><aside><details data-g="nums"${listOpen ? ' open' : ''}><summary>Question list<span class="when">${done} of ${n} answered</span></summary>` +
    `<div class="qpanel"><div class="legend"><span><i class="ok-c"></i>Right</span><span><i class="no-c"></i>Wrong</span><span><i class="skip-c"></i>Skipped</span></div>` +
    `<div class="nums">${items.map((_, k) => `<button data-j="${k}" class="${status(k)}${k === i ? ' cur' : ''}" aria-label="Question ${k + 1}">${k + 1}</button>`).join('')}</div></div>` +
    `</details></aside></div>`;
}

function result() {
  const { items, ans } = state;
  const n = items.length;
  const score = items.filter((_, k) => status(k) === 'ok').length;
  const wrongIdx = items.map((_, k) => k).filter(k => status(k) === 'no');
  const pct = Math.round((score / n) * 100);
  return `<section class="card score"><div class="meta">Your score</div><div class="big">${pct}%</div>` +
    `<p class="sub">${score} of ${n} correct</p><p class="meta">${wrongIdx.length} wrong, ${n - answeredCount()} not answered</p></section>` +
    `<div class="row">${wrongIdx.length ? btn('missed', `Retake mistakes (${wrongIdx.length})`, 'main') : ''}${btn('again', 'Take again')}${btn('home', 'Home')}</div>` +
    (wrongIdx.length ? `<h3>Your mistakes</h3>` + wrongIdx.map(k => sheet(items[k], k + 1, ans[k])).join('') : '');
}

function review() {
  const { cur, items, hide, opened } = state;
  return `<div class="toolbar"><div class="row">${btn('home', 'Home')}${btn('hide', hide ? 'Show answers' : 'Hide answers')}${btn('start', 'Start exam', 'main')}</div></div>` +
    cur.terms.map(({ term, topic }) => {
      const g = items.filter(x => x.t === term);
      if (!g.length) return '';
      const key = cur.id + term;
      return `<details data-g="${key}"${opened[key] ? ' open' : ''}><summary>${term}${topic ? ': ' + topic : ''}<span class="when">${g.length} questions</span></summary>` +
        g.map((x, k) => `<section class="card"><h2>${k + 1}. ${ask(x.q.question)}</h2>${hide ? '' : `<p class="answer">Answer: ${x.q.answer}</p><p class="meta">${x.q.explanation}</p>`}</section>`).join('') +
        `</details>`;
    }).join('');
}

const VIEWS = { home, exam, result, review };

export function render(app) {
  app.innerHTML = VIEWS[state.view]();
  app.classList.toggle('has-bar', state.view === 'exam');
  if (state.view === 'exam') {
    const g = app.querySelector('details[open] .nums');
    const c = g && g.querySelector('.cur');
    if (c) g.scrollTop = c.offsetTop - g.clientHeight / 2;
  }
}
