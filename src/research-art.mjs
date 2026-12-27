// Three schematic plates, not experimental plots. The embedded palettes inherit
// the page's color-scheme, so one cached SVG per paper covers both themes.
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const round = n => +n.toFixed(2);
const ink = 'var(--ink)', hot = 'var(--hot)', page = 'var(--page)';
const point = (x, y, r, fill = ink) =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${r}" fill="${fill}"/>`;
const path = (d, stroke = ink, width = 1, opacity = 1) =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"/>`;
const cross = (x,y) => path(`M${x-4} ${y}h8m-4 -4v8`, ink, .95, .55);
const marker = (x, y, color = ink) =>
  `<circle cx="${x}" cy="${y}" r="7" stroke="${color}" stroke-width=".8"/>` + point(x, y, 3.6, color);

function plate([paper, tone, night, light], drawing) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 204" fill="none">
    <style>
      :root { --base:${paper}; --ink:${tone}; --page:#fffdf6; --hot:#e95720; --shadow:#35485a }
      @media (prefers-color-scheme:dark) {
        :root { --base:${night}; --ink:${light}; --page:#1c2a38; --hot:#ff8748; --shadow:#000 }
      }
    </style>
    <defs>
      <pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse">
        ${point(6, 6, .75)}
      </pattern>
      <pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
        ${path('M1 0v3', ink, .9)}
      </pattern>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stop-color="${page}" stop-opacity=".35"/>
        <stop offset="1" stop-color="${page}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="480" height="204" fill="var(--base)"/>
    <rect width="480" height="204" fill="url(#sky)"/>
    <rect width="480" height="204" fill="url(#grid)" opacity=".23"/>
    ${drawing}
  </svg>`;
}

// A scored passage stands out among four candidate documents.
function passages() {
  const sheet = (i) => {
    const selected = i === 1;
    const top = i === 0;
    const y = 67 + 26 * i;
    const lines = [75,100,91,96,72,102,66,93,98].map((w, j) =>
      path(`M12 ${25+5.7*j}h${w}`, selected ? '#fffaf0' : ink, 1.25, .8)).join('');
    return `<g transform="matrix(1 -.4 1 .44 137 ${y})">
      <rect y="5" x="-5" width="124" height="82" fill="var(--shadow)" opacity=".13"/>
      <rect width="124" height="82" fill="${selected ? hot : page}" stroke="${ink}" stroke-width="1.4"/>
      ${path('M12 13h35', selected ? '#fffaf0' : ink, 4)}
      ${top ? path('M85 12h24M85 15h16', ink, 1.2) + path('M12 42h65M12 48h44', hot, 5.8, .55) : ''}
      ${lines}
    </g>`;
  };
  const guides = path('M28 111 203 41M277 166 452 96M41 135 152 183M337 23l104 45', ink, .75, .38);
  const trail = path('M38 81H85L137 93M343 77l53-21h53', ink, 1.35);
  return plate(['#dce6ee','#263f5b','#1b3044','#b7d4ee'], `
    ${guides}${cross(77,46)}${cross(402,142)}
    <g stroke-dasharray="3 4">
      ${path('M137 54v112M261 8v94M343 35v116M219 97v93', ink, 1, .55)}
      ${path('M98 156h82M292 34h47', ink, 1, .55)}
    </g>
    ${repeat(4,i=>sheet(3-i))}
    ${trail}${marker(73,81,hot)}${marker(410,56)}
    ${point(137,93,3.4,hot)}${point(343,77,3.4,hot)}
    ${point(98,156,2.4)}${point(339,34,2.4)}
  `);
}

// An exploded program of fitted blocks with one example substituted.
function structure() {
  const block = (x, y, active = false) => {
    const tile = active ? hot : page;
    return `<g transform="translate(${x} ${y})" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round">
      <path d="M0 0l-23 11v25l23 11 23-11V11Z" fill="${tile}"/>
      <path d="M-23 11 0 22v25l-23-11Z" fill="${ink}" fill-opacity=".15"/>
      <path d="M23 11 0 22v25l23-11Z" fill="${ink}" fill-opacity=".4"/>
      <path d="M23 11 0 22v25l23-11Z" fill="url(#hatch)" opacity=".8"/>
    </g>`;
  };
  let cubes = '';
  for (let layer = 0; layer < 3; layer++) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        if (layer === 2 && (col === 2 || row === 2)) continue;
        if (layer === 1 && col === 2 && row === 0) continue;
        const x = 229 + 26 * (col-row);
        const y = 88 + 12.5 * (row+col) - 30 * layer;
        cubes += block(x, y);
      }
    }
  }
  return plate(['#f0e4d2','#4a3a2f','#332b27','#ebd5be'], `
    <g opacity=".52">
      ${repeat(5, i => path(`M${44+i*32} 190l312-150M${60+i*32} 24l312 150`, ink, .72))}
    </g>
    <g stroke-dasharray="3 4">
      ${path('M229 9v182M151 47v100M308 17v120M355 62v77M112 57v66', ink, .9, .65)}
    </g>
    ${cross(65,136)}${cross(376,158)}${cross(401,39)}
    ${path('M41 84h71l68 34M280 103l75 36h87', ink, 1.2)}
    ${marker(112,84)}${marker(355,139,hot)}
    ${cubes}
    <g stroke-dasharray="3 3">
      ${path('M259 79l30-22m-7 32 30-21m-9 33 32-23', ink, 1.1)}
    </g>
    ${block(312,27,true)}
    ${point(151,47,2)}${point(355,62,2)}${point(307,108,2)}
  `);
}

// Two alternative retrieval paths pass through the same decision.
function paired() {
  const curve = (i, lower) => {
    const f = i / 16;
    const sign = lower ? -1 : 1;
    const level = v => round(102 + sign * v);
    return `M-8 ${level(42*f-20)}
      C58 ${level(85*f-15)} 76 ${level(-78+44*f)} 138 ${level(-70+42*f)}
      S241 ${level(33+47*f)} 311 ${level(30+38*f)}
      S396 ${level(-77+46*f)} 488 ${level(-33+44*f)}`;
  };
  const field = lower => repeat(17, i => path(curve(i, lower), lower ? hot : ink, 1.15, .96));
  const nodes = [[138,32,ink],[138,172,hot],[311,72,hot],[311,132,ink]];
  return plate(['#e1e8e6','#24444c','#1c3034','#b3d7d6'], `
    ${path('M-3 102h486', ink, .85, .45)}
    <g stroke-dasharray="3 4">${path('M138 16v172M311 16v172M44 52l389 112M44 164 433 52', ink, .8, .5)}</g>
    ${cross(54,42)}${cross(425,156)}
    ${field(true)}${field(false)}
    ${nodes.map(([x,y,color]) => `<circle cx="${x}" cy="${y}" r="7" fill="${page}" stroke="${color}"/>` + point(x,y,4.5,color)).join('')}
    ${marker(231,102)}
  `);
}

export const researchArt = {
  'decision-sufficiency': passages(),
  'program-structure-certificates': structure(),
  'pair-id': paired(),
};
