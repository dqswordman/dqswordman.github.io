import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { projectRoot } from '../scripts/build.mjs';
import { loadContent, escapeHtml, researchIndexPath } from '../src/content.mjs';
import { resolveArena } from '../src/arena-model.mjs';
import { arenaMark } from '../src/arena.mjs';
import { renderPage } from '../src/render.mjs';

const content = await loadContent(projectRoot);
const spec = JSON.parse(await readFile(new URL('content/paper-arena.json', projectRoot),'utf8'));
const assets = { css: 'site.css', js: 'site.js', arenaCss: 'arena.css', arenaJs: 'arena.js' };

test('the December review preserves the public matches, anonymous scores and six-tier distribution', () => {
  assert.equal(spec.snapshotDate, '2026-12-12');
  assert.equal(spec.rubricDate, '2026-11-26');
  assert.equal(spec.reviews.length, 23);
  const reviewed = content.arena.rows.filter(r => r.rank !== null);
  assert.deepEqual(spec.tiers.map(b => reviewed.filter(r => r.tier === b.tier).length), [2,11,6,3,1,0]);
  assert.deepEqual(reviewed.filter(r => r.work).map(r => r.rank), [7,9,10,20,21,22,23]);
  assert.equal(reviewed[0].work, undefined);
  assert.equal(reviewed[0].score, 9);
  assert.deepEqual(reviewed.filter(r => r.phase?.id === 'primarch').map(r => [r.id, r.score]), [['tbd-23',9],['tbd-22',9]]);
  assert.equal(reviewed.filter(r => r.phase?.id === 'terra').length, 21);
});

test('the bilingual journey stays independent of experience and exposes only released outcome links', () => {
  for (const locale of ['en','zh']) {
    const options = {...content, locale, basePath:'/preview', assets};
    const html = renderPage(options);
    const section = html.split('id="research-journey"')[1].split('</section>')[0];
    const parts = section.split('class="journey-phase');
    assert.equal(parts.length, 3);
    assert.match(parts[1], /Project Primarch/);
    assert.doesNotMatch(parts[1], /journey-outcomes/);
    assert.match(parts[2], /Project Terra/);
    const prefix = '/preview/' + (locale === 'zh' ? 'zh/' : '');
    assert.deepEqual([...parts[2].matchAll(/href="([^"]+\/research\/[^"]+)"/g)].map(m => m[1]),
      content.profile.featured.map(id => prefix + 'research/' + id + '/'));
    for (const [i,phase] of content.profile.researchPhases.entries()) {
      assert.ok(parts[i + 1].includes('href="' + prefix + 'paper-arena/?scope=all&amp;phase=' + phase.id + '#leaderboard"'));
    }
    assert.ok(html.includes('href="#research-journey"'));
    assert.ok(!section.includes('id="experience"') && !section.includes('id="education"'));
    const board = renderPage({...options,index:'paper-arena'});
    assert.ok(board.includes('href="' + prefix + '#research-journey"'));
    for (const row of board.match(/<tr id="entry-tbd-[\s\S]*?<\/tr>/g) ?? []) {
      assert.doesNotMatch(row, /<time /);
      const id = row.match(/id="entry-([^"]+)"/)[1];
      const phase = content.arena.rows.find(r => r.id === id).phase;
      assert.deepEqual([...row.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [prefix + '#phase-' + phase.id]);
      assert.match(row, /data-keywords="TBD"/);
    }
  }
});

test('the current Pair-ID revision has one score and ARC-CTRL keeps its project without a leaderboard entry', () => {
  assert.ok(content.projects.some(p => p.id === 'arc-ctrl'));
  assert.ok(!content.arena.byId.has('arc-ctrl'));
  assert.equal(content.arena.rows.filter(r => r.work?.id === 'pair-id').length, 1);
  const { rank, score, tier } = content.arena.byId.get('pair-id');
  assert.deepEqual([rank, score, tier], [7, 8.5, 2]);
});

test('both arenas and home badges resolve to the same scores including qualitative and pending works', () => {
  for (const locale of ['en','zh']) {
    const basePath = '/profile', route = researchIndexPath('paper-arena',locale,basePath);
    const options = { ...content, assets, basePath, locale };
    const board = renderPage({ ...options, index:'paper-arena' });
    const home = renderPage(options);
    assert.ok(board.includes('rel="canonical" href="'+content.profile.url+route+'"'));
    assert.ok(home.includes('href="'+route+'"'));
    for (const row of content.arena.rows) {
      const tr = board.split('id="entry-'+row.id+'"')[1].split('</tr>')[0];
      assert.ok(tr.includes('data-rank="'+(row.rank ?? '')+'"'));
      assert.ok(tr.includes('data-tier="'+(row.tier ?? '')+'"'));
      if (row.score !== null) assert.equal(Number(tr.match(/<strong>([^<]+)<\/strong>/)[1]),row.score);
      else assert.ok(tr.includes('data-score="'+(row.rank === null ? 'pending' : 'qualitative')+'"'));
      if (row.work) assert.ok(home.includes('href="'+route+'#entry-'+row.id+'"'));
      else assert.ok(tr.includes('>TBD<a class="arena-phase-link"') && tr.includes('data-keywords="TBD"'));
    }
    for (const band of spec.tiers) {
      const tier = locale === 'zh' ? `第 ${band.tier} 档` : `Tier ${band.tier}`;
      const score = band.range
        ? band.range.join('–') + (locale === 'zh' ? ' 分' : '')
        : (locale === 'zh' ? '定性评价' : 'Qualitative');
      assert.ok(board.includes(`<tr><th scope="row">${tier}</th><td>${score}</td><td>${escapeHtml(band.meaning[locale])}</td></tr>`));
    }
    assert.ok(!home.includes('src="/profile/assets/arena.js"'));
  }
});

test('releasing an anonymous title preserves its arena link and merges the public pending record', () => {
  const paper = { id:'example-work', title:'Example work', acceptedDate:'2026-09-10' };
  const reviews = [{id:'tbd-01',rank:1,tier:2,score:8}];
  const initial = resolveArena({...spec,reviews},[paper],[]);
  assert.equal(initial.rows.length,2);
  assert.equal(initial.byId.get(paper.id).rank,null);
  const linked = resolveArena({...spec,reviews:[{...reviews[0],workId:paper.id}]},[paper],[]);
  assert.equal(linked.rows.length,1);
  assert.equal(linked.byId.get(paper.id).rank,1);
  assert.ok(arenaMark(linked,paper.id,'zh','/preview').includes('/preview/zh/paper-arena/#entry-tbd-01'));
  const precise = resolveArena({...spec,reviews:[{...reviews[0],workId:paper.id,score:8.25}]},[paper],[]);
  assert.ok(arenaMark(precise,paper.id,'en','').includes('8.25'));
});

test('EI and open research records stay out of scores, pending rows and badges while source ranks survive', () => {
  const ei = content.publications.filter(paper => paper.group === 'ei');
  const reports = content.projects.filter(project => project.collection === 'open-research');
  const paper = content.publications.find(p => p.group === 'major');
  const source = [
    { id: ei[0].id, rank: 1, tier: 1, score: 9.5 },
    { id: 'tbd-02', workId: reports[0].id, rank: 2, tier: 2, score: 8.5 },
    { id: 'tbd-03', rank: 3, tier: 2, score: 8.0 },
    { id: paper.id, rank: 4, tier: 5, score: null },
  ];
  const arena = resolveArena({ ...spec, reviews: source }, content.publications, content.projects);
  assert.deepEqual(arena.reviews, source.slice(2));
  assert.deepEqual(arena.rows.filter(r => r.rank).map(r => [r.id,r.rank]), [['tbd-03',3],[paper.id,4]]);
  for (const locale of ['zh','en']) {
    const options = { ...content, arena, locale, assets };
    const board = renderPage({ ...options, index:'paper-arena' });
    const home = renderPage(options);
    assert.ok(!board.includes('id="entry-tbd-02"') && !board.includes('<option value="9.5">'));
    for (const {id} of [...ei, ...reports]) {
      assert.ok(!arena.byId.has(id) && !board.includes('id="entry-'+id+'"'));
      assert.ok(!home.includes('/paper-arena/#entry-'+id+'"'));
    }
    for (const {id} of ei) assert.ok(home.includes('id="paper-'+id+'"'));
    for (const {manuscriptPdf} of reports) assert.ok(home.includes('href="/'+manuscriptPdf+'"'));
  }
});

test('arena rejects unknown works, duplicate identities, altered rank sequences and numerical qualitative ratings', () => {
  const row = {id:'tbd-10',rank:1,score:7.5,tier:3};
  const rejects = reviews => assert.throws(() => resolveArena({...spec, reviews},content.publications,content.projects),/arena/);
  for (const changes of [{rank:3},{tier:2},{tier:5},{score:null},{id:'unknown-work'},{workId:'unknown-work'},{notes:'private'},{title:'draft'},{phaseId:'unknown-phase'}]) rejects([{...row,...changes}]);
  rejects([row,{...row,rank:2}]);
  const workId = content.publications[0].id;
  rejects([{...row, workId},{...row,rank:2,id:workId}]);
  const qualitative = resolveArena({...spec,reviews:[{...row,tier:6,score:null}]},[],[]);
  assert.equal(qualitative.rows[0].score,null);
});
