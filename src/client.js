import { initVisitorStats } from './visitors.mjs';
import { initExperience } from './experience.mjs';

// Keep bookmarked timeline anchors and Arena filters working after the rename.
const previousStages = new Map([['terra', 'stage-1'], ['primarch', 'stage-2']]);
function restoreStageLink() {
  const url = new URL(location.href);
  const board = document.querySelector('[data-arena-tools]');
  const stage = previousStages.get(url.searchParams.get('phase'));
  if (board && stage) url.searchParams.set('phase', stage);
  const anchor = url.hash.startsWith('#phase-') && previousStages.get(url.hash.slice(7));
  const target = anchor && document.getElementById(anchor);
  if (target) url.hash = anchor;
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant' }));
}
restoreStageLink();
window.addEventListener('hashchange', restoreStageLink);
window.addEventListener('popstate', restoreStageLink);

function followLegacyResearchAnchor() {
  const link = document.getElementById(location.hash.slice(1));
  if (!link?.hasAttribute('data-research-index')) return false;
  const destination = new URL(link.href);
  destination.search = location.search;
  location.replace(destination);
  return true;
}

if (!followLegacyResearchAnchor()) initVisitorStats();
window.addEventListener('hashchange', followLegacyResearchAnchor);
initExperience();

// The small head script applies a saved choice before styles or artwork load.
const themeToggle = document.querySelector('[data-theme-toggle]');
function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeToggle.setAttribute('aria-pressed', String(dark));
  document.querySelector('meta[name="theme-color"]').content = dark ? '#101922' : '#fcfbf7';
}
applyTheme(document.documentElement.dataset.theme === 'dark');
themeToggle.hidden = false;
themeToggle.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme !== 'dark');
  try { localStorage.setItem('wd-theme', document.documentElement.dataset.theme); }
  catch { /* The switch still works with storage disabled. */ }
});
window.addEventListener('storage', event => {
  if (event.key === 'wd-theme') applyTheme(event.newValue === 'dark');
});

const header = document.querySelector('[data-header]');
const menuButton = document.querySelector('[data-menu]');
const nav = document.querySelector('#main-nav');
const resources = nav.querySelector('[data-resources]');
const closeResources = () => { resources.open = false; };
const mobile = window.matchMedia('(max-width: 960px)');

function setMenu(open, restoreFocus = false) {
  if (!open) closeResources();
  header.toggleAttribute('data-menu-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  const label = open ? menuButton.dataset.closeLabel : menuButton.dataset.openLabel;
  menuButton.setAttribute('aria-label', label);
  menuButton.querySelector('.sr-only').textContent = label;
  if (open) (nav.querySelector(':scope > [aria-current]') || nav.querySelector('a')).focus();
  if (restoreFocus) menuButton.focus();
}

menuButton.addEventListener('click', () =>
  setMenu(menuButton.getAttribute('aria-expanded') !== 'true'),
);
nav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || !header.hasAttribute('data-menu-open')) return;
  setMenu(false);
  if (link.pathname !== location.pathname) return;
  const target = document.getElementById(link.hash.slice(1));
  if (target) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
});
document.addEventListener('click', (event) => {
  if (!resources.contains(event.target)) closeResources();
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (resources.open) {
    closeResources();
    resources.querySelector('summary').focus();
    return;
  }
  if (menuButton.getAttribute('aria-expanded') === 'true')
    setMenu(false, true);
});
header.addEventListener('focusout', () => {
  requestAnimationFrame(() => {
    if (!resources.contains(document.activeElement)) closeResources();
    if (!header.contains(document.activeElement)) setMenu(false);
  });
});
mobile.addEventListener('change', () => {
  setMenu(false);
});
header.setAttribute('data-enhanced', '');
menuButton.hidden = false;

// Scroll work is bounded to the navigation targets and one animation frame.
const navigationGroups = ['[data-nav]', '[data-report-contents] a'].map((selector) =>
  [...document.querySelectorAll(selector)]
    .filter((link) => link.pathname === location.pathname)
    .map((link) => [link, document.getElementById(link.hash.slice(1))])
    .filter(([, section]) => section),
);
let scrollPending = false;
function updateNavigation() {
  const offset = header.offsetHeight + 90;
  const reachedEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
  for (const group of navigationGroups) {
    let active;
    for (const [, section] of group) {
      if (section.getBoundingClientRect().top <= offset || (reachedEnd && section.id === 'contact'))
        active = section;
    }
    for (const [link, section] of group) {
      if (section === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  scrollPending = false;
}
window.addEventListener(
  'scroll',
  () => {
    if (!scrollPending) {
      scrollPending = true;
      requestAnimationFrame(updateNavigation);
    }
  },
  { passive: true },
);
window.addEventListener('resize', updateNavigation, { passive: true });
window.addEventListener('hashchange', updateNavigation);
updateNavigation();

const languageLink = document.querySelector('[data-language]');
const languagePath = languageLink.getAttribute('href');
export function updateLanguageLink() {
  const next = new URL(languagePath, location.origin);
  next.search = location.search;
  next.hash = location.hash;
  languageLink.href = next.href;
}
window.addEventListener('hashchange', updateLanguageLink);
window.addEventListener('popstate', updateLanguageLink);
updateLanguageLink();

const toast = document.querySelector('[data-toast]');
let toastTimeout;
function notify(message) {
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.setAttribute('data-visible', '');
  toastTimeout = setTimeout(() => toast.removeAttribute('data-visible'), 4000);
}

const copyDialog = document.querySelector('[data-copy-dialog]');
const fallbackText = copyDialog.querySelector('textarea');
for (const button of document.querySelectorAll('[data-close-copy]'))
  button.addEventListener('click', () => copyDialog.close());
copyDialog.addEventListener('click', (event) => {
  if (event.target === copyDialog) {
    const rect = copyDialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      copyDialog.close();
  }
});

for (const button of document.querySelectorAll('[data-copy]')) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    const text = document.getElementById(button.dataset.copy)?.textContent?.trim();
    if (!text) return;
    button.disabled = true;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
      notify(document.body.dataset.copySuccess);
    } catch {
      fallbackText.value = text;
      copyDialog.showModal();
      fallbackText.focus();
      fallbackText.select();
    } finally {
      button.disabled = false;
    }
  });
}

for (const button of document.querySelectorAll('[data-print]')) {
  button.hidden = false;
  button.addEventListener('click', () => window.print());
}

const catalogTools = document.querySelector('[data-catalog-tools]');
if (catalogTools) {
  const list = document.querySelector('[data-report-list]');
  const fields = Array.from(catalogTools.querySelectorAll('[name]'));
  const panel = catalogTools.querySelector('#report-filters');
  const toggle = catalogTools.querySelector('[data-filter-toggle]');
  const reset = catalogTools.querySelector('[type="reset"]');
  const counter = catalogTools.querySelector('[data-catalog-count]');
  const fold = value => value.normalize('NFKC').toLowerCase().replace(/[–—]/g, '-');
  const defaultValue = field => field.options?.[0]?.value ?? '';
  const isChanged = field => field.value !== defaultValue(field);
  const sections = Array.from(list.querySelectorAll(':scope > section'), section => {
    const axis = section.hasAttribute('data-tier') ? 'tier' : 'collection';
    return { section, axis, key: section.dataset[axis], body: section.querySelector('[data-group-entries]') };
  });
  const documents = Array.from(list.querySelectorAll('[data-doc]'), element => ({
    element, tier: element.dataset.reportTier, collection: element.closest('[data-collection]').dataset.collection,
    keywords: fold(element.dataset.keywords),
  }));
  // The static list puts each historic fragment on its first report. With
  // grouping available, that same fragment can lead to the whole category.
  for (const { section, axis, key } of sections) {
    if (axis !== 'tier') continue;
    const anchor = document.getElementById('group-' + key);
    if (anchor) {
      section.id = anchor.id;
      anchor.removeAttribute('id');
    }
  }

  function expandFilters(expanded) {
    panel.hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
  }

  function display() {
    const { q, group, tier, venue, type, sort } = Object.fromEntries(new FormData(catalogTools));
    const words = fold(q.trim()).split(/\s+/).filter(Boolean);
    let count = 0;
    for (const doc of documents) {
      const { element } = doc;
      element.hidden = Boolean((tier && tier !== doc.tier) || (venue && venue !== element.dataset.venue) ||
        (type && type !== element.dataset.kind) || !words.every(word => doc.keywords.includes(word)));
      if (!element.hidden) count++;
    }
    const ordered = sort === 'directory' ? documents : [...documents].sort((a,b) =>
      b.element.dataset[sort].localeCompare(a.element.dataset[sort]) || a.element.dataset.doc.localeCompare(b.element.dataset.doc));
    for (const { section, axis, key, body } of sections) {
      const members = axis === group ? ordered.filter(doc => doc[axis] === key) : [];
      section.hidden = !members.some(doc => !doc.element.hidden);
      members.forEach(({ element }, position) => {
        if (body.children[position] !== element) body.insertBefore(element, body.children[position] ?? null);
      });
    }
    const countLabel = count === documents.length ? counter.dataset.total : counter.dataset.template;
    counter.value = countLabel.replace('{n}', count).replace('{total}', documents.length);
    document.querySelector('[data-catalog-empty]').hidden = count !== 0;
    reset.hidden = !fields.some(isChanged);
    const advanced = Array.from(panel.querySelectorAll('select')).filter(isChanged).length;
    toggle.querySelector('[data-filter-count]').textContent = advanced ? ' (' + advanced + ')' : '';
    return advanced;
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    for (const field of fields) {
      const value = params.get(field.name);
      if (field.name === 'q') field.value = (value ?? '').slice(0,180);
      else field.value = [...field.options].some(option => option.value === value) ? value : defaultValue(field);
    }
    const fragment = document.getElementById(location.hash.slice(1));
    if (!params.has('group') && fragment?.hasAttribute('data-tier'))
      catalogTools.elements.group.value = 'tier';
    expandFilters(display() > 0);
    updateLanguageLink();
    if (fragment && list.contains(fragment) && !fragment.hidden)
      requestAnimationFrame(() => fragment.scrollIntoView({ block: 'start', behavior: 'instant' }));
  }

  function sync(replace = false) {
    const url = new URL(location.href);
    for (const field of fields) {
      if (isChanged(field)) url.searchParams.set(field.name,field.value);
      else url.searchParams.delete(field.name);
    }
    if (url.hash && list.contains(document.getElementById(url.hash.slice(1)))) url.hash = '';
    if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState'](null,'',url);
    display();
    updateLanguageLink();
  }
  toggle.addEventListener('click', () => expandFilters(panel.hidden));
  catalogTools.elements.q.addEventListener('input', () => sync(true));
  catalogTools.addEventListener('change', event => { if (event.target.tagName === 'SELECT') sync(); });
  catalogTools.addEventListener('submit', event => { event.preventDefault(); sync(true); });
  catalogTools.addEventListener('reset', event => {
    event.preventDefault();
    for (const field of fields) field.value = defaultValue(field);
    expandFilters(false);
    sync();
    catalogTools.elements.q.focus();
  });
  addEventListener('popstate', restore);
  addEventListener('hashchange', restore);
  restore();
  catalogTools.hidden = false;
}
