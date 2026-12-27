import { escapeHtml as h, paperUrl, citation, publicationGroups, acceptanceYear, newsItems,
  researchIndexPath, technicalReportPath, projectPath, venueLabel } from './content.mjs';
import { arenaCopy, arenaMark } from './arena.mjs';
import { icon } from './components.mjs';
import { paperSpotlight, selectedResearch, openReports } from './research.mjs';
import { ui } from './ui.mjs';

const external = 'target="_blank" rel="noopener noreferrer"';

function profileLinks(profile, t) {
  return [
    [profile.scholar, t.scholar, 'scholar'],
    [profile.github, 'GitHub', 'branch'],
    [profile.huggingFace, 'Hugging Face', 'hugging-face'],
  ].filter(([url]) => url);
}

function hero(profile, t, locale) {
  const copy = profile.locales[locale];
  const current = profile.researchPhases[0];
  return `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-landscape" aria-hidden="true"></div>
    <div class="container hero-inner">
      <div class="hero-copy">
        <div class="hero-eyebrow">
          <span>${h(copy.identity)}</span>
          <a class="hero-phase" href="#research-journey" aria-label="${h(copy.currentPhase)} · ${h(current.name)}">
            <strong>${h(current.name)}</strong>${icon('arrow')}
          </a>
        </div>
        <h1 id="hero-title">${h(profile.name)}</h1>
        <p class="hero-statement">${h(copy.heroStatement[0])}${locale === 'en' ? ' ' : ''}<em>${h(copy.heroStatement[1])}</em></p>
        <p class="hero-intro">${h(copy.heroIntro)}</p>
        <p class="print-contact"><a href="${h(profile.url)}">${h(new URL(profile.url).hostname)}</a>
          <a href="mailto:${h(profile.email)}">${h(profile.email)}</a></p>
        <div class="hero-links">${profileLinks(profile, t).map(([url,label,glyph]) =>
          `<a href="${h(url)}" ${external}>${icon(glyph)}${h(label)}</a>`).join('')}
        </div>
      </div>
    </div>
  </section>`;
}

function evidence({profile, projects, publications, t, locale, basePath}) {
  const copy = profile.locales[locale];
  const featuredReport = profile.featured.map(id => publications.find(paper => paper.id === id && paper.technicalReport)
    ?? projects.find(p => p.id === id)?.reports[0])
    .find(paper => paper?.technicalReport);
  return `<details class="container close-read" id="recent-research">
    <summary>${icon('chart')}${h(t.deeper)}${icon('chevron')}</summary>
    <div class="close-read-grid"><div><h3 id="recent-research-title">${h(t.recentResearch)}</h3>
      ${copy.recentResearch.map(p => `<p>${h(p)}</p>`).join('')}</div>
      ${paperSpotlight(featuredReport, t, locale, basePath)}
    </div>
  </details>`;
}

function dateLabel(value, locale) {
  if (!value) return '';
  if (/^\d{4}$/.test(value)) return value;
  const date = new Date(`${value.length === 7 ? `${value}-01` : value}T12:00:00Z`);
  return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    ...(value.length > 7 ? { day: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(date);
}

function researchJourney(profile, locale, basePath, arena) {
  const copy = profile.locales[locale];
  const dateFormat = new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US',
    { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const time = date => `<time datetime="${h(date)}">${h(dateFormat.format(new Date(date)))}</time>`;
  const index = researchIndexPath('paper-arena', locale, basePath);
  const stages = profile.researchPhases.map(stage => {
    const count = arena?.rows.filter(row => row.phase?.id === stage.id).length ?? 0;
    const board = count ? `<a class="text-link journey-arena" href="${h(index)}?scope=all&amp;phase=${h(stage.id)}#leaderboard">
      ${h(arenaCopy[locale].phasePapers)} <span>${arenaCopy[locale].paperCount(count)}</span>${icon('arrow')}</a>` : '';
    const outcomes = stage.outcomes?.length ? `<details class="journey-outcomes">
      <summary>${h(copy.selectedOutcomes)}${icon('chevron')}</summary>
      <div><p>${stage.venues.map(h).join(' · ')}</p>
      <ul>${stage.outcomes.map(item => `<li>
        <a class="text-link" href="${h(projectPath(item.projectId, locale, basePath))}">${h(item.label[locale])}${icon('arrow')}</a>
      </li>`).join('')}</ul></div>
    </details>` : '';
    return `<li id="${h(stage.id)}" class="journey-phase${stage.end ? '' : ' is-current'}">
      <div class="journey-meta">
        <h3>${h(stage.name)}</h3>
        <p class="journey-dates">${time(stage.start)} – ${stage.end ? time(stage.end) : h(copy.present)}</p>
      </div>
      <p class="journey-headline">${h(stage.headline[locale])}</p>
      <p class="journey-description">${h(stage.description[locale])}</p>
      <div class="journey-links">${board}${outcomes}</div>
    </li>`;
  });
  return `<section class="journey" id="research-journey" aria-labelledby="journey-title" data-section>
    <header class="section-heading"><h2 id="journey-title">${h(copy.journeyTitle)}</h2></header>
    <ol class="journey-list" role="list">${stages.join('')}</ol>
  </section>`;
}

function newsPanel(profile, publications, t, locale, basePath) {
  const items = newsItems(profile, publications);
  const years = [...new Set(items.map(item => item.date.slice(0, 4)))];
  return `<aside class="news-panel" id="news" aria-labelledby="news-title" data-news data-section>
    <header class="news-heading"><h2 id="news-title">${h(t.news)}</h2></header>
    <div class="news-tools" data-news-tools hidden><div class="news-years" role="group" aria-label="${h(t.newsYears)}"><button type="button" data-news-filter="all" aria-pressed="true" aria-controls="news-list">${h(t.newsAll)}</button>${years.map(year => `<button type="button" data-news-filter="${year}" aria-pressed="false" aria-controls="news-list">${year}</button>`).join('')}</div></div>
    <ol class="news-timeline" id="news-list" role="list">${items.map((item) => {
      const paper = item.publication ? publications.find(p => p.id === item.publication) : null;
      const title = item.title?.[locale] ?? paper.title;
      const label = paper && item.kind !== 'update'
        ? `${item.kind === 'acceptance' ? t.acceptedAt : t.bestPaper} · ${venueLabel(paper)}`
        : t.newsKinds[item.kind];
      const report = paper?.technicalReport && item.kind === 'update' && technicalReportPath(paper.reportId ?? paper.id, locale, basePath);
      const link = report ? `<a href="${h(report)}">${h(title)} ${icon('arrow')}</a>` : paper
        ? `<a href="#paper-${h(paper.id)}" data-paper-jump>${h(title)} ${icon('arrow')}</a>`
        : item.destination === 'paper-arena' ? `<a href="${h(researchIndexPath('paper-arena', locale, basePath))}?scope=all#leaderboard">${h(title)} ${icon('arrow')}</a>`
        : item.phaseId ? `<a href="#${h(item.phaseId)}">${h(title)} ${icon('arrow')}</a>` : h(title);
      const basis = item.kind === 'acceptance' && paper?.acceptedDateBasis === 'same-conference' ? ` · ${h(t.sameConferenceDate)}` : '';
      return `<li class="news-item" data-news-item data-news-year="${h(item.date.slice(0, 4))}"><div class="news-date"><time datetime="${h(item.date)}">${h(item.date)}</time><span>${h(label)}${basis}</span></div><h3>${link}</h3>${item.text ? `<p class="news-detail">${h(item.text[locale])}</p>` : ''}</li>`;
    }).join('')}</ol>
    <footer class="news-footer"><p data-news-count data-template="${h(t.newsCount)}" role="status" aria-live="polite" aria-atomic="true">${h(t.newsCount.replace('{count}', items.length).replace('{total}', items.length))}</p><button type="button" class="news-toggle" data-news-toggle data-expand-label="${h(t.newsExpand)}" data-collapse-label="${h(t.newsCollapse)}" aria-controls="news-list" aria-expanded="false" hidden><span>${h(t.newsExpand)}</span>${icon('down')}</button></footer>
  </aside>`;
}

function paperRow(paper, { t, locale, basePath, arena, profile, projectByPaper }) {
  const project = projectByPaper.get(paper.id);
  const names = ['en', 'zh'].flatMap(lang => [
    project?.title[lang],
    profile.locales[lang].highlights?.[project?.id]?.title,
  ]).filter(Boolean);
  const report = paper.technicalReport && technicalReportPath(paper.reportId ?? paper.id, locale, basePath);
  const scholar = paperUrl(paper);
  const recordDate = paper.acceptedDate || paper.postedDate;
  const dateBasis = paper.status === 'preprint' ? t.posted : paper.acceptedDateBasis === 'same-conference' ? t.sameConferenceDate : t.acceptedOn;
  const search = [
    ...new Set([paper.title, ...names]),
    ...paper.authors,
    venueLabel(paper),
    paper.year,
    recordDate || '', paper.preprintId || '',
    paper.affiliation || '',
    ...['en', 'zh'].map(lang => {
      const labels = ui[lang];
      if (paper.status === 'preprint') return labels.preprint;
      if (paper.status === 'accepted') return labels.accepted;
      if (paper.status === 'published') return labels.publishedStatus;
      return '';
    }),
    ...paper.topics,
    ...paper.topics.flatMap((topic) => [ui.en.topics[topic], ui.zh.topics[topic]]),
  ].join(' ');
  return `<li class="publication" id="paper-${h(paper.id)}" data-publication data-year="${h(acceptanceYear(paper))}" data-topics="${h(paper.topics.join(' '))}" data-search="${h(search)}">
    <article class="paper-content" aria-labelledby="title-${h(paper.id)}">
      <div class="paper-meta"><span>${h(venueLabel(paper))}</span>${paper.status ? `<span>${h(paper.status === 'preprint' ? t.preprint : paper.status === 'published' ? t.publishedStatus : t.accepted)}</span>` : ''}${recordDate ? `<time datetime="${h(recordDate)}" aria-label="${h(dateBasis)} ${h(recordDate)}">${h(recordDate)}${paper.acceptedDateBasis === 'same-conference' ? ` · ${h(dateBasis)}` : ''}</time>` : `<span class="paper-date-pending">${h(t.datePending)}</span>`}</div>
      <h3 id="title-${h(paper.id)}" lang="en"><a href="${h(report || paper.publicationUrl || scholar)}"${report ? '' : ' ' + external}>${h(paper.title)} ${icon(report ? 'arrow' : 'external')}</a></h3>
      <div class="paper-bottom">
        <div class="paper-links">
          ${paper.publicationUrl ? `<a class="resource-link" href="${h(paper.publicationUrl)}" ${external}>${h(paper.status === 'preprint' ? t.preprint : t.publishedPaper)}${icon('external')}</a>` : ''}
          ${report ? `<a class="resource-link" href="${h(report)}">${icon('book')}${h(t.report)}</a>` : ''}
          ${paper.codeUrl ? `<a class="resource-link" href="${h(paper.codeUrl)}" ${external}>${icon('branch')}GitHub</a>` : ''}
          ${arenaMark(arena, paper.id, locale, basePath)}
        </div>
        <details class="citation-details">
          <summary aria-describedby="title-${h(paper.id)}">${h(t.citeAction)} <span aria-hidden="true">+</span></summary>
          <div class="citation-body">
            <p lang="en" id="citation-${h(paper.id)}">${h(citation(paper))}</p>
            <button class="text-button" type="button" data-copy="citation-${h(paper.id)}" hidden>${icon('copy')}${h(t.copyCitation)}</button>
            ${report ? `<a class="text-link" href="${h(scholar)}" ${external}>${h(t.findPaper)}${icon('external')}</a>` : ''}
          </div>
        </details>
      </div>
    </article>
  </li>`;
}

function libraryFilters(t, years, yearLabel) {
  const yearButton = (value, label) => `<button type="button" data-year-filter="${value}"
      aria-pressed="${value === 'all'}">${h(label)}</button>`;
  return `<div class="publication-tools" data-filter-tools hidden>
    <div class="search-wrap">
      ${icon('search')}<label class="sr-only" for="publication-search">${h(t.search)}</label>
      <input id="publication-search" type="search" placeholder="${h(t.searchPlaceholder)}"
        autocomplete="off" maxlength="200" aria-controls="publication-list">
      <button class="search-clear" type="button" data-clear-search aria-label="${h(t.clearSearch)}" hidden>${icon('close')}</button>
    </div>
    <div class="year-filters" role="group" aria-label="${h(t.years)}">
      ${yearButton('all', t.allYears)}${years.map(year => yearButton(year, yearLabel(year))).join('')}
    </div>
    <label class="sr-only" for="publication-topic">${h(t.topic)}</label>
    <select id="publication-topic" aria-controls="publication-list">
      <option value="all">${h(t.allTopics)}</option>
      ${Object.entries(t.topics).map(([key, value]) => `<option value="${key}">${h(value)}</option>`).join('')}
    </select>
  </div>`;
}

function paperShelf(group, years, yearLabel, context) {
  const { orderedPapers, t } = context;
  const papers = orderedPapers.filter(paper => paper.group === group);
  const byYear = years.map(year => {
    const items = papers.filter(paper => acceptanceYear(paper) === year);
    if (!items.length) return '';
    const heading = `${group}-year-${year}`;
    return `<section class="publication-year" data-year-group="${year}" aria-labelledby="${heading}">
      <div class="year-heading sr-only">
        <h4 id="${heading}">${h(yearLabel(year))}</h4><span data-year-count>${items.length}</span>
      </div>
      <ol class="publication-list" role="list">${items.map(paper => paperRow(paper, context)).join('')}</ol>
    </section>`;
  });
  return `<section class="publication-group" id="${group}-publications" data-publication-group aria-labelledby="${group}-publications-title">
    <details class="paper-shelf" open>
      <summary class="publication-group-heading">
        <h3 id="${group}-publications-title">${h(t.groups[group])}</h3>
        <span data-group-count data-single="${h(t.onePaper)}" data-template="${h(t.groupCount)}">${h(papers.length === 1 ? t.onePaper : t.groupCount.replace('{count}', papers.length))}</span>
        ${icon('chevron')}
      </summary>${byYear.join('')}
    </details>
  </section>`;
}

function library(context) {
  const { publications, projects, t, locale, basePath, profile } = context;
  const projectByPaper = new Map(projects.filter(p => p.publication).map(p => [p.publication.id, p]));
  const dates = new Set(publications.map(acceptanceYear));
  const years = [...dates].filter(year => year !== 'undated').sort((a, b) => b - a);
  if (dates.has('undated')) years.push('undated');
  const yearLabel = year => year === 'undated' ? t.datePending : year;
  const count = t.showing.replace('{count}', publications.length).replace('{total}', publications.length);
  return `<section class="section publications-section container" id="publications" aria-labelledby="publications-title" data-section>
    <div class="section-heading section-heading-row">
      <h2 id="publications-title">${h(t.publications)}</h2>
      <div class="publication-heading-note">
        <a class="text-link arena-home-link" href="${h(researchIndexPath('paper-arena', locale, basePath))}">${h(arenaCopy[locale].title)}${icon('arrow')}</a>
        <a class="text-link" href="${h(profile.scholar)}" ${external}>${h(t.scholar)}${icon('external')}</a>
      </div>
    </div>
    ${libraryFilters(t, years, yearLabel)}
    <div class="publication-count">
      <p data-result-count data-template="${h(t.showing)}" role="status" aria-live="polite" aria-atomic="true">${h(count)}</p>
      <button type="button" class="text-button" data-clear-library hidden>${h(t.resetLibrary)} ${icon('close')}</button>
    </div>
    <noscript><p class="no-js-note">${h(t.jsNote)}</p></noscript>
    <div id="publication-list">
      ${publicationGroups.map(group => paperShelf(group, years, yearLabel, { ...context, projectByPaper })).join('')}
    </div>
    <div class="empty-state" data-empty-state hidden>
      ${icon('search')}<h3>${h(t.noResults)}</h3><p>${h(t.noResultsHint)}</p>
      <button class="button button-dark" type="button" data-reset-filters>${h(t.reset)}${icon('arrow')}</button>
    </div>
  </section>`;
}

function background({profile,t,locale}) {
  const copy = profile.locales[locale];
  const transition = profile.researchTransition;
  const transitionTime = `<time datetime="${h(transition.month)}">${h(transition.label[locale])}</time>`;
  return `<div class="container bio">
    <section class="about-section" id="about-me" aria-labelledby="about-title" data-section>
      <div class="about-body">
        <h2 id="about-title">${h(t.about)}</h2>
        <p class="body-lead">${h(copy.aboutLead)}</p>
        ${copy.aboutParagraphs.map(p => `<p>${h(p)}</p>`).join('')}
        <div class="about-links">
          <a class="text-link" href="#experience">${h(t.experience)}${icon('down')}</a>
          <button class="text-button print-button" type="button" data-print hidden>${icon('print')}${h(t.print)}</button>
        </div>
      </div>
      <section class="research-section" id="research-profile" aria-labelledby="research-title" data-section>
        <h3 id="research-title" class="sr-only">${h(t.research)}</h3>
        ${copy.research.map(item => `<article class="interest">
          <h4>${icon(item.icon)}${h(item.title)}</h4><p>${h(item.description)}</p>
        </article>`).join('')}
      </section>
    </section>
    <div class="credentials">
      <section class="experience-section" id="experience" aria-labelledby="experience-title" data-section>
        <h2 id="experience-title">${h(t.experience)}</h2>
        <div class="experience-body">
          <article class="timeline-item" id="independent-research">
            <div class="timeline-marker">${icon('search')}</div>
            <p class="eyebrow">${h(t.researchExperience)}</p>
            <p class="timeline-date">${transitionTime} — ${h(copy.present)}</p>
            <h3>${h(copy.identity)}</h3>
          </article>
          <article class="timeline-item" id="internships">
            <div class="timeline-marker">${icon('globe')}</div>
            <p class="timeline-date"><time datetime="${h(profile.internshipStart)}">${h(dateLabel(profile.internshipStart, locale))}</time> — ${transitionTime}</p>
            <h3>${h(copy.internshipRole)}</h3>
            <p class="timeline-team">${h(copy.internshipTeam)}</p>
          </article>
          <article class="timeline-item" id="education">
            <div class="timeline-marker">${icon('book')}</div>
            <p class="eyebrow">${h(t.education)}</p>
            <p class="timeline-date"><time datetime="${profile.education.start}">${h(dateLabel(profile.education.start, locale))}</time> — <time datetime="${profile.education.end}">${profile.education.end}</time><span class="graduated-label">${h(copy.graduate)}</span></p>
            <h3>${h(copy.degree)}</h3>
            <p class="gpa-line">${h(t.gpa)}<strong>${h(profile.education.gpa)}<span> / ${h(profile.education.gpaScale)}</span></strong></p>
          </article>
        </div>
      </section>
      <section class="recognition-section" id="honors-and-awards" aria-labelledby="awards-title" data-section>
        <h2 id="awards-title">${h(t.awards)}</h2>
        <div class="awards-list">${copy.awards.map(award => `<article class="award-item">
          <span class="award-icon">${icon(award.kind === 'grant' ? 'globe' : 'award')}</span>
          <div><h3>${h(award.title)}</h3>${award.detail ? `<p>${h(award.detail)}</p>` : ''}</div>
          ${award.date ? `<time datetime="${h(award.date)}">${h(dateLabel(award.date, locale))}</time>` : ''}
        </article>`).join('')}</div>
        <details class="skills-section" id="skills">
          <summary>${h(copy.skillsTitle)}${icon('chevron')}</summary>
          <dl class="skills-grid">${copy.skills.map(skill => `<div>
            <dt>${h(skill.title)}</dt><dd>${h(skill.text)}</dd>
          </div>`).join('')}</dl>
        </details>
      </section>
    </div>
  </div>`;
}

function contact({ profile, t, locale }) {
  const copy = profile.locales[locale];
  return `<section class="contact-section" id="contact" aria-labelledby="contact-title" data-section>
    <div class="container contact-inner">
      <div>
        <h2 id="contact-title">${h(t.contact)}</h2>
        <p class="contact-intro">${h(copy.contactIntro)}</p>
        <p class="contact-location">${icon('pin')}${h(copy.location)}</p>
      </div>
      <div class="contact-links">
        <div class="contact-address">
          <a class="contact-email" href="mailto:${h(profile.email)}">
            <span id="contact-email">${h(profile.email)}</span>${icon('external')}
          </a>
          <button type="button" data-copy="contact-email" aria-label="${h(t.copyEmail)}" title="${h(t.copyEmail)}" hidden>${icon('copy')}</button>
        </div>
        <div class="contact-secondary">${profileLinks(profile, t).map(([url, label]) =>
          `<a class="text-link" href="${h(url)}" ${external}>${h(label)}${icon('external')}</a>`).join('')}
        </div>
      </div>
    </div>
  </section>`;
}

export function renderHome(context) {
  const { profile, projects, publications, arena, t, locale, basePath, assets } = context;
  return `<main id="main" class="homepage" tabindex="-1">
    ${hero(profile, t, locale)}
    ${selectedResearch(projects, profile, t, locale, basePath, arena, assets.illustrations)}
    ${evidence(context)}
    <div class="chronicle">
      <div class="container chronicle-inner">
        ${researchJourney(profile, locale, basePath, arena)}
        ${newsPanel(profile, publications, t, locale, basePath)}
      </div>
    </div>
    ${library(context)}
    ${openReports(projects,t,locale,basePath,'home')}
    ${background(context)}
    ${contact(context)}
  </main>`;
}
