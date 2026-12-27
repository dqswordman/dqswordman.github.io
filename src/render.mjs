import { createHash } from 'node:crypto';
import { escapeHtml as h, researchIndexes, researchIndexPath, technicalReportPath, projectPath } from './content.mjs';
import { arenaCopy, renderArena } from './arena.mjs';
import { icon, summitMark } from './components.mjs';
import { renderReportIndex, renderCodeIndex, renderReport, reportPreview, renderProjects, renderProject, openReports } from './research.mjs';
import { renderHome } from './home.mjs';
import { ui } from './ui.mjs';
export { ui };

const navigationIds = ['selected-research', 'research-journey', 'publications', 'paper-arena', 'about-me'];
const external = 'target="_blank" rel="noopener noreferrer"';

// Resolve the saved preference before the first paint. Preload just the one
// landscape the homepage's CSS will use, even on a project Pages subpath.
const appearanceScript = `
    {
      const root = document.documentElement;
      root.dataset.starting = '';
      document.addEventListener('DOMContentLoaded', () => { delete root.dataset.starting; }, { once: true });
      try { if (localStorage.getItem('wd-theme') === 'dark') root.dataset.theme = 'dark'; } catch {}
      const prefix = document.currentScript.dataset.landscape;
      if (prefix) {
        const scene = root.dataset.theme === 'dark' ? 'night' : 'day';
        const size = matchMedia('(max-width: 740px)').matches ? '-small' : '';
        const link = document.createElement('link');
        Object.assign(link, { rel: 'preload', as: 'image', fetchPriority: 'high', href: prefix + scene + size + '.webp' });
        document.head.append(link);
      }
    }
  `;
const appearanceHash = createHash('sha256').update(appearanceScript).digest('base64');

function appearance(basePath, isHome) {
  return `<script${isHome ? ` data-landscape="${h(basePath)}/assets/summit-"` : ''}>${appearanceScript}</script>`;
}

function header(profile, t, locale, basePath, { away, alternate, currentIndex, onReport }) {
  const home = `${basePath}/${locale === 'zh' ? 'zh/' : ''}`;
  const anchor = id => `${away ? home : ''}#${id}`;
  const resourceLink = (id, label) => {
    const legacy = !away && researchIndexes.includes(id) ? ` id="${id}" data-research-index` : '';
    const active = currentIndex === id ? ` aria-current="${onReport ? 'location' : 'page'}"` : '';
    return `<a${legacy} href="${h(researchIndexPath(id, locale, basePath))}"${active}>${h(label)}${icon('arrow')}</a>`;
  };
  const links = navigationIds.map((id, i) => id === 'paper-arena'
    ? resourceLink(id,t.nav[i])
    : `<a href="${anchor(id)}" data-nav="${id}">${h(t.nav[i])}</a>`).join('');
  return `<header class="site-header" data-header>
    <div class="container header-inner">
      <a class="brand" href="${away ? home : '#top'}" aria-label="${h(t.home)}">${summitMark()}<span>${h(profile.name)}</span></a>
      <nav class="main-nav" id="main-nav" aria-label="${h(t.primaryNav)}">
        ${links}
        <details class="resources-nav" data-resources>
          <summary>${h(t.resources)}${icon('chevron')}</summary>
          <div class="resource-menu">
            ${resourceLink('research',t.projectDirectory)}
            ${resourceLink('technical-reports',t.reports)}
            ${resourceLink('open-research',t.openReports)}
            ${resourceLink('open-source',t.openSource)}
            <div data-page-tools></div>
          </div>
        </details>
        <a class="mobile-contact" href="${anchor('contact')}" data-nav="contact">${h(t.contact)} ${icon('down')}</a>
      </nav>
      <div class="header-actions">
        <a class="language-link" data-language href="${alternate}" lang="${locale === 'en' ? 'zh-CN' : 'en'}" hreflang="${locale === 'en' ? 'zh-CN' : 'en'}" aria-label="${h(t.language)} — ${h(t.languageLabel)}">${icon('globe')}${h(t.language)}</a>
        <button class="theme-toggle" type="button" data-theme-toggle aria-label="${h(t.darkMode)}" aria-pressed="false" title="${h(t.darkMode)}" hidden>${icon('moon')}${icon('sun')}</button>
        <a class="header-contact" href="${anchor('contact')}" data-nav="contact">${icon('mail')} ${h(t.contact)}</a>
        <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="main-nav" aria-label="${h(t.menu)}" data-open-label="${h(t.menu)}" data-close-label="${h(t.closeMenu)}" data-menu hidden>${icon('menu', 'menu-open-icon')}${icon('close', 'menu-close-icon')}<span class="sr-only">${h(t.menu)}</span></button>
      </div>
    </div>
  </header>`;
}

function footer(profile, t, omitStats) {
  const visitors =
    profile.visitorStats?.enabled && !omitStats
      ? `<section class="container visitor-stats" aria-label="${h(t.visitorLabel)}" data-visitors data-site-origin="${h(profile.url)}" data-local-label="${h(t.visitorLocal)}" data-loading-label="${h(t.visitorLoading)}" data-error-label="${h(t.visitorError)}"><dl class="visitor-values"><div><dt>${h(t.visitors)}</dt><dd data-visitor-count>—</dd></div><div><dt>${h(t.views)}</dt><dd data-view-count>—</dd></div></dl><p class="visitor-status" data-visitor-status role="status">${h(t.visitorNoScript)}</p><a class="visitor-provider" href="https://busuanzi.ibruce.info/" ${external}>Busuanzi ${icon('external')}</a></section>`
      : '';
  return `<footer class="site-footer">${visitors}<div class="container footer-inner"><a class="footer-brand" href="#top">${summitMark()}<span>${h(profile.name)}</span></a><p>© ${profile.copyrightStart}–${new Date().getUTCFullYear()} ${h(profile.name)}</p><a class="back-top" href="#top">${h(t.backTop)} ${icon('arrow')}</a></div></footer>`;
}

export function renderPage({
  profile,
  publications,
  projects = [],
  arena,
  locale = 'en',
  basePath = '',
  assets,
  notFound = false,
  report,
  index,
  project,
}) {
  const copy = profile.locales[locale];
  const isHome = !(notFound || project || report || index);
  const t = ui[locale];
  const home = `${basePath}/${locale === 'zh' ? 'zh/' : ''}`;
  const localizedPath = (language) => {
    if (project) return projectPath(project.id, language, basePath);
    if (report) return technicalReportPath(report.id, language, basePath);
    if (index) return researchIndexPath(index, language, basePath);
    return `${basePath}/${language === 'zh' ? 'zh/' : ''}`;
  };
  const routes = { en: localizedPath('en'), zh: localizedPath('zh') };
  const canonical = profile.url + routes[locale];
  const indexTitle = index === 'paper-arena' ? arenaCopy[locale].title : index === 'open-research' ? t.openReports : index === 'research' ? t.projectDirectory : index === 'technical-reports' ? t.reports : t.openSource;
  const indexDescription = index === 'paper-arena' ? arenaCopy[locale].description : index === 'open-research' ? t.openIntro : index === 'research' ? t.projectsDescription : index === 'technical-reports' ? t.reportsDescription : t.codeDescription;
  const reportCopy = report?.technicalReport.locales[locale];
  const title = project ? `${project.title[locale]} · ${profile.name}` : report ? `${reportCopy.title ?? report.title} · ${t.report}`
    : index ? `${indexTitle} · ${profile.name}` : `${profile.name} · ${copy.role}`;
  const description = project ? project.summary[locale] : report ? reportCopy.summary
    : index ? indexDescription : copy.description;
  const article = report?.technicalReport.article;
  const figure = reportPreview(report?.technicalReport)?.figure;
  const shareImage = figure ?? { file: `assets/social-card${locale === 'zh' ? '.zh' : ''}.png`, width: 1200, height: 630 };
  const shareAlt = figure?.alt[locale] ?? `${profile.name} · ${copy.heroStatement.join(locale === 'zh' ? '' : ' ')}`;
  const orderedPapers = [...publications].sort((a, b) => (b.acceptedDate || b.postedDate || '').localeCompare(a.acceptedDate || a.postedDate || ''));
  const documents = projects.flatMap(p => p.reports);
  const localeCode = locale === 'zh' ? 'zh-CN' : 'en';
  const person = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: canonical,
    inLanguage: localeCode,
    mainEntity: {
      '@type': 'Person',
      name: profile.name,
      url: `${profile.url}${basePath}/`,
      description: copy.description,
      jobTitle: copy.identity,
      email: `mailto:${profile.email}`,
      sameAs: [profile.github, profile.scholar, profile.huggingFace].filter(Boolean),
      knowsAbout: copy.research.map(item => item.title),
    },
  };
  const name = report ? reportCopy.title ?? report.title : project ? project.title[locale] : indexTitle;
  const structured = report ? {
    '@context': 'https://schema.org', '@type': report.documentType === 'paper-companion' || report.venue ? 'Article' : 'Report',
    '@id': canonical, headline: name, inLanguage: localeCode, description, version: article?.version,
    datePublished: article?.published, dateModified: article?.updated,
    author: report.authors.map(name => ({ '@type': 'Person', name })),
    ...(report.manuscriptPdf ? { about: { '@type': 'ScholarlyArticle', name: report.title, url: profile.url + basePath + '/' + report.manuscriptPdf } } : {}),
    ...(report.venue ? { about: { '@type': 'ScholarlyArticle', name: report.title,
      ...(report.publicationUrl ? { url: report.publicationUrl } : {}) } } : {}),
    ...(report.projectId ? { isPartOf: { '@type': 'WebPage', '@id': profile.url + projectPath(report.projectId, locale, basePath) } } : {}),
  } : project || index ? { '@context': 'https://schema.org', '@type': project ? 'WebPage' : 'CollectionPage',
    '@id': canonical, name, inLanguage: localeCode, description } : person;
  const main = notFound
    ? `<main id="main" class="error-page container" tabindex="-1"><p class="eyebrow">404 / ${h(profile.name)}</p><h1>${h(t.notFound)}</h1><p>${h(t.notFoundText)}</p><a class="button button-dark" href="${home}">${h(t.returnHome)}${icon('arrow')}</a></main>`
    : project ? renderProject(project, t, locale, home, basePath)
    : report ? renderReport(report, t, locale, home, basePath)
    : index === 'paper-arena' ? renderArena(arena, locale, basePath, profile, assets.arenaData)
    : index === 'open-research' ? openReports(projects,t,locale,basePath,'page')
    : index === 'research' ? renderProjects(projects, profile.featured, t, locale, home, basePath)
    : index === 'technical-reports' ? renderReportIndex(projects.length ? documents : orderedPapers, profile.featured, t, locale, basePath)
    : index === 'open-source' ? renderCodeIndex(projects, orderedPapers, profile.featured, t, locale, basePath) :
      renderHome({ profile, publications, orderedPapers, projects, arena, t, locale, basePath, assets });
  return `<!doctype html>
<html lang="${localeCode}">
<head>
  <meta charset="utf-8">
  ${index === 'paper-arena' ? `<meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'sha256-${appearanceHash}'; style-src 'self' 'unsafe-inline'; form-action 'none'; base-uri 'none'; object-src 'none'">` : ''}
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${notFound ? '404 · ' : ''}${h(title)}</title>
  <meta name="description" content="${h(description)}">
  ${report ? `<meta name="author" content="${h(report.authors.join(', '))}">` : ''}
  <meta name="theme-color" content="#fcfbf7">
  <meta name="color-scheme" content="light">
  ${appearance(basePath, isHome)}
  ${notFound ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${h(canonical)}">\n  <link rel="alternate" hreflang="en" href="${h(profile.url + routes.en)}">\n  <link rel="alternate" hreflang="zh-CN" href="${h(profile.url + routes.zh)}">\n  <link rel="alternate" hreflang="x-default" href="${h(profile.url + routes.en)}">`}
  <meta property="og:type" content="${report ? 'article' : 'website'}">
  <meta property="og:site_name" content="${h(profile.name)}">
  <meta property="og:title" content="${h(title)}">
  <meta property="og:description" content="${h(description)}">
  <meta property="og:locale" content="${locale === 'zh' ? 'zh_CN' : 'en_US'}">
  <meta property="og:url" content="${h(canonical)}">
  <meta property="og:image" content="${h(`${profile.url}${basePath}/${shareImage.file}`)}">
  <meta property="og:image:width" content="${shareImage.width}">
  <meta property="og:image:height" content="${shareImage.height}">
  <meta property="og:image:alt" content="${h(shareAlt)}">
  ${article ? `<meta property="article:published_time" content="${h(article.published)}">
  <meta property="article:modified_time" content="${h(article.updated)}">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${basePath}/assets/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="${basePath}/favicon.ico" sizes="any">
  <link rel="apple-touch-icon" href="${basePath}/assets/apple-touch-icon.png">
  <link rel="manifest" href="${basePath}/site.webmanifest">
  <link rel="stylesheet" href="${basePath}/assets/${assets.css}">
  ${(project || report || index) && assets.researchCss ? `<link rel="stylesheet" href="${basePath}/assets/${assets.researchCss}">` : ''}
  ${index === 'paper-arena' && assets.arenaCss ? `<link rel="stylesheet" href="${basePath}/assets/${assets.arenaCss}">` : ''}
  ${assets.experienceCss ? `<link rel="stylesheet" href="${basePath}/assets/${assets.experienceCss}">` : ''}
  ${isHome && assets.homeCss ? `<link rel="stylesheet" href="${basePath}/assets/${assets.homeCss}">` : ''}
  ${[...(assets.sharedImports ?? []), ...(isHome ? assets.homeImports ?? [] : [])]
    .map(name => `<link rel="modulepreload" href="${basePath}/assets/${name}">`).join('\n  ')}
  ${report && !report.venue && article ? `<meta name="citation_title" content="${h(report.manuscriptPdf ? report.title : name)}">
  ${report.manuscriptPdf ? `<meta name="citation_pdf_url" content="${h(profile.url + basePath + '/' + report.manuscriptPdf)}">` : ''}
  ${report.authors.map(author => `<meta name="citation_author" content="${h(author)}">`).join('\n  ')}
  <meta name="citation_publication_date" content="${h(article.published)}">` : ''}
  ${notFound ? '' : `<script type="application/ld+json">${JSON.stringify(structured).replace(/</g, '\\u003c')}</script>`}
  <script type="module" src="${basePath}/assets/${assets.js}"></script>
  ${isHome && assets.homeJs ? `<script type="module" src="${basePath}/assets/${assets.homeJs}"></script>` : ''}
  ${index === 'paper-arena' && assets.arenaJs ? `<script type="module" src="${basePath}/assets/${assets.arenaJs}"></script>` : ''}
</head>
<body id="top" data-locale="${locale}" data-copy-success="${h(t.copied)}" data-copy-failed="${h(t.copyFailed)}">
  <a class="skip-link" href="#main">${h(t.skip)}</a>
  ${header(profile, t, locale, basePath, {
    away: Boolean(notFound || project || report || index),
    alternate: routes[locale === 'en' ? 'zh' : 'en'],
    currentIndex: project ? 'research' : report ? 'technical-reports' : index,
    onReport: Boolean(report || project),
  })}
  ${main}
  ${footer(profile, t, notFound || index === 'paper-arena')}
  <div class="toast" role="status" aria-live="polite" aria-atomic="true" data-toast></div>
  <dialog class="copy-dialog" data-copy-dialog aria-labelledby="copy-title"><div class="copy-dialog-heading"><h2 id="copy-title">${h(t.copyTitle)}</h2><button type="button" data-close-copy aria-label="${h(t.done)}">${icon('close')}</button></div><p>${h(t.copyFailed)}</p><label class="sr-only" for="copy-fallback-text">${h(t.copyTitle)}</label><textarea id="copy-fallback-text" readonly rows="6"></textarea><button class="button button-dark" type="button" data-close-copy>${h(t.done)}${icon('check')}</button></dialog>
</body>
</html>\n`;
}
