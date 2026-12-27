import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { projectRoot } from '../scripts/build.mjs';
import { loadContent, escapeHtml, validateContent } from '../src/content.mjs';
import { renderPage } from '../src/render.mjs';
import { researchArt } from '../src/research-art.mjs';
import { matchesPaper } from '../src/filter.mjs';

const content = await loadContent(projectRoot);
const { profile, publications, projects } = content;
const assets = {
  css: 'site.css', js: 'site.js', homeCss: 'home.css', homeJs: 'home.js',
  illustrations: Object.fromEntries(Object.keys(researchArt).map(id => [id, id + '.svg'])),
};
const page = (locale, index) => renderPage({ ...content, locale, index, basePath: '/preview', assets });

test('stage names, timeline anchors, news and Arena links agree across languages', () => {
  const stages = profile.researchPhases;
  assert.deepEqual(stages.map(({ id, name }) => [id, name]), [['stage-2', 'Stage 2'], ['stage-1', 'Stage 1']]);
  for (const locale of ['en', 'zh']) {
    const home = page(locale), board = page(locale, 'paper-arena');
    assert.match(home, /class="hero-phase"[^>]*>\s*<strong>Stage 2<\/strong>/);
    assert.match(home, /id="news-list"[\s\S]*?href="#stage-2"/);
    for (const { id, name } of stages) {
      assert.ok(home.includes(`id="${id}" class="journey-phase`));
      assert.ok(board.includes(`<option value="${id}">${name}</option>`));
      const visible = content.arena.rows.some(row => row.work && row.phase?.id === id);
      assert.equal(board.includes(`/${locale === 'zh' ? 'zh/' : ''}#${id}"`), visible);
    }
    assert.doesNotMatch(home + board, /primarch|\bterra\b|phase ii?\b/i);
  }
});

test('the introduction and Stage 2 describe open questions and News points to the public board', () => {
  const current = profile.researchPhases[0];
  const [update, stage] = profile.news;
  assert.equal(update.destination, 'paper-arena');
  assert.equal(stage.phaseId, current.id);
  for (const locale of ['en','zh']) {
    const { description, heroIntro, aboutLead } = profile.locales[locale];
    assert.match(current.headline[locale], locale === 'en' ? /research gaps/i : /填补研究空白/);
    assert.doesNotMatch([description, heroIntro, aboutLead, current.description[locale], stage.text[locale]].join(' '),
      /数学|算法|algorithm|mathematical|theoretical guarantees/i);
    assert.match(update.text[locale], locale === 'en' ? /preprints.+six-digit passcode/i : /预印本.+六位密码/);
    const home = page(locale);
    assert.ok(home.includes(escapeHtml(update.text[locale])));
    assert.ok(home.includes(escapeHtml(current.headline[locale])));
  }
});

test('About contains the biography and research interests without a verse panel', () => {
  assert.ok(!Object.hasOwn(profile, 'poem'));
  for (const locale of ['en', 'zh']) {
    const html = page(locale);
    const about = html.slice(html.indexOf('id="about-me"'), html.indexOf('id="experience"'));
    assert.doesNotMatch(html, /about-poem|id="poem"|<blockquote/);
    assert.ok(about.includes(escapeHtml(profile.locales[locale].aboutLead)));
    for (const interest of profile.locales[locale].research) assert.ok(about.includes(escapeHtml(interest.title)));
  }
});

test('the bilingual homepage takes readers from the current phase to released work, the timeline and the library', () => {
  for (const locale of ['zh', 'en']) {
    const html = page(locale);
    const copy = profile.locales[locale];
    const order = ['hero-title', 'selected-research', 'recent-research', 'research-journey', 'news', 'publications', 'about-me', 'experience', 'contact'];
    const positions = order.map(id => html.indexOf(`id="${id}"`));
    assert.ok(positions.every((pos, i) => pos >= 0 && (!i || pos > positions[i-1])));
    assert.ok(html.includes(`<h1 id="hero-title">${escapeHtml(profile.name)}</h1>`));
    for (const line of copy.heroStatement) assert.ok(html.includes(escapeHtml(line)));
    assert.match(html, /class="hero-landscape" aria-hidden="true"/);
    assert.ok(html.includes(escapeHtml(copy.heroIntro)));
    for (const profileURL of [profile.scholar, profile.github, profile.huggingFace])
      assert.ok(html.slice(positions[0], positions[1]).includes(escapeHtml(profileURL)));
    assert.match(html, /<details class="resources-nav" data-resources>/);
    assert.match(html, /class="hero-phase" href="#research-journey"/);
    const cards = html.slice(positions[1], positions[2]).split('<article class="selected-item">').slice(1);
    assert.equal(cards.length, profile.featured.length);
    profile.featured.forEach((id, i) => {
      const { title, question } = copy.highlights[id];
      assert.ok(cards[i].includes(escapeHtml(title)));
      const renderedQuestion = cards[i].match(/<p>([\s\S]*?)<\/p>/)[1];
      assert.equal(renderedQuestion.replaceAll('<wbr>', ''), escapeHtml(question));
      if (locale === 'en') assert.ok(!renderedQuestion.includes('<wbr>'));
      for (const url of [`/research/${id}/`, '/technical-reports/', 'https://github.com/', '/paper-arena/#entry-'])
        assert.ok(cards[i].includes(url));
      assert.ok(cards[i].includes(`/preview/assets/${assets.illustrations[id]}`));
    });
    assert.match(html, /paper-arena\/#leaderboard"/);
    assert.doesNotMatch(html, /scope=all|#entry-tbd-/);
    assert.equal((html.match(/<details class="paper-shelf" open>/g) || []).length, 3);
  }
});

test('short project names are searchable in both languages and map to the associated public paper', () => {
  for (const locale of ['en', 'zh']) {
    const records = [...page(locale).matchAll(/id="paper-([^"]+)" data-publication[^>]*data-search="([^"]+)"/g)];
    assert.equal(records.length, publications.length);
    for (const id of profile.featured) {
      const paper = projects.find(project => project.id === id).publication;
      for (const copy of Object.values(profile.locales)) {
        const hits = records.filter(([, , search]) => matchesPaper({ search }, { query: copy.highlights[id].title }));
        assert.deepEqual(hits.map(([, id]) => id), [paper.id]);
      }
    }
  }
});

test('incomplete project highlights and unsupported news destinations fail validation', () => {
  const incomplete = structuredClone(profile);
  delete incomplete.locales.zh.highlights[profile.featured[0]];
  assert.throws(() => validateContent(incomplete, publications, projects), /bilingual project highlight/);
  const invalid = structuredClone(profile);
  invalid.news[0].destination = 'unknown';
  assert.throws(() => validateContent(invalid, publications, projects), /news destination/);
});

test('only the homepages load the homepage resources and illustrative plates', async () => {
  const built = path => readFile(new URL('dist/' + path + 'index.html', projectRoot), 'utf8');
  for (const prefix of ['', 'zh/']) {
    const home = await built(prefix);
    assert.match(home, /assets\/home\.[a-f0-9]+\.css/);
    assert.match(home, /assets\/home\.[a-f0-9]+\.js/);
    assert.equal(new Set(home.match(/assets\/plate\.[a-f0-9]+\.svg/g)).size, 3);
    const hints = [...home.matchAll(/rel="modulepreload" href="[^"]*\/assets\/(\w+)\.[a-f0-9]+\.js"/g)];
    assert.deepEqual(hints.map(match => match[1]).sort(), ['experience', 'filter', 'visitors']);
    assert.doesNotMatch(home, /assets\/arena\.[a-f0-9]+\.js/);
    for (const route of ['paper-arena/', 'research/', 'technical-reports/', 'open-source/']) {
      assert.doesNotMatch(await built(prefix + route), /assets\/(home|plate|filter)\.[a-f0-9]+\.|data-landscape|summit-(day|night)/);
    }
  }
});

test('the first paint preloads just the responsive scene used by homepage CSS, including on a subpath', async () => {
  const home = page('en');
  const [, prefix, boot] = home.match(/<script data-landscape="([^"]+)">([\s\S]*?)<\/script>/);
  const css = await readFile(new URL('src/home.css', projectRoot), 'utf8');
  for (const preference of ['light', 'dark', 'denied']) {
    for (const narrow of [true, false]) {
      const links = [], dataset = {};
      let ready;
      runInNewContext(boot, {
        localStorage: { getItem(key) {
          assert.equal(key, 'wd-theme');
          if (preference === 'denied') throw new Error('Storage disabled');
          return preference;
        } },
        matchMedia(query) {
          assert.ok(css.includes('@media ' + query));
          return { matches: narrow };
        },
        document: {
          documentElement: { dataset }, currentScript: { dataset: { landscape: prefix } },
          addEventListener(event, fn) { assert.equal(event, 'DOMContentLoaded'); ready = fn; },
          createElement: tag => ({ tag }), head: { append: link => links.push(link) },
        },
      });
      const dark = preference === 'dark';
      assert.equal(dataset.theme === 'dark', dark);
      assert.equal(dataset.starting, '');
      ready();
      assert.ok(!Object.hasOwn(dataset, 'starting'));
      const file = `summit-${dark ? 'night' : 'day'}${narrow ? '-small' : ''}.webp`;
      assert.deepEqual(links, [{
        tag: 'link', rel: 'preload', as: 'image', fetchPriority: 'high', href: '/preview/assets/' + file,
      }]);
      assert.ok(css.includes(`url('${file}')`));
      const bytes = await readFile(new URL('dist/assets/' + file, projectRoot));
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    }
  }
});

test('research links share localized previews and a resilient theme switch', async () => {
  for (const locale of ['zh','en']) {
    const file = locale === 'zh' ? 'social-card.zh' : 'social-card';
    const copy = profile.locales[locale];
    for (const index of [undefined, 'research', 'paper-arena', 'technical-reports', 'open-source', 'open-research']) {
      const html = page(locale, index);
      assert.ok(html.includes(`property="og:image" content="${profile.url}/preview/assets/${file}.png"`));
      assert.ok(html.includes(escapeHtml(copy.heroStatement.join(locale === 'zh' ? '' : ' '))));
      assert.match(html, /<button[^>]+data-theme-toggle aria-label="[^"]+" aria-pressed="false"[^>]* hidden>/);
    }
    const png = await readFile(new URL('dist/assets/' + file + '.png', projectRoot));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200,630]);
    const schema = JSON.parse(page(locale).match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
    assert.deepEqual(schema.mainEntity.knowsAbout, copy.research.map(interest => interest.title));
  }
});

test('Arena phase shortcuts count only rows belonging to the displayed phase', () => {
  for (const locale of ['en','zh']) {
    const board = page(locale, 'paper-arena');
    for (const { id, name } of profile.researchPhases) {
      const count = content.arena.rows.filter(row => row.phase?.id === id).length;
      const label = locale === 'zh' ? `${count} 篇` : `${count} papers`;
      assert.ok(board.includes(`href="?phase=${id}#leaderboard"${count ? '' : ' hidden'}>${name} <b>${label}</b>`));
    }
    assert.match(board, /data-scope-switch="public" aria-pressed="true"/);
    assert.match(board, /data-scope-switch="unreleased" aria-pressed="false" aria-haspopup="dialog"/);
    assert.match(board, /data-scope-switch="all" aria-pressed="false" hidden/);
    assert.match(board, /<dialog class="arena-access"/);
    assert.match(board, /<input id="arena-passcode" type="password" inputmode="numeric"/);
    assert.match(board, /maxlength="6" minlength="6"/);
  }
});
