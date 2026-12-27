import { writeFile, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { escapeHtml as h, loadContent, supportedLocales } from '../src/content.mjs';
import { summitPaths } from '../src/components.mjs';

const { profile } = await loadContent(new URL('../', import.meta.url));
const asset = name => new URL('../public/assets/' + name, import.meta.url);
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#18222b"/>
  <g transform="translate(6 12) scale(1.1)" fill="#fffaf0">${summitPaths}</g>
</svg>\n`;

function card(locale) {
  const { heroStatement, identity, role } = profile.locales[locale];
  const zh = locale === 'zh';
  const serif = 'Georgia, Noto Serif SC, Songti SC, SimSun, serif';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" lang="${locale}">
  <defs>
    <linearGradient id="paper">
      <stop offset="0" stop-color="#faf5ec"/>
      <stop offset=".42" stop-color="#faf5ec" stop-opacity=".99"/>
      <stop offset=".53" stop-color="#faf5ec" stop-opacity=".2"/>
      <stop offset=".58" stop-color="#faf5ec" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="sky" x2="0" y2="1">
      <stop offset=".08" stop-color="#faf5ec"/>
      <stop offset=".24" stop-color="#faf5ec" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#faf5ec"/>
  <image x="54" y="66" width="1269" height="564" href="summit-day.webp"/>
  <rect width="1200" height="630" fill="url(#paper)"/>
  <rect width="1200" height="630" fill="url(#sky)"/>
  <g transform="translate(64 521) scale(.97)" fill="#18222b">${summitPaths}</g>
  <circle cx="73" cy="121" r="6" fill="#f05a25"/>
  <g font-family="Arial, Noto Sans SC, Microsoft YaHei, sans-serif">
    <text x="93" y="128" font-size="${zh ? 21 : 17}" font-weight="600" letter-spacing="2.2" fill="#18222b">${h(identity.toUpperCase())}</text>
    <text x="65" y="445" font-size="23" fill="#364656">${h(role)}</text>
    <text x="122" y="545" font-size="20" fill="#364656">${h(new URL(profile.url).hostname)}</text>
  </g>
  <g font-family="${serif}" fill="#18222b">
    <text x="61" y="250" font-size="90" letter-spacing="-4.5">${h(profile.name)}</text>
    <text x="65" y="330" font-size="40" letter-spacing="${zh ? 0 : -1}">${h(heroStatement[0])}</text>
    <text x="65" y="383" font-size="40" letter-spacing="${zh ? 0 : -1}" font-style="${zh ? 'normal' : 'italic'}" fill="#b1411b">${h(heroStatement[1])}</text>
  </g>
</svg>\n`;
}

const cards = supportedLocales.map(locale => [locale === 'zh' ? 'social-card.zh' : 'social-card', card(locale)]);
await writeFile(asset('favicon.svg'), icon);
for (const [name, svg] of cards) await writeFile(asset(name + '.svg'), svg);

// Optional authoring step. CI and normal site builds use the committed files.
if (process.argv.includes('--png')) {
  const require = createRequire(import.meta.url);
  const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    const scene = await readFile(asset('summit-day.webp'));
    const render = async (name, svg) => {
      await page.setContent('<style>body{margin:0}svg{display:block}</style>' + svg);
      await page.evaluate(() => document.fonts.ready);
      await writeFile(asset(name + '.png'), await page.screenshot({ omitBackground: true }));
    };
    for (const [name, svg] of cards) {
      await render(name, svg.replace('summit-day.webp', 'data:image/webp;base64,' + scene.toString('base64')));
    }
    await page.setViewportSize({ width: 180, height: 180 });
    await render('apple-touch-icon', icon);
  } finally {
    await browser.close();
  }
} else {
  console.log('Use --png with Playwright and Chromium to refresh PNGs.');
}
