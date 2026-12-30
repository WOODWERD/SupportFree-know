// Builds the pages and guide.json: node tools/build.mjs (from the repo root)
// The techniques live once, in support-free/library.js. Topics are listed in TOPICS below.
import { readFileSync as read, writeFileSync as write } from 'node:fs';
const rd = (f) => read(new URL(f, import.meta.url), 'utf8');
const out = (f, s) => write(new URL('../' + f, import.meta.url), s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const VERSION = 'x0.1.0';
const HOME = 'https://woodwerd.github.io/know-3d-printing/';

const js = rd('../support-free/library.js');
const { LIB, CATS, SRC } = new Function(js.slice(js.indexOf('const H='), js.indexOf('\nfunction pivot')) + '\nreturn {LIB,CATS,SRC}')();

// One entry per topic. `groups` and `items` are what the front page shows.
const TOPICS = [
  {
    id: 'support-free',
    name: 'Printing without supports',
    say: `${LIB.length} ways to shape, turn, split or bridge a part so it needs no support material. Open one to change its sizes, step through the layers and see what holds itself up.`,
    note: 'Not test-printed yet. The results come from geometry alone, so print a small test piece before you rely on one.',
    open: 'Start with the basic rule',
    first: 'ledge',
    groups: CATS.map(([id, name]) => ({
      name,
      items: LIB.filter((l) => l.cat === id).map((l) => ({ id: l.id, name: l.name, say: l.say, rules: l.rules, sources: l.src.map((s) => ({ name: SRC[s][0], url: SRC[s][1] })) })),
    })),
    more: [['slicer', 'Slicer settings that help', 'What to switch on or off in Bambu Studio and OrcaSlicer.']],
  },
];

const page = (up, title, desc, path, css, body, scripts) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${HOME}${path}">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${up}favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${up}apple-touch-icon.png">
<link rel="stylesheet" href="${up}tokens.css">
<link rel="stylesheet" href="${up}shared.css">
<link rel="stylesheet" href="${css}">
<script>try{var t=localStorage.getItem("woodwerd.theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}</script>
</head>
<body>
<div class="bench">
${rd('strip.html')}
<header class="top">
  <div class="brand">
    <h1>Know 3D Printing</h1>
    <span class="by">Design it to print</span>
    <span class="by mono">· ${VERSION}</span>
  </div>
  <div class="leds">
    <a class="guidelink" href="${up}AGENTS.md">For AI agents</a>
    ${rd('theme.html').trim()}
  </div>
</header>

${body}
${rd('footer.html')}</div>
<script src="${up}chrome.js"></script>
${scripts}</body>
</html>
`;

const item = (t, i) => `<li><a href="${t.id}/#${i.id}"><img src="${t.id}/img/${i.id}.webp" width="440" height="330" alt="" loading="lazy"><span><b>${esc(i.name)}</b><small>${esc(i.say)}</small></span></a></li>`;
const topic = (t) => `<section class="topic" id="${t.id}">
<div class="topichead"><h3>${esc(t.name)}</h3><p>${esc(t.say)}</p>
<p class="note">${esc(t.note)}</p>
<p><a class="go" href="${t.id}/#${t.first}">${esc(t.open)}</a></p></div>
${t.groups.map((g) => `<h4>${esc(g.name)}</h4>\n<ul class="items">\n${g.items.map((i) => item(t, i)).join('\n')}\n</ul>`).join('\n')}
<h4>Also in this topic</h4>
<ul class="more">${t.more.map(([h, n, s]) => `<li><a href="${t.id}/#${h}"><b>${esc(n)}</b><small>${esc(s)}</small></a></li>`).join('')}</ul>
</section>`;

out('index.html', page('', 'Know 3D Printing: how to design parts that print well', 'Plain guides to 3D printing you can read and try instead of hunting through a video. First topic: 19 ways to design parts that need no supports.', '', 'front.css',
  `<main class="front">
<section class="intro"><h2>What prints well, and how to design for it</h2>
<p>3D printing know-how you can look up in a minute and try on the spot, instead of hunting for it in a video. Each entry says what to do, why it works and where the rule comes from.</p></section>
${TOPICS.map(topic).join('\n')}
<section class="ask"><h2>Know a trick that belongs here?</h2>
<p>New topics get added as they are worked out. <a href="https://github.com/WOODWERD/know-3d-printing/issues">Suggest one on GitHub</a>, or tell us how a test print came out.</p></section>
</main>
`, ''));

out('support-free/index.html', page('../', 'Support-free 3D printing: 19 ways to design parts without supports', 'Interactive library of ways to 3D print parts without support material. Change the sizes, step through the layers and see what holds itself up, bridges or hangs in the air.', 'support-free/', 'page.css',
  rd('support-free.src.html'), '<script src="../vendor/three-r128.min.js"></script>\n<script src="library.js"></script>\n'));

out('guide.json', JSON.stringify({ name: 'Know 3D Printing', version: VERSION, home: HOME, license: 'MIT', topics: TOPICS.map((t) => ({ id: t.id, name: t.name, about: t.say, caution: t.note, groups: t.groups.map((g) => ({ name: g.name, items: g.items.map((i) => ({ ...i, url: `${HOME}${t.id}/#${i.id}` })) })) })) }, null, 1) + '\n');
console.log(`built ${LIB.length} techniques`);
