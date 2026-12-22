/* Kira Iuliia Tselishcheva, white portfolio site.
   Routes (hash): #/ home, #/culture #/design #/crossover reels (optional ?role=production), #/p/<id> project, #/about */
(async () => {
const VERSION = window.KIRA_VERSION || 'main';
const getJSON = u => fetch(u).then(r => r.json());
const [content, BORDERS] = await Promise.all([getJSON('data/content.json'), getJSON('data/geo/borders.json')]);
const app = document.getElementById('app');

const DIRS = ['culture', 'design', 'crossover'];
/* no colour: each direction has a mark. design = dot, culture = ring, crossover = dot inside a ring */
const MARK_INK = '#1a1a1a', MARK_DIM = '#c6c6c6';
function drawMark(sel, dir, x, y, r, color) {
  const g = sel.append('g').attr('class', 'pt');
  if (dir === 'design') g.append('circle').attr('cx', x).attr('cy', y).attr('r', r).attr('fill', color);
  else if (dir === 'culture') g.append('circle').attr('cx', x).attr('cy', y).attr('r', r).attr('fill', '#fff').attr('stroke', color).attr('stroke-width', 1.1);
  else { g.append('circle').attr('cx', x).attr('cy', y).attr('r', r + 1.5).attr('fill', '#fff').attr('stroke', color).attr('stroke-width', 1.1);
         g.append('circle').attr('cx', x).attr('cy', y).attr('r', Math.max(1.6, r * .45)).attr('fill', color); }
  return g;
}
const mark = (dir, px = 10) => {
  const c = px / 2, r = c - 1;
  const body = dir === 'design' ? `<circle cx="${c}" cy="${c}" r="${r * .62}" fill="currentColor"/>`
    : dir === 'culture' ? `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="currentColor" stroke-width="1"/>`
    : `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="${c}" cy="${c}" r="${r * .38}" fill="currentColor"/>`;
  return `<svg class="mk" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}" aria-hidden="true">${body}</svg>`;
};
const ROLES = ['all', 'art direction', 'production', 'management'];
const visible = c => VERSION === 'israel' || c.version !== 'israel';
const CITIES = Object.fromEntries(Object.entries(content.cities).filter(([, c]) => visible(c)));
const ALL = content.chapters.filter(visible);
const WORK = ALL.filter(c => !c.education);
const P = content.person;
const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch]));
const years = c => c.from == null ? '' : c.to == null ? 'since ' + c.from : c.from === c.to ? '' + c.from : c.from + '–' + c.to;
const byNewest = (a, b) => (b.from ?? 0) - (a.from ?? 0) || (b.to ?? 9999) - (a.to ?? 9999);
const inDir = d => WORK.filter(c => c.direction === d).sort(byNewest);
const pad = n => String(n).padStart(2, '0');
const thumb = src => src.replace(/\/([^/]+)$/, '/t/$1'); // small copies for previews

/* ---------- map ---------- */
const land = topojson.feature(BORDERS, BORDERS.objects[Object.keys(BORDERS.objects)[0]]);
const SIDE = {spb: 'r', msk: 'r', kgd: 'l', mil: 'l', esp: 'l', rom: 'l', nap: 'b', mne: 'r', mes: 't', tbs: 'r', tlv: 'r'};
const landCache = {};
function drawMap(el, {w = 300, h = 400, only = null, active = null, labels = false} = {}) {
  if (!el) return;
  el.innerHTML = '';
  const svg = d3.select(el).append('svg').attr('class', 'map').attr('width', w).attr('height', h).attr('aria-hidden', 'true');
  const pts = Object.entries(CITIES).filter(([, c]) => !c.noMap); // far places (USA) stay off the Europe map
  const m = labels ? 70 : 28;
  const proj = d3.geoConicConformal().parallels([38, 58]).rotate([-22, 0]);
  proj.fitExtent([[m, 30], [w - m, h - 30]], {type: 'MultiPoint', coordinates: pts.map(([, c]) => [c.lon, c.lat])});
  const uid = 'm' + Math.random().toString(36).slice(2, 7), defs = svg.append('defs');
  const rg = defs.append('radialGradient').attr('id', uid + 'g');
  rg.append('stop').attr('offset', '55%').attr('stop-color', '#fff');
  rg.append('stop').attr('offset', '100%').attr('stop-color', '#000');
  defs.append('mask').attr('id', uid).append('rect').attr('width', w).attr('height', h).attr('fill', `url(#${uid}g)`);
  const key = `${w}x${h}x${m}`; // the land outline is the slowest part: compute once per size
  if (!landCache[key]) landCache[key] = d3.geoPath(proj)(land);
  svg.append('path').attr('class', 'b').attr('mask', `url(#${uid})`).attr('d', landCache[key]);
  const g = svg.append('g');
  pts.forEach(([id, c]) => {
    const chs = WORK.filter(x => x.city === id && (!only || x.direction === only));
    const [x, y] = proj([c.lon, c.lat]);
    if (!chs.length) { g.append('circle').attr('cx', x).attr('cy', y).attr('r', 1.6).attr('fill', '#d6d6d6'); return; }
    const dirs = [...new Set(chs.map(x => x.direction))];
    const dir = only || (dirs.length > 1 ? 'crossover' : dirs[0]);
    const r = chs.length >= 6 ? 5 : chs.length >= 3 ? 4 : 3;
    const isA = active === id;
    drawMark(g, dir, x, y, isA ? r + 1 : r, active && !isA ? MARK_DIM : MARK_INK).append('title').text(c.name);
    if (labels || isA) {
      const sd = SIDE[id] || 'r', o = r + (isA ? 9 : 7);
      const t = g.append('text').attr('class', 'maplabel').text(c.name);
      if (sd === 'l') t.attr('text-anchor', 'end').attr('x', x - o).attr('y', y + 3);
      else if (sd === 'b') t.attr('text-anchor', 'middle').attr('x', x).attr('y', y + o + 8);
      else if (sd === 't') t.attr('text-anchor', 'middle').attr('x', x).attr('y', y - o - 2);
      else t.attr('x', x + o).attr('y', y + 3);
    }
  });
}
const mobile = () => matchMedia('(max-width:1200px)').matches;
const mapSize = big => mobile() ? {w: Math.min(innerWidth - 32, 360), h: 260} : big ? {w: 300, h: 400} : {w: 220, h: 200};

/* ---------- shared pieces ---------- */
function top(current, back) {
  const links = DIRS.map(d => d === current
    ? (back ? `<a class="s here" href="${back}">${mark(d, 9)}${d}</a>` : `<span class="s here">${mark(d, 9)}${d}</span>`)
    : `<a class="s" href="#/${d}">${d}</a>`).join('');
  return `<nav class="top"><a class="s name" href="#/">${esc(P.name)}</a>${links}</nav>`;
}
// groups that sit side by side, written with two spaces in content.json
const spans = t => String(t).split(/\s{2,}/).map(x => `<span>${esc(x)}</span>`).join('');
const DEGREES = [...content.education.filter(e => e.degree).reverse(), ...content.education.filter(e => !e.degree)]; // newest first, courses last
const email = (P.contacts || []).find(c => c.label === 'EMAIL');
const footer = () => `<footer class="bottom"><a class="s" href="#/about">about</a><a class="s" href="#/about">education</a>${(content.graphic || []).length ? '<a class="s" href="#/graphic">graphic design</a>' : ''}${email ? `<a class="s" href="mailto:${esc(email.value)}">${esc(email.value)}</a>` : ''}</footer>`;

/* ---------- views ---------- */
const YEARS = new Date().getFullYear() - 2017;
// key projects under a direction on the home page; each opens its own page
const key = d => {
  const cs = ((content.highlights || {})[d] || []).map(id => WORK.find(c => c.id === id)).filter(Boolean);
  return cs.length ? `<span class="key row">${cs.map(c => `<span class="n" data-go="#/p/${c.id}">${esc(c.title)}</span>`).join('')}</span>` : '';
};
function home() {
  const rows = DIRS.map(d => `<a class="dir" href="#/${d}">
      ${mark(d, 16)}<span class="w">${d.toUpperCase()}</span>
      <span class="meta row s"><span>${esc(content.directions[d])}</span><span>${pad(inDir(d).length)} projects</span></span>
      ${key(d)}</a>`).join('');
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  app.innerHTML = `<div class="page home long view">
    <main class="main"><header class="intro"><h1>${esc(P.name)}</h1><div class="tag row s">${spans(P.tagline)}</div><p>${esc(P.lead)}</p>
        <div class="yrs row s"><span class="v">${words[YEARS] || YEARS} years of practice</span><span class="v">since 2017</span></div></header>
      <div class="dirs">${rows}</div>
      ${(content.trusted || []).length ? `<section class="sec"><h2>Trusted by</h2><div class="row stack">${content.trusted.map(t => `<a class="n" href="#/p/${esc(t.id)}">${esc(t.name)}</a>`).join('')}</div></section>` : ''}
      <section class="sec"><h2>Education</h2><a class="items" href="#/about">${DEGREES.filter(e => e.degree).map(e => `<span class="pair"><span class="n">${esc(e.degree)}</span><span class="s">${esc(e.title)}</span></span>`).join('')}</a></section></main>
    <aside class="side"><div id="map"></div></aside>${footer()}</div>`;
  app.querySelectorAll('[data-go]').forEach(k => k.onclick = e => { e.preventDefault(); e.stopPropagation(); go(k.dataset.go); });
  drawMap(document.getElementById('map'), {...mapSize(true), labels: true});
}

let reel = null;
function reelView(dir, role, keep) {
  const base = inDir(dir);
  const roles = ROLES.filter(r => r === 'all' || base.some(c => c.tags.includes(r)));
  if (!roles.includes(role)) role = 'all';
  const CH = base.filter(c => role === 'all' || c.tags.includes(role));
  const STEP = 21, R = mobile() ? 330 : 420;
  app.innerHTML = `<div class="page view">${top(dir)}
    <main class="main">
      ${roles.length > 1 ? `<div class="filters">${roles.map(r => `<button class="s${r === role ? ' on' : ''}" data-r="${r}">${r}</button>`).join('')}</div>` : ''}
      <div class="drum" id="drum"><div class="cyl" id="cyl">${CH.map((c, i) => `
        <a class="it" href="#/p/${c.id}" data-i="${i}" style="transform:rotateX(${-i * STEP}deg) translateZ(${R}px)">
          <span class="c"><span class="y s">${years(c)}</span>
          <span class="t">${mark(c.direction, 12)}${esc(c.title)}</span>
          <span class="sub"><span class="s role">${esc(c.role)}</span>
          <span class="tg s">${c.tags.map(t => `<span>${t}</span>`).join('')}</span></span></span></a>`).join('')}</div></div>
      <div class="peek" id="peek"></div>
    </main>
    <aside class="side"><div id="map"></div></aside>
    <footer class="bottom"><span class="s">${pad(CH.length)} projects</span><span class="s">${mobile() ? 'swipe the reel' : 'scroll the reel'}</span><span class="s">${mobile() ? 'tap to open' : 'click to open'}</span></footer></div>`;
  app.querySelectorAll('.filters button').forEach(b => b.onclick = () => go(`#/${dir}${b.dataset.r === 'all' ? '' : '?role=' + encodeURIComponent(b.dataset.r)}`, true));
  const its = [...app.querySelectorAll('.it')];
  let cur = CH.findIndex(c => c.id === keep);
  if (cur < 0) cur = Math.max(0, CH.findIndex(c => c.photos.length));
  function set(i) {
    cur = Math.max(0, Math.min(CH.length - 1, i));
    document.getElementById('cyl').style.transform = `translateZ(${-R}px) rotateX(${cur * STEP}deg)`;
    its.forEach((el, j) => { const dd = Math.abs(j - cur); el.classList.toggle('on', j === cur); el.style.opacity = dd > 4 ? 0 : 1 - dd * .2; el.style.pointerEvents = dd > 3 ? 'none' : ''; });
    const c = CH[cur];
    if (!c) return;
    document.getElementById('peek').innerHTML = c.photos.slice(0, 4).map(p => `<img src="${esc(thumb(p.src))}" alt="" decoding="async">`).join('');
    document.getElementById('peek').onclick = () => go('#/p/' + c.id);
    drawMap(document.getElementById('map'), {...mapSize(true), only: dir, active: c.city});
    history.replaceState(null, '', `#/${dir}${role === 'all' ? '' : '?role=' + encodeURIComponent(role)}${role === 'all' ? '?' : '&'}at=${c.id}`);
  }
  its.forEach((el, j) => el.addEventListener('click', e => { if (j !== cur) { e.preventDefault(); set(j); } }));
  reel = {step: d => set(cur + d), open: () => CH[cur] && go('#/p/' + CH[cur].id)};
  const drum = document.getElementById('drum');
  let ty = null;
  drum.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, {passive: true});
  drum.addEventListener('touchmove', e => { if (ty == null) return; const dy = ty - e.touches[0].clientY; if (Math.abs(dy) > 70) { set(cur + (dy > 0 ? 1 : -1)); ty = e.touches[0].clientY; } }, {passive: true});
  set(cur);
}

// a photo entry with video plays the clip, its src is the poster frame
const media = (p, title) => p.video
  ? `<video src="${esc(p.video)}" poster="${esc(p.src)}" autoplay muted loop playsinline controls preload="metadata"></video>`
  : `<img src="${esc(p.src)}" alt="${esc(p.caption || title)}">`;

function project(id) {
  const c = ALL.find(x => x.id === id);
  if (!c) return home();
  const list = c.education ? [c] : inDir(c.direction), i = list.indexOf(c);
  const prev = list[i - 1], next = list[i + 1];
  const city = CITIES[c.city] || content.cities[c.city] || {};
  const place = [c.group || (c.venues || []).map(v => v.name).join(', '), city.name].filter(Boolean).filter((v, k, a) => a.indexOf(v) === k).join(', ');
  const n = c.photos.length, has = n > 0;
  const back = c.education ? '#/about' : `#/${c.direction}?at=${c.id}`;
  app.innerHTML = `<div class="page proj view${has ? '' : ' nophoto'}">${top(c.direction, back)}
    <a class="s backbar" href="${back}">← ${c.education ? 'about' : 'back to the reel'}</a>
    <main class="main">${has ? `<div class="hero" id="hero"${c.frame ? ` style="--f:${c.frame}"` : ''}>${media(c.photos[0], c.title)}</div>
      <div class="thumbs" style="--c:${n > 5 ? Math.ceil(n / 2) : n}">${c.photos.length > 1 ? c.photos.map((p, k) => `<img class="th${k ? '' : ' on'}" src="${esc(thumb(p.src))}" data-k="${k}" alt="" loading="lazy" decoding="async">`).join('') : ''}</div>` : ''}</main>
    <section class="info">
      <h1>${esc(c.title)}</h1>
      <span class="s role">${esc(c.role)}</span>
      <p>${esc(c.text)}</p>
      <div class="facts s">
        ${years(c) ? `<span>year</span><span class="v">${years(c)}</span>` : ''}
        ${c.tags.length ? `<span>work</span><span class="v">${c.tags.join(', ')}</span>` : ''}
        ${place ? `<span>place</span><span class="v">${esc(place)}</span>` : ''}
      </div>
      <div id="map"></div>
    </section>
    <footer class="bottom">${prev ? `<a class="s" href="#/p/${prev.id}">← ${esc(prev.title)}</a>` : ''}<a class="s" href="#/${c.direction}?at=${c.id}">back to the reel</a>${next ? `<a class="s" href="#/p/${next.id}">${esc(next.title)} →</a>` : ''}</footer></div>`;
  app.querySelectorAll('.th').forEach(t => { const p = c.photos[t.dataset.k]; t.onmouseenter = () => { new Image().src = p.src; }; t.onclick = () => { document.getElementById('hero').innerHTML = media(p, c.title); app.querySelectorAll('.th').forEach(x => x.classList.toggle('on', x === t)); }; });
  drawMap(document.getElementById('map'), {...mapSize(false), only: c.direction, active: c.city});
  if (has) setTimeout(() => c.photos.slice(1, 3).forEach(p => { new Image().src = p.src; }), 800);
  reel = {step: d => { const t = d > 0 ? next : prev; if (t) go('#/p/' + t.id); }, open: () => {}};
}

function about() {
  app.innerHTML = `<div class="page long view">${top(null)}
    <main class="main about">
      <section class="sec"><h1>About</h1><p>${esc(P.about)}</p></section>
      <section class="sec"><h2>Education</h2>
        <div class="edu">${DEGREES.map(e => `<span class="s">${esc(e.years)}</span><span class="pair"><span class="n">${esc(e.degree || e.detail)}</span><span class="s">${esc(e.title)}, ${esc(e.place)}</span></span>`).join('')}</div></section>
      ${content.skills ? `<section class="sec"><h2>Hard skills</h2>
        <div class="edu">${content.skills.hard.map(h => `<span class="s">${esc(h.area)}</span><span class="n">${esc(h.tools)}</span>`).join('')}</div></section>
      <section class="sec"><h2>Soft skills</h2>
        <div class="items">${content.skills.soft.map(t => `<span class="n">${esc(t)}</span>`).join('')}</div></section>` : ''}
      ${email ? `<section class="sec"><h2>Contact</h2><a class="n" href="mailto:${esc(email.value)}">${esc(email.value)}</a></section>` : ''}
    </main>
    <aside class="side"><div id="map"></div></aside>${footer()}</div>`;
  drawMap(document.getElementById('map'), {...mapSize(true), labels: true});
}

// posters, logos and websites; a tile opens the work large, a click anywhere closes it
function graphic() {
  const G = content.graphic || [];
  app.innerHTML = `<div class="page view">${top(null)}
    <main class="main gd">
      <h1>Graphic design</h1>
      <div class="gdgrid">${G.map((g, i) => `<figure data-i="${i}"><img src="${esc(thumb(g.src))}" alt="${esc(g.title)}" loading="lazy" decoding="async">
        <figcaption><span class="n">${esc(g.title)}</span><span class="s">${esc(g.kind)}</span>${g.url ? `<a class="s v" href="${esc(g.url)}" target="_blank" rel="noopener">visit site</a>` : ''}${g.project ? `<a class="s v" href="#/p/${esc(g.project)}">see project</a>` : ''}</figcaption></figure>`).join('')}</div>
      ${(content.sites || []).length ? `<section class="sec"><h2>Websites</h2>
      <div class="items">${content.sites.map(w => `<div class="pair"><a class="n" href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.title)} ↗</a><span class="s">${esc(w.kind)}</span>${w.project ? `<a class="s v" href="#/p/${esc(w.project)}">see project</a>` : ''}</div>`).join('')}</div></section>` : ''}
    </main>${footer()}</div>`;
  app.querySelectorAll('.gdgrid img').forEach(im => im.onclick = () => {
    const g = G[im.parentNode.dataset.i];
    const lb = document.createElement('div'); lb.className = 'lb view';
    lb.innerHTML = `<img src="${esc(g.src)}" alt="${esc(g.title)}"><span class="s">${esc(g.title)}</span>`;
    lb.onclick = () => lb.remove(); document.body.appendChild(lb);
  });
}

/* ---------- router ---------- */
// setting location.hash fires hashchange, which renders; rendering here too drew every page twice (a visible blink)
function go(h, replace) {
  if (replace) { history.replaceState(null, '', h); route(); return; }
  if (location.hash === h) route(); else location.hash = h;
}
function route() {
  reel = null;
  const [path, q] = (location.hash.slice(1) || '/').split('?');
  const qs = new URLSearchParams(q || '');
  const parts = path.split('/').filter(Boolean);
  if (DIRS.includes(parts[0])) reelView(parts[0], qs.get('role') || 'all', qs.get('at'));
  else if (parts[0] === 'p' && parts[1]) project(parts[1]);
  else if (parts[0] === 'about') about();
  else if (parts[0] === 'graphic') graphic();
  else home();
  if (parts[0] !== DIRS.find(d => d === parts[0])) scrollTo(0, 0);
}
addEventListener('hashchange', route);
let lock = 0;
// the wheel adds up small trackpad deltas; one step per notch or swipe, then a pause that swallows the trackpad's inertia
let acc = 0, lastWheel = 0;
addEventListener('wheel', e => {
  if (!reel || !document.getElementById('drum')) return;
  e.preventDefault();
  const now = Date.now(), quiet = now - lastWheel > 180;
  lastWheel = now;
  if (now < lock && !quiet) return; // still the same gesture, or its inertia
  if (quiet) acc = 0;
  acc += (e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 30 : 1);
  if (Math.abs(acc) < 60) return;
  reel.step(acc > 0 ? 1 : -1);
  acc = 0; lock = now + 650;
}, {passive: false});
addEventListener('keydown', e => {
  if (e.key === 'Escape') { const lb = document.querySelector('.lb'); if (lb) { lb.remove(); return; } go('#/'); }
  if (!reel) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); reel.step(1); }
  if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); reel.step(-1); }
  if (e.key === 'Enter' && document.getElementById('drum')) reel.open();
});
// re-render only when the width really changes: on phones the address bar hides on scroll and fires resize,
// which used to redraw the whole page with its fade-in
let rt, lastW = innerWidth;
addEventListener('resize', () => {
  clearTimeout(rt);
  rt = setTimeout(() => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    document.body.classList.add('still'); route();
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('still')));
  }, 250);
});
route();

/* ---------- petrol sheen: small iridescent drops that follow the cursor smoothly ---------- */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce), (hover: none)').matches) return;
  const cv = document.createElement('canvas'); cv.id = 'oil'; document.body.appendChild(cv);
  const ctx = cv.getContext('2d'), S = .4; // low-res canvas, CSS blur smooths it
  const fit = () => { cv.width = Math.ceil(innerWidth * S); cv.height = Math.ceil(innerHeight * S); };
  fit(); addEventListener('resize', fit);
  // pre-rendered rainbow rings: drawing an image is far cheaper than a new gradient per frame
  const R = 32, SPR = Array.from({length: 18}, (_, n) => {
    const c = document.createElement('canvas'); c.width = c.height = R * 2;
    const g = c.getContext('2d'), h = n * 20, gr = g.createRadialGradient(R, R, 0, R, R, R);
    [[0, h, 1], [.3, h + 70, 1], [.55, h + 150, .95], [.8, h + 230, .6], [1, h + 300, 0]]
      .forEach(([o, hh, a]) => gr.addColorStop(o, `hsla(${hh},85%,70%,${a})`));
    g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2); return c;
  });
  const LIFE = 1800, MAX = 60, drops = [];
  let tx = null, ty = 0, x = 0, y = 0, hue = 0, raf = 0;
  addEventListener('pointermove', e => {
    if (tx === null) { x = e.clientX * S; y = e.clientY * S; }
    tx = e.clientX * S; ty = e.clientY * S;
    if (!raf) raf = requestAnimationFrame(tick);
  }, {passive: true});
  function tick(now) {
    if (tx !== null) {
      // ease toward the pointer and lay drops along the way, so the trail is continuous
      const nx = x + (tx - x) * .22, ny = y + (ty - y) * .22, dist = Math.hypot(nx - x, ny - y);
      const steps = Math.min(4, Math.floor(dist / 3));
      for (let k = 1; k <= steps; k++) {
        hue = (hue + 1) % 18;
        drops.push({x: x + (nx - x) * k / steps, y: y + (ny - y) * k / steps, t: now, s: hue, r: 5 + Math.random() * 3});
      }
      x = nx; y = ny;
      while (drops.length > MAX) drops.shift();
    }
    ctx.clearRect(0, 0, cv.width, cv.height);
    while (drops.length && now - drops[0].t > LIFE) drops.shift();
    for (const d of drops) {
      const k = (now - d.t) / LIFE, r = d.r * (1 + k * 1.6);
      ctx.globalAlpha = .55 * (1 - k) * (1 - k);
      ctx.drawImage(SPR[(d.s + (k * 4 | 0)) % 18], d.x - r, d.y - r, r * 2, r * 2);
    }
    const moving = tx !== null && Math.hypot(tx - x, ty - y) > .5;
    raf = drops.length || moving ? requestAnimationFrame(tick) : 0;
  }
})();
})();
