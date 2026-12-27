import { openArena } from './arena-vault.mjs';

const form = document.querySelector('[data-arena-tools]');
const table = document.querySelector('#arena-body');
const counter = form.querySelector('output');
const reset = form.querySelector('[type="reset"]');
const empty = document.querySelector('[data-arena-empty]');
const rubric = document.getElementById('rubric');
const language = document.querySelector('[data-language]');
const guide = document.querySelector('[data-access-guide]');
const publicGuide = guide.textContent;
const headers = [...table.closest('table').tHead.rows[0].cells];
const scopeButtons = [...form.querySelectorAll('[data-scope-switch]')];
const [publicButton, privateButton, allButton] = scopeButtons;
const relock = form.querySelector('[data-relock]');
const dialog = document.querySelector('[data-arena-access]');
const code = dialog.querySelector('input');
const submit = dialog.querySelector('[type="submit"]');
const status = document.querySelector('#arena-access-status');
const chinese = document.documentElement.lang === 'zh-CN';
const t = (zh, en) => chinese ? zh : en;
const defaults = { q: '', phase: '', score: '', tier: '', sort: 'rank' };
const fold = text => text.normalize('NFKC').toLowerCase().replace(/[–—]/g,'-');
const publicRows = [...table.rows];
const originalRanks = new Map(publicRows.map(row => [row,row.dataset.rank]));
const phaseLabels = new Map([...form.elements.phase.options].map(o => [o.value,o.textContent]));
const phaseLinks = [...document.querySelectorAll('[data-phase-link]')];
const tierLinks = [...document.querySelectorAll('[data-tier-link]')];
const tierName = n => t('第 ' + n + ' 档','Tier ' + n);
const papers = n => t(n + ' 篇', n + (n === 1 ? ' paper' : ' papers'));
const scoreText = n => Number.isInteger(n) ? n.toFixed(1) : String(n);
let scope = 'public';
let rows = publicRows;
let unlocked;
let request;
let pending;

function setLanguageLink() {
  const url = new URL(language.href);
  url.search = scope === 'public' ? location.search : '';
  url.hash = scope === 'public' ? location.hash : '#leaderboard';
  language.href = url.href;
}

function display() {
  const state = Object.fromEntries(new FormData(form));
  const words = fold(state.q.trim()).split(/\s+/).filter(Boolean);
  const minimum = state.score.startsWith('min-') ? Number(state.score.slice(4)) : null;
  let count = 0;
  for (const row of rows) {
    const data = row.dataset;
    const scoreMatches = minimum !== null ? Number(data.score) >= minimum : !state.score || data.score === state.score;
    row.hidden = !(scoreMatches && (!state.tier || state.tier === data.tier) &&
      (!state.phase || state.phase === data.phase) && words.every(word => fold(data.keywords).includes(word)));
    if (!row.hidden) count++;
  }
  const sorted = state.sort === 'rank' ? rows : [...rows].sort((a,b) => {
    const left = a.dataset.date, right = b.dataset.date;
    if (!left || !right) return Number(Boolean(right)) - Number(Boolean(left));
    return state.sort === 'newest' ? right.localeCompare(left) : left.localeCompare(right);
  });
  sorted.forEach((row, index) => {
    if (table.rows[index] !== row) table.insertBefore(row,table.rows[index] ?? null);
  });
  headers[0].removeAttribute('aria-sort');
  headers[4].removeAttribute('aria-sort');
  headers[state.sort === 'rank' ? 0 : 4].setAttribute('aria-sort',state.sort === 'newest' ? 'descending' : 'ascending');
  counter.value = counter.dataset.template.replace('{n}',count).replace('{total}',rows.length);
  empty.hidden = count > 0;
  reset.hidden = !Object.entries(state).some(([name,value]) => defaults[name] !== value);
  setLanguageLink();
}

// The distribution, stage shortcuts and score menu always describe the current scope.
function updateSummary() {
  const reviewed = rows.filter(row => row.dataset.rank);
  const counts = tierLinks.map(link => reviewed.filter(row => row.dataset.tier === link.dataset.tierLink).length);
  const max = Math.max(1, ...counts);
  document.querySelector('.arena-distribution strong').textContent = reviewed.length;
  tierLinks.forEach((link,i) => {
    const n = counts[i], bar = link.querySelector('.arena-bar');
    bar.style.setProperty('--bar', 100 * n / max + '%');
    bar.toggleAttribute('data-largest', n === max);
    bar.querySelector('b').textContent = n;
    link.setAttribute('aria-label', tierName(i+1) + ' · ' + papers(n));
  });
  for (const link of phaseLinks) {
    const count = rows.filter(row => row.dataset.phase === link.dataset.phaseLink).length;
    link.hidden = count === 0;
    link.querySelector('b').textContent = papers(count);
  }
  const scores = [...new Set(reviewed.map(row => Number(row.dataset.score)).filter(Number.isFinite))];
  form.elements.score.querySelectorAll('optgroup')[1].replaceChildren(
    ...scores.sort((a,b)=>b-a).map(n=>new Option(scoreText(n),String(n))),
  );
}

function anonymousRow(entry) {
  const {id, rank, score, tier, phaseId} = entry;
  if (!/^tbd-\d+$/.test(id) || !Number.isInteger(tier) || tier < 1 || tier > 6 ||
      (score !== null && !Number.isFinite(score)) || (phaseId && !phaseLabels.has(phaseId)))
    throw new Error('Invalid review');
  const row = document.createElement('tr');
  row.id = 'entry-' + id;
  Object.assign(row.dataset, {
    arenaRow:'', scope:'anonymous', phase:phaseId ?? '', score:score ?? 'qualitative',
    rank, tier, date:'', keywords:'TBD',
  });
  const cell = (name, value = '') => {
    const node = document.createElement(name === 'work' ? 'th' : 'td');
    node.className = 'arena-' + name;
    node.textContent = value;
    row.append(node);
    return node;
  };
  cell('rank',rank);
  const work = cell('work','TBD');
  work.scope = 'row';
  if (phaseId) {
    const link = document.createElement('a');
    link.className = 'arena-phase-link';
    link.href = document.querySelector('.arena-journey a').href.split('#')[0] + '#' + phaseId;
    link.textContent = phaseLabels.get(phaseId);
    work.append(link);
  }
  const value = document.createElement(score === null ? 'span' : 'strong');
  value.textContent = score === null ? t('定性评价','Qualitative') : scoreText(score);
  cell('score').append(value);
  const badge = document.createElement('span');
  badge.dataset.band = tier;
  badge.textContent = tierName(tier);
  cell('tier').append(badge);
  const date = document.createElement('span');
  date.textContent = t('日期待公开','Date pending');
  cell('date').append(date);
  return row;
}

// Use text nodes only. Decryption never provides markup, URLs or executable code.
function combine(entries) {
  const byId = new Map(publicRows.map(row => [row.id.slice(6),row]));
  const ranks = new Map();
  const seen = new Set();
  const combined = entries.map(entry => {
    if (seen.has(entry.id) || !Number.isInteger(entry.rank) || entry.rank <= 0) throw new Error('Invalid archive');
    seen.add(entry.id);
    const row = byId.get(entry.id);
    if (!row) return anonymousRow(entry);
    if (String(entry.score ?? 'qualitative') !== row.dataset.score || String(entry.tier) !== row.dataset.tier)
      throw new Error('Stale archive');
    ranks.set(row, String(entry.rank));
    return row;
  });
  for (const row of publicRows) {
    if (!originalRanks.get(row)) combined.push(row);
    else if (!ranks.has(row)) throw new Error('Incomplete archive');
  }
  return { combined, ranks, privateRows: combined.filter(row => row.dataset.scope === 'anonymous') };
}

function choose(next) {
  if (next !== 'public' && !unlocked) return;
  scope = next;
  const locked = scope === 'public';
  if (locked) unlocked = undefined;
  rows = locked ? publicRows : scope === 'all' ? unlocked.combined : unlocked.privateRows;
  for (const [row, rank] of (locked ? originalRanks : unlocked.ranks)) {
    row.dataset.rank = rank;
    row.querySelector('.arena-rank').textContent = rank || '—';
  }
  table.replaceChildren(...rows);
  for (const button of scopeButtons)
    button.setAttribute('aria-pressed', String(scope === button.dataset.scopeSwitch));
  privateButton.querySelector('svg').toggleAttribute('hidden', !locked);
  privateButton.querySelector('b').hidden = locked;
  privateButton.querySelector('b').textContent = locked ? '' : unlocked.privateRows.length;
  if (locked) privateButton.setAttribute('aria-haspopup','dialog');
  else privateButton.removeAttribute('aria-haspopup');
  allButton.hidden = relock.hidden = locked;
  allButton.querySelector('b').textContent = locked ? '' : unlocked.combined.length;
  guide.textContent = locked ? publicGuide : guide.dataset.open;
  updateSummary();
  restoreFields(new URLSearchParams());
}

function restoreFields(params) {
  form.elements.q.value = (params.get('q') ?? '').slice(0,160);
  for (const name of ['score','tier','phase','sort']) {
    const select = form.elements[name], value = params.get(name);
    select.value = [...select.options].some(option => option.value === value) ? value : defaults[name];
  }
}

function sync(replace = false) {
  const url = new URL(location.href);
  for (const [name,value] of new FormData(form)) {
    if (scope !== 'public' || value === defaults[name]) url.searchParams.delete(name);
    else url.searchParams.set(name,value);
  }
  url.searchParams.delete('scope');
  if (url.hash.startsWith('#entry-') || scope !== 'public') url.hash = 'leaderboard';
  if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState'](null,'',url);
  display();
}

function focusRow(id) {
  const row = document.getElementById(id);
  if (!row?.hasAttribute('data-arena-row') || row.hidden) return;
  requestAnimationFrame(() => row.scrollIntoView({block:'start',behavior:'instant'}));
}

function hideDialog() {
  request?.abort();
  request = pending = undefined;
  code.value = status.textContent = '';
  code.removeAttribute('aria-invalid');
  code.disabled = submit.disabled = false;
  dialog.close();
}

function askForAccess(next = 'unreleased', url) {
  if (dialog.open) return;
  pending = { next, url };
  code.value = status.textContent = '';
  dialog.showModal();
  code.focus({preventScroll:true});
}

function restore() {
  const url = new URL(location.href);
  const id = url.hash.slice(1);
  const requested = url.searchParams.get('scope');
  const privateLink = /^entry-tbd-\d+$/.test(id) && !publicRows.some(row => row.id === id);
  const guarded = privateLink || ['all','unreleased','anonymous'].includes(requested);
  if (id === 'rubric') rubric.open = true;
  if (guarded) {
    const target = requested === 'all' ? 'all' : 'unreleased';
    const clean = new URL(location.pathname,location.origin);
    clean.hash = 'leaderboard';
    history.replaceState(null,'',clean);
    if (!unlocked) {
      restoreFields(clean.searchParams);
      display();
      askForAccess(target,url);
      return;
    }
    choose(target);
  } else if (unlocked && !['rubric','top'].includes(id)) {
    choose('public');
  }
  if (scope === 'public' || guarded) restoreFields(url.searchParams);
  display();
  focusRow(id);
}

function lock() {
  if (dialog.open) hideDialog();
  choose('public');
  sync(true);
  publicButton.focus({ preventScroll:true });
}

for (const cancel of dialog.querySelectorAll('[data-cancel]')) cancel.addEventListener('click',hideDialog);
dialog.addEventListener('cancel',event => { event.preventDefault(); hideDialog(); });
code.addEventListener('input',() => {
  code.removeAttribute('aria-invalid');
  status.textContent = '';
});
dialog.querySelector('form').addEventListener('submit',async event => {
  event.preventDefault();
  if (!pending || request) return;
  if (!/^[0-9]{6}$/.test(code.value)) {
    code.setAttribute('aria-invalid','true');
    status.textContent = t('请输入完整的六位数字。','Enter all six digits.');
    code.focus();
    return;
  }
  const attempt = request = new AbortController();
  const passcode = code.value;
  code.value = '';
  code.disabled = submit.disabled = true;
  status.textContent = t('正在解锁…','Unlocking…');
  try {
    const response = await fetch(dialog.dataset.archive, {
      credentials:'omit', cache:'no-store', signal:attempt.signal, mode:'same-origin', redirect:'error',
    });
    if (!response.ok) throw new Error('Unavailable');
    const entries = await openArena(await response.json(),passcode);
    if (request !== attempt || !dialog.open) return;
    const { next, url } = pending;
    unlocked = combine(entries);
    choose(next);
    if (url) restoreFields(url.searchParams);
    sync(true);
    hideDialog();
    (scope === 'all' ? allButton : privateButton).focus({preventScroll:true});
    if (url && document.getElementById(url.hash.slice(1))?.matches('[data-arena-row]'))
      focusRow(url.hash.slice(1));
    else document.getElementById('leaderboard').scrollIntoView({block:'start',behavior:'instant'});
  } catch (error) {
    if (request !== attempt) return;
    request = undefined;
    code.disabled = submit.disabled = false;
    const incorrect = error.name === 'OperationError';
    if (incorrect) code.setAttribute('aria-invalid','true');
    status.textContent = incorrect ? t('密码不正确，请重试。','Incorrect passcode. Please try again.')
      : t('暂时无法解锁，请检查网络后重试。','Unable to unlock. Check your connection and try again.');
    code.focus();
  }
});

publicButton.addEventListener('click', () => { if (unlocked) lock(); });
relock.addEventListener('click', lock);
privateButton.addEventListener('click', () => {
  if (!unlocked) return askForAccess();
  if (scope !== 'unreleased') { choose('unreleased'); sync(true); }
});
allButton.addEventListener('click', () => {
  if (unlocked && scope !== 'all') { choose('all'); sync(true); }
});
for (const link of [...phaseLinks,...tierLinks]) link.addEventListener('click',event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  restoreFields(new URL(link.href).searchParams);
  if (location.hash !== '#leaderboard') history.replaceState(null,'','#leaderboard');
  sync();
  document.getElementById('leaderboard').scrollIntoView({block:'start'});
});
form.addEventListener('submit', event => { event.preventDefault(); sync(true); });
form.elements.q.addEventListener('input',() => sync(true));
form.addEventListener('change',event => { if (event.target.name !== 'q') sync(); });
form.addEventListener('reset',event => {
  event.preventDefault();
  restoreFields(new URLSearchParams());
  sync();
  form.elements.q.focus();
});
document.querySelector('.arena-stamp a[href="#rubric"]').addEventListener('click', () => { rubric.open = true; });
addEventListener('popstate', restore);
addEventListener('hashchange', restore);
// Remove decrypted nodes before a page can enter the back/forward cache.
addEventListener('pagehide', () => {
  hideDialog();
  if (unlocked) { choose('public'); display(); }
});
form.hidden = false;
restore();
