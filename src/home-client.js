import { matchesPaper, readFilterState, writeFilterState } from './filter.mjs';
import { updateLanguageLink } from './client.js';

const news = document.querySelector('[data-news]');
if (news) {
  const entries = [...news.querySelectorAll('[data-news-item]')];
  const buttons = [...news.querySelectorAll('[data-news-filter]')];
  const toggle = news.querySelector('[data-news-toggle]');
  const count = news.querySelector('[data-news-count]');
  const list = news.querySelector('.news-timeline');
  const years = buttons.map(button => button.dataset.newsFilter);
  const previewCount = 3;
  let year = 'all', expanded = false;

  function showNews({ updateUrl = true, animate = true } = {}) {
    const matches = entries.filter(item => year === 'all' || item.dataset.newsYear === year);
    const visible = new Set(expanded ? matches : matches.slice(0, previewCount));
    for (const item of entries) item.hidden = !visible.has(item);
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.dataset.newsFilter === year));
    toggle.hidden = matches.length <= previewCount;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.querySelector('span').textContent = expanded ? toggle.dataset.collapseLabel : toggle.dataset.expandLabel;
    count.textContent = count.dataset.template.replace('{count}', visible.size).replace('{total}', matches.length);
    list.scrollTop = 0;
    if (animate && document.documentElement.dataset.motion === 'on') {
      [...visible].forEach((item, index) => {
        item.getAnimations().forEach(animation => animation.cancel());
        item.animate?.([
          { opacity: .35, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 360, delay: index * 40, easing: 'cubic-bezier(.2,.65,.2,1)' });
      });
    }
    if (updateUrl) {
      try {
        const url = new URL(location.href);
        if (year === 'all') url.searchParams.delete('newsYear');
        else url.searchParams.set('newsYear', year);
        url.hash = 'news';
        history.replaceState(history.state, '', url);
      } catch { /* Local previews remain interactive. */ }
      updateLanguageLink();
    }
  }

  function restoreNews() {
    const requested = new URL(location.href).searchParams.get('newsYear');
    const restoredYear = years.includes(requested) ? requested : 'all';
    if (year !== restoredYear) expanded = false;
    year = restoredYear;
    showNews({ updateUrl: false, animate: false });
  }
  for (const button of buttons) button.addEventListener('click', () => {
    year = button.dataset.newsFilter;
    expanded = false;
    showNews();
  });
  toggle.addEventListener('click', () => {
    expanded = !expanded;
    showNews();
    if (!expanded && toggle.getBoundingClientRect().top < 0)
      news.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  window.addEventListener('popstate', restoreNews);
  restoreNews();
  news.querySelector('[data-news-tools]').hidden = false;
}

const searchInput = document.querySelector('#publication-search');
if (searchInput) {
  const topicInput = document.querySelector('#publication-topic');
  const clearButton = document.querySelector('[data-clear-search]');
  const yearButtons = [...document.querySelectorAll('[data-year-filter]')];
  const yearGroups = [...document.querySelectorAll('[data-year-group]')];
  const publicationGroups = [...document.querySelectorAll('[data-publication-group]')];
  const resultCount = document.querySelector('[data-result-count]');
  const emptyState = document.querySelector('[data-empty-state]');
  const clearLibrary = document.querySelector('[data-clear-library]');
  const shelves = publicationGroups.map(group => group.querySelector('.paper-shelf'));
  const ei = document.querySelector('#ei-publications .paper-shelf');
  if (ei) ei.open = false;
  const records = [...document.querySelectorAll('[data-publication]')].map((element) => ({
    element,
    year: element.dataset.year,
    topics: element.dataset.topics.split(' '),
    search: element.dataset.search,
  }));
  const years = yearButtons.map((button) => button.dataset.yearFilter);
  const topics = [...topicInput.options].map((option) => option.value);
  let state = readFilterState(location.search, years, topics);
  let shelfState;

  function filter({ updateUrl = true, keepAnchor = false } = {}) {
    searchInput.value = state.query;
    topicInput.value = state.topic;
    clearButton.hidden = !state.query;
    for (const button of yearButtons)
      button.setAttribute('aria-pressed', String(button.dataset.yearFilter === state.year));
    const filtering = Boolean(state.query.trim()) || state.year !== 'all' || state.topic !== 'all';
    // Temporarily reveal matches without changing the reader's choice of open groups.
    if (filtering && !shelfState) shelfState = shelves.map(shelf => shelf.open);
    if (!filtering && shelfState) {
      shelves.forEach((shelf, index) => { shelf.open = shelfState[index]; });
      shelfState = undefined;
    }
    clearLibrary.hidden = !filtering;
    let count = 0;
    for (const paper of records) {
      const visible = matchesPaper(paper, state);
      paper.element.hidden = !visible;
      if (visible) count++;
    }
    for (const group of yearGroups) {
      const count = [...group.querySelectorAll('[data-publication]')].filter(element => !element.hidden).length;
      group.hidden = count === 0;
      group.querySelector('[data-year-count]').textContent = count;
    }
    for (const group of publicationGroups) {
      const count = [...group.querySelectorAll('[data-publication]')].filter(element => !element.hidden).length;
      group.hidden = count === 0;
      if (filtering && count) group.querySelector('.paper-shelf').open = true;
      const label = group.querySelector('[data-group-count]');
      label.textContent = count === 1 ? label.dataset.single : label.dataset.template.replace('{count}', count);
    }
    resultCount.textContent = resultCount.dataset.template
      .replace('{count}', count)
      .replace('{total}', records.length);
    emptyState.hidden = count !== 0;
    if (updateUrl) {
      try {
        const url = writeFilterState(location.href, state);
        if (!keepAnchor) url.hash = 'publications';
        history.replaceState(history.state, '', url);
      } catch {
        /* Filters remain usable in file previews. */
      }
    }
    updateLanguageLink();
  }

  function reset(options) {
    state = { query: '', year: 'all', topic: 'all' };
    filter(options);
  }
  clearLibrary.addEventListener('click', () => {
    reset();
    searchInput.focus();
  });
  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    filter();
  });
  clearButton.addEventListener('click', () => {
    state.query = '';
    filter();
    searchInput.focus();
  });
  topicInput.addEventListener('change', () => {
    state.topic = topicInput.value;
    filter();
  });
  for (const button of yearButtons)
    button.addEventListener('click', () => {
      state.year = button.dataset.yearFilter;
      filter();
    });
  document.querySelector('[data-reset-filters]').addEventListener('click', () => {
    reset();
    searchInput.focus();
  });
  function revealLinkedPaper() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    if (target.matches('#skills, #recent-research')) {
      target.open = true;
      return;
    }
    if (!target.closest('#publication-list')) return;
    const shelf = target.closest('.paper-shelf') ?? target.querySelector('.paper-shelf');
    const citation = target.closest('.citation-details');
    const wasHidden = target.closest('[hidden]') || (shelf && !shelf.open) || (citation && !citation.open);
    if (target.closest('[hidden]')) reset({ keepAnchor: true });
    if (shelf) shelf.open = true;
    if (citation) citation.open = true;
    if (wasHidden) target.scrollIntoView({block:'start', behavior:'instant'});
  }
  for (const link of document.querySelectorAll('[data-featured], [data-paper-jump]'))
    link.addEventListener('click', event => {
      if (link.hash === location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
        revealLinkedPaper();
    });
  window.addEventListener('popstate', () => {
    state = readFilterState(location.search, years, topics);
    filter({ updateUrl: false });
    revealLinkedPaper();
  });
  window.addEventListener('hashchange', revealLinkedPaper);
  filter({ updateUrl: false });
  revealLinkedPaper();
  document.querySelector('[data-filter-tools]').hidden = false;

  let closedForScreen;
  window.addEventListener('beforeprint', () => {
    if (closedForScreen) return;
    closedForScreen = [...shelves, ...document.querySelectorAll('#skills, .journey-outcomes')].filter(node => !node.open);
    for (const node of closedForScreen) node.open = true;
  });
  window.addEventListener('afterprint', () => {
    for (const node of closedForScreen ?? []) node.open = false;
    closedForScreen = undefined;
  });
}
