import { escapeHtml as h } from './content.mjs';

const paths = {
  moon: '<path d="M20.7 13.6A9 9 0 0 1 10.4 3.3a9 9 0 1 0 10.3 10.3Z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  'hugging-face': '<circle cx="12" cy="10.6" r="8.3"/><g fill="currentColor" stroke="none"><circle cx="8.9" cy="9" r="1.1"/><circle cx="15.1" cy="9" r="1.1"/></g><path d="M9.3 12q2.7 3.2 5.4 0M8 18.3l-1-2.2c-.6-1.4.7-1.9 1.6-.8l2.1 2.7c1.9 3-1.5 4.9-5.1 3.1l-3.2-2c-.9-.7-.4-1.8.8-1.4l2.2 1-3.2-3c-.8-1 .2-1.8 1.1-1.1l2.9 2.1-2-3c-.5-1 .6-1.5 1.4-.6L8 16m8 2.3 1-2.2c.6-1.4-.7-1.9-1.6-.8L13.3 18c-1.9 3 1.5 4.9 5.1 3.1l3.2-2c.9-.7.4-1.8-.8-1.4l-2.2 1 3.2-3c.8-1-.2-1.8-1.1-1.1l-2.9 2.1 2-3c.5-1-.6-1.5-1.4-.6L16 16" />',
  scholar: '<path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v6q6 5 12 0v-6M22 9v7"/>',
  branch: '<path d="M9 21v-3c0-1 .4-1.6 1-2-3-.35-6-1.25-6-6 0-1.5.55-2.6 1.4-3.5C5 5.6 4.8 4.1 5.5 3c1 0 2.65.75 3.6 1.4 2-.52 3.9-.52 5.8 0C16 3.65 17.5 3 18.5 3c.6 1.1.55 2.6.1 3.5C19.55 7.5 20 8.6 20 10c0 4.75-3.1 5.65-6 6 .7.6 1 1.25 1 2.3V21M9 19c-4 1-3.8-2.5-6-3"/>',
  layers: '<path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  external: '<path d="M7 17 17 7M7 7h10v10"/>',
  down: '<path d="M12 4v16M6 14l6 6 6-6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  lock: '<rect x="4.5" y="10" width="15" height="11" rx="2.4"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
  chart:
    '<path d="M4 4v16h16M8 15l4-5 4 3 5-8"/><circle cx="8" cy="15" r="1"/><circle cx="12" cy="10" r="1"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6.5c4 2 10 2 14 0M5 17.5c4-2 10-2 14 0"/>',
  award: '<circle cx="12" cy="8" r="5"/><path d="m8 12-2 9 6-3 6 3-2-9"/>',
  book: '<path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15"/>',
  code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18"/>',
  print: '<path d="M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7zM17 11h1"/>',
};

export function icon(name, className = '') {
  if (!paths[name]) throw new Error(`Unknown icon: ${name}`);
  return `<svg class="icon ${h(className)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

export function monogram() {
  return '<svg class="monogram" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="m5 12 5 17 6-14 6 14 4-17M26 12h3a8.5 8.5 0 0 1 0 17h-3" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M26 12v17" stroke="currentColor" stroke-width="1.8"/></svg>';
}

// The sun and two ridgelines are shared with the app icon and link previews.
export const summitPaths = `<circle cx="36" cy="8" r="5.4" fill="#f35b25"/>
    <path d="M0 31 14.8 11.4l3.5 4L25.2 4 47 31H34.4L25 11.1l2 9.4-3-1.2-8.9 11.8-6.5-.1 8.1-12.2-2.1-2.7-9.9 15Z"/>
    <path d="m18.7 31 5.9-8.1 6.6 8.1z"/>`;

export function summitMark() {
  return `<svg class="summit-mark" viewBox="0 0 48 36" fill="currentColor" aria-hidden="true">${summitPaths}</svg>`;
}

// Abstract layers of time, drawn for this site; this is not a geographic map.
export function historyField() {
  const layers = Array.from({ length: 17 }, (_, i) => {
    const y = 75 + i * 21;
    return `<path d="M-30 ${y} C100 ${y - 82} 185 ${y + 106} 290 ${y + 5} S470 ${y - 110} 610 ${y + 8}"/>`;
  }).join('');
  return `<svg class="h-book-field" viewBox="0 0 560 480" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width=".7" opacity=".26">${layers}</g><path d="M-30 243C100 161 185 349 290 248S470 133 610 251" stroke="#d4b98c" stroke-width="1.5" opacity=".75"/><g fill="#d4b98c"><circle cx="138" cy="248" r="3"/><circle cx="294" cy="244" r="4"/><circle cx="443" cy="193" r="3"/></g><path d="M294 214v-16m-8 8h16" stroke="#d4b98c" opacity=".7"/></svg>`;
}
