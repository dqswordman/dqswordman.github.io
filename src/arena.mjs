import { escapeHtml as h, projectPath, researchIndexPath, venueLabel } from './content.mjs';
import { icon } from './components.mjs';

export const arenaCopy = {
  zh: {
    title: '论文竞技场', description: '按研究阶段、分数和档位浏览独立评阅结果。',
    home: '返回首页', distribution: '各档篇数', snapshot: '评阅记录', rubric: '评分标准',
    board: '论文榜单', public: '公开论文', private: '未公开论文', all: '全部条目', scope: '榜单范围', search: '搜索标题或会议',
    score: '综合分', anyScore: '全部评分', tier: '档位', anyTier: '全部档位', sort: '排序',
    original: '按顺位', newest: '日期从新到旧', oldest: '日期从旧到新', qualitative: '定性评价',
    rank: '顺位', work: '论文', date: '作品日期', accepted: '录用', posted: '预印本上线',
    reference: '同届会议参考日期', released: '报告发布', datePending: '日期待公开', points: '分',
    showing: '显示 {n} / {total} 条', empty: '没有符合这些条件的条目。', reset: '重置筛选',
    unlock: '解锁查看', lock: '重新上锁', cancel: '取消', password: '六位访问密码',
    access: '请输入六位数字密码，查看匿名评阅记录。',
    privateGuide: '已解锁。未公开论文匿名显示，顺位以完整榜单为准。返回公开论文或离开本页将重新上锁。',
    phase: '科研阶段', anyPhase: '全部阶段', phasePapers: '竞技场', paperCount: n => `${n} 篇`,
    guide: '公开论文和预印本可直接查看。未公开论文需输入六位密码。',
    dateNote: '时间排序采用每篇论文注明的日期，日期待公开的条目排在最后。',
    report: '研究稿件', meaning: '含义', reviewed: '已评阅', pending: '待评分',
    shortTier: n => '第 ' + n + ' 档', chartTier: n => n + ' 档', minimum: '最低分', exact: '具体分数', above: n => n + ' 分及以上',
  },
  en: {
    title: 'Paper Arena', description: 'Browse papers by research stage, score and tier. Rankings follow an independent review.',
    home: 'Back to home', distribution: 'Papers by tier', snapshot: 'Review snapshot', rubric: 'Scoring rubric',
    board: 'Paper leaderboard', public: 'Public papers', private: 'Unreleased', all: 'All entries', scope: 'Leaderboard scope', search: 'Search titles or venues',
    score: 'Score', anyScore: 'All scores', tier: 'Tier', anyTier: 'All tiers', sort: 'Sort',
    original: 'By rank', newest: 'Newest first', oldest: 'Oldest first', qualitative: 'Qualitative',
    rank: 'Rank', work: 'Paper', date: 'Work date', accepted: 'Accepted', posted: 'Preprint posted',
    reference: 'Conference reference date', released: 'Report released', datePending: 'Date pending', points: '',
    showing: 'Showing {n} of {total} entries', empty: 'No entries match these filters.', reset: 'Reset filters',
    unlock: 'Unlock', lock: 'Lock again', cancel: 'Cancel', password: 'Six-digit passcode',
    access: 'Enter the six-digit passcode to view anonymous reviews.',
    privateGuide: 'Unlocked. Unreleased papers are anonymous and keep their full leaderboard ranks. Returning to public papers or leaving this page locks them again.',
    phase: 'Research stage', anyPhase: 'All stages', phasePapers: 'Arena', paperCount: n => `${n} ${n === 1 ? 'paper' : 'papers'}`,
    guide: 'Public papers and preprints are open to everyone. Unreleased papers require a six-digit passcode.',
    dateNote: 'Date order uses the date shown for each paper. Entries with a pending date appear last.',
    report: 'Research manuscript', meaning: 'Interpretation', reviewed: 'Reviewed', pending: 'Awaiting a rating',
    shortTier: n => 'Tier ' + n, chartTier: n => 'T' + n, minimum: 'Minimum score', exact: 'Exact score', above: n => n + ' and above',
  },
};

const scoreText = score => Number.isInteger(score) ? score.toFixed(1) : String(score);
const selectOptions = (options) => options.map(([value, text]) => `<option value="${h(value)}">${h(text)}</option>`).join('');
const fragment = id => 'entry-' + id;
export function arenaMark(arena, id, locale, basePath) {
  const row = arena?.byId.get(id);
  if (!row) return '';
  const t = arenaCopy[locale];
  const rating = row.rank === null ? 'under view' :
    [row.score !== null ? scoreText(row.score) : null, t.shortTier(row.tier)].filter(Boolean).join(' · ');
  const url = researchIndexPath('paper-arena', locale, basePath) + '#' + fragment(row.id);
  return `<a class="arena-mark" href="${h(url)}"><span>${h(locale === 'zh' ? '竞技场' : 'Arena')}</span> ${h(rating)}${icon('arrow')}</a>`;
}

function histogram(arena, t, locale) {
  const counts = arena.tiers.map(({tier}) => arena.reviews.filter(row => row.tier === tier).length);
  const max = Math.max(1,...counts);
  return `<figure class="arena-distribution" aria-labelledby="distribution-title">
    <figcaption><h2 id="distribution-title">${t.distribution}</h2><span>${t.reviewed} <strong>${arena.reviews.length}</strong></span></figcaption>
    <ol>${counts.map((n,i) => `<li><a href="?tier=${i+1}#leaderboard" data-tier-link="${i+1}" aria-label="${h(t.shortTier(i+1))} · ${n} ${locale === 'zh' ? '篇' : n === 1 ? 'paper' : 'papers'}">
      <span class="arena-bar-space"><span class="arena-bar" style="--bar:${(100*n/max).toFixed(2)}%"${n === max ? ' data-largest' : ''}><b>${n}</b></span></span>
      <span class="arena-bar-name">${h(t.chartTier(i+1))}</span></a></li>`).join('')}</ol></figure>`;
}

function rubric(arena, t, locale) {
  return `<details class="arena-rubric" id="rubric"><summary><span>${t.rubric}</span><small>v${h(arena.version)} · <time datetime="${arena.rubricDate}">${arena.rubricDate}</time></small>${icon('down')}</summary>
    <div class="arena-rules"><table><thead><tr><th scope="col">${t.tier}</th><th scope="col">${t.score}</th><th scope="col">${t.meaning}</th></tr></thead><tbody>
      ${arena.tiers.map(b => `<tr><th scope="row">${h(t.shortTier(b.tier))}</th><td>${b.range ? h(b.range.join('–') + (t.points ? ' ' + t.points : '')) : t.qualitative}</td><td>${h(b.meaning[locale])}</td></tr>`).join('')}
    </tbody></table></div></details>`;
}

function boardRow(row, t, locale, basePath) {
  const { work, rank, score, tier, phase } = row;
  const title = locale === 'zh' && work.project ? work.project.title.zh : work.title;
  const venue = work.paper ? venueLabel(work.paper) : t.report;
  const href = work.project ? projectPath(work.project.id,locale,basePath) :
    `${basePath}/${locale === 'zh' ? 'zh/' : ''}#paper-${work.id}`;
  const keywords = [title,work.title,work.project?.title.en,work.project?.title.zh,venue,work.paper?.preprintId,work.date].filter(Boolean).join(' ');
  const status = rank === null ? 'pending' : score === null ? 'qualitative' : String(score);
  const titleCell = `<a href="${h(href)}">${h(title)} ${icon('arrow')}</a>`;
  const phaseLink = phase ? `<a class="arena-phase-link" href="${h(basePath)}/${locale === 'zh' ? 'zh/' : ''}#${h(phase.id)}"><span class="sr-only">${t.phase} · </span>${h(phase.name)}</a>` : '';
  return `<tr id="${fragment(row.id)}" data-arena-row data-scope="public" data-phase="${h(phase?.id ?? '')}" data-score="${status}" data-tier="${tier ?? ''}" data-rank="${rank ?? ''}" data-date="${work.date ?? ''}" data-keywords="${h(keywords)}">
    <td class="arena-rank">${rank ?? '—'}</td>
    <th scope="row" class="arena-work">${titleCell}${venue ? `<small>${h(venue)}</small>` : ''}${phaseLink}</th>
    <td class="arena-score">${score !== null ? `<strong>${scoreText(score)}</strong>` : `<span>${rank === null ? 'under view' : t.qualitative}</span>`}</td>
    <td class="arena-tier">${tier ? `<span data-band="${tier}">${h(t.shortTier(tier))}</span>` : '—'}</td>
    <td class="arena-date">${work.date ? `<time datetime="${work.date}">${work.date}</time><small>${t[work.dateKind]}</small>` : `<span>${t.datePending}</span>`}</td>
  </tr>`;
}

function accessDialog(t, basePath, dataFile) {
  return `<dialog class="arena-access" aria-labelledby="arena-access-title" aria-describedby="arena-access-help"
    data-arena-access data-archive="${h(basePath)}/assets/${h(dataFile)}">
    <form method="dialog" autocomplete="off" novalidate>
      <div class="access-heading"><span class="access-lock">${icon('lock')}</span>
        <button type="button" data-cancel aria-label="${t.cancel}">${icon('close')}</button>
      </div>
      <h2 id="arena-access-title">${t.private}</h2>
      <p id="arena-access-help">${t.access}</p>
      <label for="arena-passcode" class="sr-only">${t.password}</label>
      <input id="arena-passcode" type="password" inputmode="numeric" pattern="[0-9]{6}" autocomplete="off"
        maxlength="6" minlength="6" required spellcheck="false" aria-describedby="arena-access-help arena-access-status" autofocus>
      <p id="arena-access-status" role="status" aria-live="polite"></p>
      <div class="access-actions">
        <button type="button" data-cancel>${t.cancel}</button>
        <button type="submit" class="button button-dark">${t.unlock}${icon('arrow')}</button>
      </div>
    </form>
  </dialog>`;
}

export function renderArena(arena, locale, basePath, profile, dataFile = 'arena-locked.json') {
  if (arena.rows.some(row => !row.work)) throw new Error('Refusing to render unreleased Arena rows.');
  const t = arenaCopy[locale], home = basePath + (locale === 'zh' ? '/zh/' : '/');
  const total = arena.rows.length;
  const phaseLinks = profile.researchPhases.map(phase => {
    const count = arena.rows.filter(row => row.phase?.id === phase.id).length;
    return `<a data-phase-link="${h(phase.id)}" href="?phase=${h(phase.id)}#leaderboard"${count ? '' : ' hidden'}>${h(phase.name)} <b>${t.paperCount(count)}</b></a>`;
  });
  const scores = [...new Set(arena.reviews.map(row => row.score).filter(n => n !== null))].sort((a,b) => b-a);
  return `<main id="main" class="paper-arena" tabindex="-1">
    <header class="arena-hero"><div class="container"><div class="arena-hero-top"><a class="text-link research-back" href="${h(home)}">${icon('arrow')}${t.home}</a></div>
      <div class="arena-hero-grid"><div><h1>${t.title}</h1><p>${t.description}</p>
        <div class="arena-stamp"><span>${t.snapshot} <time datetime="${arena.snapshotDate}">${arena.snapshotDate}</time></span><a href="#rubric">${t.rubric} v${h(arena.version)} · <time datetime="${arena.rubricDate}">${arena.rubricDate}</time> ${icon('down')}</a></div>
        <nav class="arena-journey" aria-label="${t.phase}">
          <a href="${h(home)}#research-journey">${h(profile.locales[locale].journeyTitle)} ${icon('arrow')}</a>
          ${phaseLinks.join('')}
        </nav></div>
        ${histogram(arena,t,locale)}</div></div></header>
    <div class="container arena-content">
    <section id="leaderboard" aria-labelledby="board-title"><div class="arena-board-heading"><h2 id="board-title">${t.board}</h2>
      ${total > arena.reviews.length ? `<span>${t.pending} <b>${total - arena.reviews.length}</b></span>` : ''}</div>
      <p class="arena-guide" data-access-guide data-open="${h(t.privateGuide)}">${t.guide}</p>
      <form class="arena-tools" data-arena-tools hidden>
        <div class="arena-scope-row">
          <div class="arena-scopes" role="group" aria-label="${t.scope}">
            <button type="button" data-scope-switch="public" aria-pressed="true">${t.public} <b>${total}</b></button>
            <button type="button" data-scope-switch="unreleased" aria-pressed="false" aria-haspopup="dialog">
              ${icon('lock')}${t.private}<b hidden></b>
            </button>
            <button type="button" data-scope-switch="all" aria-pressed="false" hidden>${t.all} <b></b></button>
          </div>
          <button type="button" class="text-button" data-relock hidden>${icon('lock')}${t.lock}</button>
        </div>
        <div class="arena-filters"><label class="arena-search"><span class="sr-only">${t.search}</span>${icon('search')}<input type="search" name="q" maxlength="160" placeholder="${t.search}" aria-controls="arena-body"></label>
        <label><span class="sr-only">${t.phase}</span><select name="phase" aria-controls="arena-body"><option value="">${t.anyPhase}</option>${selectOptions(profile.researchPhases.map(p => [p.id, p.name]))}</select></label>
        <label><span class="sr-only">${t.score}</span><select name="score" aria-controls="arena-body"><option value="">${t.anyScore}</option>
          <optgroup label="${t.minimum}">${selectOptions([9,8,7].map(n=>['min-'+n,t.above(n)]))}</optgroup>
          <optgroup label="${t.exact}">${selectOptions(scores.map(n=>[n,scoreText(n)]))}</optgroup>${selectOptions([['qualitative',t.qualitative],['pending','under view']])}</select></label>
        <label><span class="sr-only">${t.tier}</span><select name="tier" aria-controls="arena-body"><option value="">${t.anyTier}</option>${selectOptions(arena.tiers.map(b=>[b.tier,t.shortTier(b.tier)]))}</select></label>
        <label><span class="sr-only">${t.sort}</span><select name="sort" aria-controls="arena-body">${selectOptions([['rank',t.original],['newest',t.newest],['oldest',t.oldest]])}</select></label></div>
        <div class="arena-feedback"><output data-template="${t.showing}" aria-live="polite"></output><button class="text-button" type="reset" hidden>${t.reset}</button></div>
      </form>
      <noscript><p class="arena-guide">${locale === 'zh' ? '下表仅显示公开论文。筛选和解锁需要启用 JavaScript。' : 'Only public papers are shown. Enable JavaScript to filter or unlock entries.'}</p></noscript>
      <div class="arena-table-wrap"><table class="arena-board" role="table"><caption class="sr-only">${t.board}</caption><thead><tr>${[t.rank,t.work,t.score,t.tier,t.date].map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
        <tbody id="arena-body">${arena.rows.map(row=>boardRow(row,t,locale,basePath)).join('')}</tbody></table></div>
      <div data-arena-empty role="status" hidden>${t.empty}</div>
      <p class="arena-date-note">${t.dateNote}</p>
    </section>${rubric(arena,t,locale)}${accessDialog(t,basePath,dataFile)}</div></main>`;
}
