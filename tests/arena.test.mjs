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

test('the public snapshot uses consecutive ranks, public scores and its own histogram', () => {
  assert.equal(spec.snapshotDate, '2026-12-12');
  assert.equal(spec.rubricDate, '2026-11-26');
  assert.equal(spec.reviews.length, 7);
  const reviewed = content.arena.rows.filter(r => r.rank !== null);
  assert.deepEqual(spec.tiers.map(b => reviewed.filter(r => r.tier === b.tier).length), [0,3,0,3,1,0]);
  assert.deepEqual(reviewed.map(r => r.rank), [1,2,3,4,5,6,7]);
  assert.ok(reviewed.every(r => r.work && r.phase.id === 'stage-1'));
  assert.deepEqual(reviewed.map(r => r.work.id), [
    'pair-id', 'program-structure-certificates', 'decision-sufficiency', 'pairsafe',
    'contract-governed-training', 'optimistic-feasible-search', 'paired-bootstrap',
  ]);
});

test('the bilingual journey stays independent of experience and exposes only released outcome links', () => {
  for (const locale of ['en','zh']) {
    const options = {...content, locale, basePath:'/preview', assets};
    const html = renderPage(options);
    const section = html.split('id="research-journey"')[1].split('</section>')[0];
    const parts = section.split('class="journey-phase');
    assert.equal(parts.length, 3);
    assert.match(parts[1], /Stage 2/);
    assert.doesNotMatch(parts[1], /journey-outcomes/);
    assert.match(parts[2], /Stage 1/);
    const prefix = '/preview/' + (locale === 'zh' ? 'zh/' : '');
    assert.deepEqual([...parts[2].matchAll(/href="([^"]+\/research\/[^"]+)"/g)].map(m => m[1]),
      content.profile.featured.map(id => prefix + 'research/' + id + '/'));
    for (const [i,phase] of content.profile.researchPhases.entries()) {
      const visible = content.arena.rows.some(r => r.work && r.phase?.id === phase.id);
      assert.equal(parts[i + 1].includes('href="' + prefix + 'paper-arena/?phase=' + phase.id + '#leaderboard"'), visible);
    }
    assert.ok(html.includes('href="#research-journey"'));
    assert.ok(!section.includes('id="experience"') && !section.includes('id="education"'));
    const board = renderPage({...options,index:'paper-arena'});
    assert.ok(board.includes('href="' + prefix + '#research-journey"'));
    assert.doesNotMatch(html + board, /data-scope="anonymous"|id="entry-tbd-|data-keywords="TBD"|scope=all/);
    assert.doesNotMatch(board, /data-visitors|data-visitor-stats|script-src 'self' 'unsafe-inline'/);
    assert.match(board, /name="referrer" content="no-referrer"/);
    assert.match(board, /form-action 'none'/);
    assert.equal((board.match(/data-scope="public"/g) ?? []).length, spec.reviews.length);
  }
});

test('the current Pair-ID revision has one score and ARC-CTRL keeps its project without a leaderboard entry', () => {
  assert.ok(content.projects.some(p => p.id === 'arc-ctrl'));
  assert.ok(!content.arena.byId.has('arc-ctrl'));
  assert.equal(content.arena.rows.filter(r => r.work?.id === 'pair-id').length, 1);
  const { rank, score, tier } = content.arena.byId.get('pair-id');
  assert.deepEqual([rank, score, tier], [1, 8.5, 2]);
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
      assert.ok(row.work && home.includes('href="'+route+'#entry-'+row.id+'"'));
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
  const reviews = [{id:'tbd-901',rank:1,tier:2,score:8}];
  const initial = resolveArena({...spec,reviews},[paper],[]);
  assert.equal(initial.rows.length,2);
  assert.equal(initial.byId.get(paper.id).rank,null);
  const linked = resolveArena({...spec,reviews:[{...reviews[0],workId:paper.id}]},[paper],[]);
  assert.equal(linked.rows.length,1);
  assert.equal(linked.byId.get(paper.id).rank,1);
  assert.ok(arenaMark(linked,paper.id,'zh','/preview').includes('/preview/zh/paper-arena/#entry-tbd-901'));
  const precise = resolveArena({...spec,reviews:[{...reviews[0],workId:paper.id,score:8.25}]},[paper],[]);
  assert.ok(arenaMark(precise,paper.id,'en','').includes('8.25'));
});

test('EI and open research records stay out of scores, pending rows and badges while source ranks survive', () => {
  const ei = content.publications.filter(paper => paper.group === 'ei');
  const reports = content.projects.filter(project => project.collection === 'open-research');
  const paper = content.publications.find(p => p.group === 'major');
  const source = [
    { id: ei[0].id, rank: 1, tier: 1, score: 9.5 },
    { id: 'tbd-902', workId: reports[0].id, rank: 2, tier: 2, score: 8.5 },
    { id: 'tbd-903', rank: 3, tier: 2, score: 8.0 },
    { id: paper.id, rank: 4, tier: 5, score: null },
  ];
  const arena = resolveArena({ ...spec, reviews: source }, content.publications, content.projects);
  assert.deepEqual(arena.reviews, source.slice(2));
  assert.deepEqual(arena.rows.filter(r => r.rank).map(r => [r.id,r.rank]), [['tbd-903',3],[paper.id,4]]);
  for (const locale of ['zh','en']) {
    assert.throws(() => renderPage({ ...content, arena, locale, assets, index:'paper-arena' }), /Refusing to render unreleased/);
    const publicArena = resolveArena({ ...spec, reviews: [{...source.at(-1), rank:1}] }, content.publications, content.projects);
    const options = { ...content, arena: publicArena, locale, assets };
    const board = renderPage({ ...options, index:'paper-arena' });
    const home = renderPage(options);
    assert.ok(!board.includes('id="entry-tbd-902"') && !board.includes('<option value="9.5">'));
    for (const {id} of [...ei, ...reports]) {
      assert.ok(!arena.byId.has(id) && !board.includes('id="entry-'+id+'"'));
      assert.ok(!home.includes('/paper-arena/#entry-'+id+'"'));
    }
    for (const {id} of ei) assert.ok(home.includes('id="paper-'+id+'"'));
    for (const {manuscriptPdf} of reports) assert.ok(home.includes('href="/'+manuscriptPdf+'"'));
  }
});

test('arena rejects unknown works, duplicate identities, altered rank sequences and numerical qualitative ratings', () => {
  const row = {id:'tbd-910',rank:1,score:7.5,tier:3};
  const rejects = reviews => assert.throws(() => resolveArena({...spec, reviews},content.publications,content.projects),/arena/);
  for (const changes of [{rank:3},{tier:2},{tier:5},{score:null},{id:'unknown-work'},{workId:'unknown-work'},{notes:'private'},{title:'draft'},{phaseId:'unknown-phase'}]) rejects([{...row,...changes}]);
  rejects([row,{...row,rank:2}]);
  const workId = content.publications[0].id;
  rejects([{...row, workId},{...row,rank:2,id:workId}]);
  const qualitative = resolveArena({...spec,reviews:[{...row,tier:6,score:null}]},[],[]);
  assert.equal(qualitative.rows[0].score,null);
});
