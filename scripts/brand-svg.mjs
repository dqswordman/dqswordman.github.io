import { writeFile } from 'node:fs/promises';
import { escapeHtml as h, loadContent } from '../src/content.mjs';

const { profile } = await loadContent(new URL('../', import.meta.url));
const { heroStatement, identity, role } = profile.locales.en;
const source = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="paper">
      <stop offset="0" stop-color="#faf8ef"/>
      <stop offset=".31" stop-color="#faf8ef" stop-opacity=".96"/>
      <stop offset=".66" stop-color="#faf8ef" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#faf8ef"/>
  <image width="1200" height="630" preserveAspectRatio="xMidYMid slice" href="mountain-dawn.webp"/>
  <rect width="1200" height="630" fill="url(#paper)"/>
  <path stroke="#ae422a" stroke-width="2" d="M70 126h41"/>
  <g font-family="Arial, sans-serif">
    <text x="128" y="132" font-size="16" letter-spacing="2.4" fill="#9e3821">${h(identity.toUpperCase())}</text>
    <text x="70" y="457" font-size="22" fill="#18352f">${h(role)}</text>
    <text x="70" y="550" font-size="18" fill="#355245">${h(new URL(profile.url).hostname)}</text>
  </g>
  <g font-family="Georgia, serif" fill="#15342d">
    <text x="65" y="261" font-size="100" letter-spacing="-5">${h(profile.name)}</text>
    <text x="68" y="339" font-size="40" letter-spacing="-1">${h(heroStatement[0])}</text>
    <text x="68" y="390" font-size="40" letter-spacing="-1" font-style="italic" fill="#983821">${h(heroStatement[1])}</text>
  </g>
</svg>\n`;

await writeFile(new URL('../public/assets/social-card.svg', import.meta.url), source);
console.log('Rasterize social-card.svg with its adjacent landscape at 1200×630 to refresh social-card.png.');
