{
// Set to false to open the branches to everyone without the follow step.
const GATE = true, WAIT = 5;
const $ = id => document.getElementById(id), T = window.TREE, B = T.branches, TAU = Math.PI * 2;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const LEAF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1C19 7 20 15 12 23 4 15 5 7 12 1Z"/></svg>';

// ---- skills: the same skill on two branches shares one key, so it lights up on both
const lit = new Set(load('skilltree.lit', []));
B.forEach((b, bi) => { b.i = bi; b.about = b.x; b.s = b.s.map((a, i) => ({ n: a[0], d: a[1], r: a[2], u: a[3], st: a[4], c: a[5], tool: a[6], b: bi, i,
  k: a[0] + '|' + a[2] + (a[5].includes('-a codex') ? '|x' : '') })) });
const known = new Map(); B.forEach(b => b.s.forEach(s => known.has(s.k) || known.set(s.k, s)));
for (const k of lit) if (!known.has(k)) lit.delete(k);
const done = new Set(load('skilltree.done', []).filter(k => lit.has(k)));
// short stable id of a skill, used in shared links
const sid = k => { let h = 5381; for (const c of k) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return (h % 1679616).toString(36).padStart(4, '0') };
const bySid = new Map([...known.keys()].map(k => [sid(k), k]));
const GOALS = window.GOALS.map(([t, x, st]) => ({ t, x, st: st.map(([b, n, why]) => ({ why, s: B.find(q => q.t === b)?.s.find(q => q.n === n) })).filter(q => q.s) }));
const learned = new Set(load('skilltree.learned', [])), me = { level: 'new', lang: '', ...load('skilltree.me', {}) }, LESSONS = 6 * B.length;
B.forEach(b => { b.c = window.COURSES[b.t]; b.f = b.c.l.map((_, i) => ({ b, i, k: b.t + '|' + i })) });
const RANKS = [[0, 'Seed'], [1, 'Sprout'], [10, 'Sapling'], [25, 'Young tree'], [60, 'Old oak'], [150, 'Forest']];
const rank = n => RANKS.filter(r => n >= r[0]).pop()[1];
const starNum = s => parseFloat(s.st || 0) * (/k$/.test(s.st) ? 1000 : 1);
let soundOn = load('skilltree.sound', true), agent = load('skilltree.agent', ''), kind = 'all', sort = 'order', guest = null, route = null;
let open = load('skilltree.open', false) || !GATE;

// ---- grow the tree (world units; trunk foot at 0,0; up is negative)
const rnd = (seed => () => (seed = seed * 16807 % 2147483647) / 2147483647)(77);
let wood, tall, box;
function outline([x0, y0, x1, y1, x2, y2, w0, w1], part) {
  const L = [], R = []; w0 *= .35 + .65 * part; w1 *= part;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16 * part, u = 1 - t, x = u*u*x0 + 2*u*t*x1 + t*t*x2, y = u*u*y0 + 2*u*t*y1 + t*t*y2;
    const dx = u*(x1-x0) + t*(x2-x1), dy = u*(y1-y0) + t*(y2-y1), d = Math.hypot(dx, dy) || 1, w = (w0 + (w1-w0)*t) / 2;
    L.push([x - dy/d*w, y + dx/d*w]); R.unshift([x + dy/d*w, y - dx/d*w]);
  }
  const q = new Path2D(); L.concat(R).forEach((a, i) => i ? q.lineTo(...a) : q.moveTo(...a)); q.closePath();
  const a = L[16], b = R[0], e = new Path2D(); e.arc((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, 0, TAU); return [q, e];
}
function taper(p, ...a) { const d = birth[1]; p.push({ a, t0: birth[0], d, full: outline(a, 1) }) }
let birth = [0, 1];
function grow() {
  tall = innerWidth < innerHeight * .8;
  const H = tall ? 1050 : 790, W = tall ? 560 : 960, sum = B.reduce((a, b) => a + b.s.length + 14, 0);
  let run = 0;
  B.forEach((b, i) => {
    b.R = 17 * Math.sqrt(b.s.length) + 16;
    const share = b.s.length + 14, a = Math.PI * (1.04 - 1.08 * (run + share/2) / sum); run += share;
    const f = i % 2 ? .92 : .5;
    b.x = Math.cos(a) * W * f; b.y = -430 - Math.max(0, Math.sin(a)) * H * f;
  });
  for (let n = 0; n < 500; n++) {
    for (const b of B) { b.x *= tall ? .994 : .9985; b.y += (-(tall ? 1000 : 760) - b.y) * (tall ? .002 : .005) }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1, o = a.R + b.R + 36 - d;
      if (o > 0) { dx *= o / d / 2; dy *= o / d / 2; a.x -= dx; a.y -= dy; b.x += dx; b.y += dy }
    }
    for (const b of B) b.y = Math.min(b.y, -330 - b.R);
  }
  wood = []; const p = wood, fork = -250; birth = [0, 700];
  taper(p, 0, 40, -22, -120, 0, fork, 118, 74);
  for (const s of [-1, 1]) taper(p, s*30, -30, s*70, 0, s*170, 26, 60, 8);
  T.limbs.forEach((_, l) => {
    const k = B.filter(b => b.l === l), w = k.reduce((a, b) => a + b.s.length, 0);
    const mx = k.reduce((a, b) => a + b.x * b.s.length, 0) / w, my = k.reduce((a, b) => a + b.y * b.s.length, 0) / w;
    const jx = mx * .5, jy = fork + (my - fork) * .5;
    birth = [520 + l * 60, 700]; taper(p, 0, fork + 16, mx * .1, fork + (jy - fork) * .7, jx, jy, 50, 28);
    k.forEach(b => {
      birth = [1080 + l * 60, 700]; b.t0 = 1600 + l * 60 + rnd() * 300; taper(p, jx, jy, (jx + b.x) / 2 + (b.y - jy) * .12, (jy + b.y) / 2 + 30, b.x, b.y, 24, 8);
      const n = 5 + Math.round(b.R / 24);
      birth = [b.t0, 500]; for (let i = 0; i < n; i++) { const a = i / n * TAU + .4, r = b.R * .84; taper(p, b.x, b.y, b.x + Math.cos(a + .35) * r * .5, b.y + Math.sin(a + .35) * r * .5, b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 6, 1.5) }
    });
  });
  B.forEach(b => b.s.forEach((s, i) => {
    const a = i * 2.39996 + b.i, r = 17 * Math.sqrt(i + .6);
    s.x = b.x + Math.cos(a) * r; s.y = b.y + Math.sin(a) * r; s.a = a + Math.PI / 2 + (rnd() - .5) * .9; s.z = 25 + rnd() * 7; s.tone = rnd() * 3 | 0; s.ph = rnd() * 6;
  }));
  B.forEach(b => b.f.forEach(f => { const a = f.i / 6 * TAU - Math.PI / 2 + .3; f.x = b.x + Math.cos(a) * (b.R + 9); f.y = b.y + Math.sin(a) * (b.R + 9) }));
  box = { l: Math.min(...B.map(b => b.x - b.R)), r: Math.max(...B.map(b => b.x + b.R)), t: Math.min(...B.map(b => b.y - b.R)), b: 40 };
}

// ---- drawing
const bySize = [...B].sort((a, b) => b.s.length - a.s.length);
const cv = $('sky'), g = cv.getContext('2d'), cam = { x: 0, y: -500, k: .5 }, aim = { x: 0, y: -500, k: .5 };
const shape = new Path2D('M0-.52C.36-.2.36.2 0 .52-.36.2-.36-.2 0-.52Z'), TONES = ['#7d0f0a', '#8f150e', '#6a0b08'];
const embers = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), v: .3 + Math.random(), r: 1 + Math.random() * 2 }));
const mouse = { x: -1e4, y: 0, v: 0 }, born = still ? -1e6 : performance.now() + 150, AGE = 4200;
let cur = null, hot = null, mode = '', dpr = 1, dirty = true, found = null, burst = [];
const narrow = () => innerWidth <= 760;
function view() { // the part of the window the tree may use
  const on = $('side').classList.contains('on'), h = innerHeight - 65;
  const full = on && (mode === 'find' || mode === 'mine') && innerWidth < 1700; // the title stays, so keep the tree below it
  if (narrow()) return on ? { x: 0, y: 8, w: innerWidth, h: innerHeight * .36 - 12 } : { x: 0, y: 172, w: innerWidth, h: h - 172 };
  const top = full ? 280 : 14; return { x: 0, y: top, w: innerWidth - (on ? 430 : 0), h: h - top };
}
function home() {
  const v = view(), w = box.r - box.l, h = box.b - box.t;
  // on wide screens the title sits in the top left corner, so the crown is centred a little to the right of it
  const pad = !narrow() && !$('side').classList.contains('on') ? Math.min(370, innerWidth * .26) : 0;
  aim.k = Math.min((v.w - pad - 20) / w, v.h / h); aim.x = (box.l + box.r) / 2 - (v.x + pad + (v.w - pad) / 2 - innerWidth / 2) / aim.k;
  aim.y = box.b - (v.y + v.h - innerHeight / 2) / aim.k; dirty = true;
}
function focus(b) {
  const v = view(); aim.k = Math.min(2.6, Math.min(v.w, v.h) / (b.R * 2.25));
  aim.x = b.x - (v.x + v.w / 2 - innerWidth / 2) / aim.k; aim.y = b.y - (v.y + v.h / 2 - innerHeight / 2) / aim.k; dirty = true;
}
const refit = () => cur ? focus(cur) : home();
function size() {
  dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  if (!wood || tall !== innerWidth < innerHeight * .8) grow();
  refit(); if (!size.done) { Object.assign(cam, aim); size.done = 1 }
}
const screen_ = () => ({ g, cam, W: innerWidth, H: innerHeight, dpr, poster: false });
const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 3;
function draw(t, { g, cam, W, H, dpr, poster } = screen_()) {
  const age = poster ? 1e6 : t - born, on_ = guest || lit, warm = Math.min(1, on_.size / 60);
  const k = cam.k, ox = W / 2 - cam.x * k, oy = H / 2 - cam.y * k;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#d8231a'; g.fillRect(0, 0, W, H);
  // low sun behind the crown: it climbs and brightens as the tree fills up
  const sun = ease(age / 1800), sy = oy + ((tall ? -900 : -640) * sun - 160 * warm) * k, sr = (tall ? 820 : 800) * k * (.6 + .4 * sun);
  g.fillStyle = '#e02f23'; g.beginPath(); g.arc(ox, sy, sr * (1.12 + .2 * warm), 0, TAU); g.fill();
  g.fillStyle = `rgb(${228 + 22 * warm},${58 + 52 * warm},${43 + 18 * warm})`; g.beginPath(); g.arc(ox, sy, sr, 0, TAU); g.fill();
  g.fillStyle = '#ffd9b8'; for (const e of embers) { const y = ((e.y - t * .00002 * e.v) % 1 + 1) % 1; g.globalAlpha = .55 * y; g.beginPath(); g.arc((e.x + Math.sin(t * .0003 + e.y * 9) * .01) * W, y * H, e.r, 0, TAU); g.fill() } g.globalAlpha = 1;
  g.setTransform(dpr * k, 0, 0, dpr * k, ox * dpr, oy * dpr); g.fillStyle = '#120504';
  for (const p of wood) { const u = ease((age - p.t0) / p.d); if (u) for (const q of u === 1 ? p.full : outline(p.a, u)) g.fill(q) }
  g.beginPath(); g.ellipse(0, 90, 2600, 74, 0, 0, TAU); g.fill(); g.fillRect(-9000, 88, 18000, 9000);
  for (const b of B) {
    const X = b.x * k + ox, Y = b.y * k + oy, R = b.R * k + 20; if (X + R < 0 || X - R > W || Y + R < 0 || Y - R > H) continue;
    const faint = !poster && (cur && cur !== b) || (hot && !cur && (hot.b.i ?? hot.b) !== b.i && !found && !route);
    for (const s of b.s) {
      const pop = ease((age - b.t0 - 260 - s.i * 9) / 420); if (!pop) continue;
      const on = on_.has(s.k), fruit = on && !guest && done.has(s.k), hit = found && found.has(s.k), h = hot === s, sway = still ? 0 : Math.sin(t * .0011 + s.ph + s.x * .006) * .11 + gust(s.x * k + ox, s.y * k + oy, s.ph, t);
      const z = s.z * pop * (h ? 1.45 : on ? 1.38 : 1), a = s.a + sway, c = Math.cos(a) * z * k * dpr, n = Math.sin(a) * z * k * dpr;
      g.globalAlpha = poster ? 1 : found ? (hit ? 1 : .35) : faint ? (on ? .75 : .55) : 1;
      if (on) { g.setTransform(dpr, 0, 0, dpr, (s.x * k + ox) * dpr, (s.y * k + oy) * dpr); const al = g.globalAlpha; g.globalAlpha = al * .16; g.fillStyle = '#fff3df'; g.beginPath(); g.arc(0, 0, z * k * .85, 0, TAU); g.fill(); g.globalAlpha = al }
      g.setTransform(c, n, -n, c, (s.x * k + ox) * dpr, (s.y * k + oy) * dpr);
      g.fillStyle = on ? '#fff3df' : hit || h ? '#ff9a6b' : TONES[s.tone]; g.fill(shape);
      if (fruit) { g.setTransform(dpr, 0, 0, dpr, (s.x * k + ox) * dpr, (s.y * k + oy) * dpr); const q = z * k * .3; g.fillStyle = '#ffc33d'; g.beginPath(); g.arc(0, q * .5, Math.max(q, 2), 0, TAU); g.fill(); g.fillStyle = '#fff0b8'; g.beginPath(); g.arc(-q * .35, q * .2, q * .25, 0, TAU); g.fill() }
      else if (k > .9) { g.lineWidth = .025; g.strokeStyle = on ? '#d8a58a' : '#c4382d'; g.beginPath(); g.moveTo(0, -.4); g.lineTo(0, .5); g.stroke() }
    }
  }
  // flowers are lessons: closed pink ones are waiting, open cream ones are learned
  for (const b of B) { const bloom = ease((age - b.t0 - 900) / 700); if (!bloom) continue;
    g.globalAlpha = poster ? 1 : cur && cur !== b || found ? .4 : 1;
    for (const f of b.f) {
      const on = !guest && learned.has(f.k), z = (on ? 17 : 11.5) * (hot === f ? 1.4 : 1) * bloom, sw = still ? 0 : Math.sin(t * .0009 + f.i + b.x) * .15;
      g.setTransform(dpr * k, 0, 0, dpr * k, (f.x * k + ox) * dpr, (f.y * k + oy) * dpr); g.fillStyle = on ? '#fff3df' : '#ffa58c'; g.beginPath();
      for (let p = 0; p < 5; p++) { const a = p / 5 * TAU + sw, X = Math.cos(a) * z * .55, Y = Math.sin(a) * z * .55; g.moveTo(X + z * .48, Y); g.arc(X, Y, z * .48, 0, TAU) } g.fill();
      g.fillStyle = on ? '#ffc33d' : '#7d0f0a'; g.beginPath(); g.arc(0, 0, z * .3, 0, TAU); g.fill();
    } }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1;
  for (const p of burst) { const u = (t - p.t) / 700; if (u >= 1) continue; g.globalAlpha = 1 - u; g.strokeStyle = '#fff3df'; g.lineWidth = 3 * (1 - u) + .5; g.beginPath(); g.arc(p.s.x * k + ox, p.s.y * k + oy, (14 + 70 * u) * Math.max(k, .5), 0, TAU); g.stroke() }
  burst = burst.filter(p => t - p.t < 700); g.globalAlpha = 1;
  if (route && !poster) drawRoute(t, k, ox, oy);
  if (age < AGE - 900) return;
  // branch names sit under their own foliage; big branches first, a name that would cover another is left out
  g.textAlign = 'center'; g.textBaseline = 'middle'; const put = route && !poster ? stops(k, ox, oy).map(p => [...p, 15, 15]) : [];
  if (!cur || poster) for (const b of bySize) {
    const fs = Math.max(poster ? W / 100 : narrow() ? 11 : 13, Math.min(17, b.R * k * .3)); g.font = `700 ${fs}px "Instrument Sans",sans-serif`;
    const w = g.measureText(b.t).width / 2 + 7, h = fs * .8, x = b.x * k + ox;
    const y = [.8, 0, -.8].map(f => (b.y + b.R * f) * k + oy).find(y => !put.some(p => Math.abs(p[0] - x) < p[2] + w && Math.abs(p[1] - y) < p[3] + h));
    if (y == null) continue; put.push([x, y, w, h]);
    g.fillStyle = '#120504'; g.beginPath(); g.roundRect(x - w, y - h, w * 2, h * 2, 6); g.fill(); g.fillStyle = '#fff3df'; g.fillText(b.t, x, y + 1);
  }
}
// leaves lean away when the pointer sweeps past
const gust = (x, y, ph, t) => { if (mouse.v < .02) return 0; const d = Math.hypot(x - mouse.x, y - mouse.y); return d > 150 ? 0 : Math.sin(t * .012 + ph) * mouse.v * (1 - d / 150) };
function stops(k, ox, oy) { // numbers sit on their leaves, pushed apart where leaves are close
  const p = route.st.map(q => [q.s.x * k + ox, q.s.y * k + oy]);
  for (let n = 0; n < 60; n++) for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) { let dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1]; const d = Math.hypot(dx, dy) || 1, o = 36 - d; if (o > 0) { dx = (dx || 1) * o / d / 2; dy = dy * o / d / 2; p[i][0] -= dx; p[i][1] -= dy; p[j][0] += dx; p[j][1] += dy } }
  return p;
}
function drawRoute(t, k, ox, oy) {
  const p = stops(k, ox, oy); if (!p.length) return;
  g.lineWidth = narrow() ? 3 : 4; g.lineCap = 'round'; g.strokeStyle = '#fff3df'; g.setLineDash([1, 9]); g.lineDashOffset = still ? 0 : -t * .02; g.beginPath(); g.moveTo(...p[0]);
  for (let i = 1; i < p.length; i++) { const [a, b] = [p[i-1], p[i]]; g.quadraticCurveTo((a[0] + b[0]) / 2 + (b[1] - a[1]) * .18, (a[1] + b[1]) / 2 - Math.abs(b[0] - a[0]) * .18, ...b) } g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 14px "Instrument Sans",sans-serif';
  p.forEach((a, i) => { const on = lit.has(route.st[i].s.k); g.fillStyle = on ? '#fff3df' : '#120504'; g.strokeStyle = '#fff3df'; g.lineWidth = 2; g.beginPath(); g.arc(a[0], a[1], 13, 0, TAU); g.fill(); g.stroke(); g.fillStyle = on ? '#120504' : '#fff3df'; g.fillText(i + 1, a[0], a[1] + 1) });
}
let last = 0;
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden || (!dirty && (still || t - last < 32))) return; last = t;
  const e = still ? 1 : .13; let m = 0;
  for (const q of ['x', 'y', 'k']) { const d = aim[q] - cam[q]; cam[q] += d * e; m += Math.abs(d) * (q === 'k' ? 1000 : 1) } dirty = m > .5; if (!dirty) Object.assign(cam, aim);
  mouse.v *= .95; if (t - born < AGE) dirty = true; draw(t);
}

// ---- panel
const side = $('side'), count = b => b.s.filter(s => lit.has(s.k)).length;
let list = [];
function item(s, where, why) {
  const i = list.push(s) - 1;
  return `<li class="s" data-i="${i}"><button class="leaf" data-lit="${i}" aria-pressed="${lit.has(s.k)}"${done.has(s.k) ? ' data-fruit' : ''} aria-label="Light ${esc(s.n)}">${LEAF}</button><div><b>${why ? esc(why) : esc(s.n)}</b><p>${why ? `<span class="nm">${esc(s.n)}.</span> ` : ''}${esc(s.d)}</p><div class="meta">${s.tool ? '<span>Tool</span>' : ''}${s.st ? `<span>${esc(s.st)} stars</span>` : ''}${where ? `<span>${esc(B[s.b].t)}</span>` : ''}<button data-copy="${i}">Copy install</button><button data-teach="${i}">Learn it</button><a href="${esc(s.u)}" target="_blank" rel="noopener">Source</a><button data-done="${i}" ${lit.has(s.k) ? '' : 'hidden'}>${done.has(s.k) ? 'Installed' : 'Mark installed'}</button></div></div></li>`;
}
function show(html) { side.innerHTML = html; side.classList.add('on'); side.querySelector('ul')?.scrollTo(0, 0) }
const X = '<button class="x" data-x aria-label="Close">×</button>';
const filt = b => `<div class="tools">${b.some(s => s.tool) && b.some(s => !s.tool) ? `<select id="kind" aria-label="Show"><option value="all">Skills and tools</option><option value="skill">Skills only</option><option value="tool">Tools only</option></select>` : ''}<select id="sort" aria-label="Order"><option value="order">Suggested order</option><option value="stars">Most stars first</option></select></div>`;
const pick = (b) => { const a = b.filter(s => kind === 'all' || !b.some(q => q.tool) || !b.some(q => !q.tool) || (kind === 'tool') === !!s.tool); return sort === 'stars' ? [...a].sort((x, y) => starNum(y) - starNum(x)) : a };
function wire(again) { for (const [id, set] of [['kind', v => kind = v], ['sort', v => sort = v]]) { const e = $(id); if (e) { e.value = id === 'kind' ? kind : sort; e.onchange = () => { set(e.value); again(); $(id)?.focus() } } } }
const anchor = h => { try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search) } catch {} };
const slug = b => 'b-' + b.t.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const FLOWER = '<svg viewBox="0 0 24 24" aria-hidden="true"><g class="p">' + [0, 72, 144, 216, 288].map(a => `<circle cx="12" cy="6.6" r="4.6" transform="rotate(${a} 12 12)"/>`).join('') + '</g><circle class="c" cx="12" cy="12" r="3.2"/></svg>';
let tab = 'course';
const profile = () => `<div class="tools"><select id="level" aria-label="My level"><option value="new">I am new to this</option><option value="some">I have tried it</option><option value="pro">I do it at work</option></select><input id="lang" class="lang" maxlength="40" aria-label="Teach me in this language" placeholder="Any language" list="langs"></div>`;
function wireProfile(again) { const l = $('level'), g = $('lang'); if (!l) return; l.value = me.level; g.value = me.lang; l.onchange = g.onchange = () => { me.level = l.value; me.lang = g.value.replace(/[^\p{L}\p{N} ()-]/gu, '').trim(); save('skilltree.me', me); again() } }
const ask_ = p => [`https://claude.ai/new?q=${encodeURIComponent(p)}`, `https://chatgpt.com/?q=${encodeURIComponent(p)}`];
function lesson(b, i) {
  const c = b.c, x = lessonParts(c, i), k = b.t + '|' + i, [cl, gp] = ask_(lessonPrompt(c, i, me));
  return `<li class="s les" data-les="${i}"><button class="leaf fl" data-learn="${esc(k)}" aria-pressed="${learned.has(k)}" aria-label="Mark ${esc(x.t)} learned">${FLOWER}</button><div><b>${i + 1}. ${esc(x.t)}</b><p>${esc(x.ideas[0].toUpperCase() + x.ideas.slice(1))}.</p><p><span class="nm">You make:</span> ${esc(x.make)}.</p>
<div class="row"><button class="btn go" data-copyles="${i}">Copy lesson</button><a class="btn" href="${esc(cl)}" target="_blank" rel="noopener" data-also="${i}">Claude</a><a class="btn" href="${esc(gp)}" target="_blank" rel="noopener" data-also="${i}">ChatGPT</a></div>
<div class="meta"><button data-copytest="${i}">Copy test prompt</button><button data-learn="${esc(k)}">${learned.has(k) ? 'Learned' : 'Mark learned'}</button></div></div></li>`;
}
function openBranch(b, s, to, li) {
  if (!open) return ask(() => openBranch(b, s, to, li));
  tab = to || (s ? 'skills' : tab); const flat = tab === 'course';
  cur = b; mode = 'branch'; found = route = guest = null; hot = null; list = []; $('find').value = ''; anchor(slug(b)); if (s) kind = 'all';
  const all = pick(b.s), cut = sort === 'order' ? 3 : 0, first = all.slice(0, cut), rest = all.slice(cut);
  show(`<div class="top">${X}<h2>${esc(flat ? b.c.name : b.h)}</h2><p>${flat ? `After six lessons you can ${esc(b.c.end)}.` : esc(b.about)}</p><div class="bar"><i></i></div><div class="row tabs"><button class="btn" data-tab="course" aria-pressed="${flat}">Course: 6 lessons</button><button class="btn" data-tab="skills" aria-pressed="${!flat}">Skills: ${b.s.length}</button><span id="prog"></span></div>${flat ? '' : filt(b.s)}</div>
<ul>${flat ? `<li class="how">Copy a lesson, paste it into any AI chat and answer its questions. The AI teaches you there, using your own situation.${profile()}</li>` + b.c.l.map((_, i) => lesson(b, i)).join('') + (b.c.warn ? '<li class="how">Education only. It does not replace a licensed professional.</li>' : '')
  : (cut ? '<li class="sec">Start with these</li>' : '') + first.map(x => item(x)).join('') + (rest.length ? (cut ? '<li class="sec">Then grow into</li>' : '') + rest.map(x => item(x)).join('') : '')}
<li class="row ends"><button class="btn" data-go="-1">Previous branch</button><button class="btn" data-go="1">Next branch</button></li></ul>`);
  wire(() => openBranch(b)); wireProfile(() => { const y = side.querySelector('ul').scrollTop; openBranch(b); side.querySelector('ul').scrollTop = y }); tally(); focus(b); chrome();
  const at = s ? side.querySelector(`[data-i="${list.indexOf(s)}"]`) : li != null ? side.querySelector(`[data-les="${li}"]`) : null;
  if (at) { at.classList.add('flash'); at.scrollIntoView({ block: s ? 'center' : 'start' }) }
}
function learn(k) {
  const up = !learned.has(k), b = B.find(b => k.startsWith(b.t + '|')); up ? learned.add(k) : learned.delete(k); save('skilltree.learned', [...learned]); pluck(up);
  if (up && !still) burst.push({ s: b.f[+k.split('|')[1]], t: performance.now() });
  side.querySelectorAll('[data-learn]').forEach(e => { const on = learned.has(e.dataset.learn); if (e.classList.contains('fl')) e.setAttribute('aria-pressed', on); else e.textContent = on ? 'Learned' : 'Mark learned' }); tally(); dirty = true;
}
const forAgent = c => c.startsWith('npx skills') && agent ? c.replace(/ -a codex$/, '') + ' -a ' + agent : c;
function commands(l) {
  const a = t => [...new Set(l.filter(s => !!s.tool === t).map(s => forAgent(s.c)))], k = a(false), o = a(true);
  return [k.length && '# skills\n' + k.join('\n'), o.length && '# tools: open each repo and follow its setup\n' + o.join('\n')].filter(Boolean).join('\n\n');
}
const shareUrl = () => location.href.split('#')[0] + '#t-' + [...lit].map(sid).join('');
function openMine() {
  if (guest) return openGuest(guest);
  const mine = B.filter(b => b.f.some(f => learned.has(f.k)));
  cur = null; mode = 'mine'; found = route = null; anchor(); list = []; const my = [...lit].map(k => known.get(k)), left = my.filter(s => !done.has(s.k));
  const next = RANKS.find(r => r[0] > my.length), at = RANKS.filter(r => my.length >= r[0]).pop();
  show(`<div class="top">${X}<h2>My tree</h2>${my.length ? `<p>${rank(my.length)}. ${my.length} of ${T.total.toLocaleString('en-US')} leaves lit, ${done.size} installed, ${learned.size} of ${LESSONS} lessons learned.${next ? ` ${next[0] - my.length} more to ${next[1].toLowerCase()}.` : ''}</p><div class="bar"><i style="width:${next ? (my.length - at[0]) / (next[0] - at[0]) * 100 : 100}%"></i></div><div class="row"><button class="btn go" data-share>Share my tree</button><button class="btn" data-clear>Clear</button></div>` : `<p>${learned.size ? `${learned.size} of ${LESSONS} lessons learned. ` : ''}No skills lit yet. Pick a goal, or open a branch and tap the leaves you want. Their install commands collect here.</p><div class="row"><button class="btn go" data-goals>Pick a goal</button></div>`}</div>
<ul>${left.length ? `<li class="sec">Install list</li><li class="box"><label for="agent">Install for</label><select id="agent"><option value="">Each as listed</option><option value="claude-code">Claude Code</option><option value="codex">Codex</option></select><button class="btn go" data-all>Copy list</button><pre id="cmd" tabindex="0">${esc(commands(left))}</pre><p>Paste it in your terminal. Read a skill before you install it: it is other people's code.</p></li>` : ''}${mine.length ? `<li class="sec">Courses I started</li>${mine.map(b => { const n = b.f.filter(f => learned.has(f.k)).length; return `<li class="goals"><button data-course="${b.i}"><b>${esc(b.c.name)}</b><span>${n} of 6 lessons learned</span></button></li>` }).join('')}` : ''}${my.length ? '<li class="sec">Lit leaves</li>' : ''}${my.map(s => item(s, 1)).join('')}</ul>`);
  const a = $('agent'); if (a) { a.value = agent; a.onchange = () => { agent = a.value; save('skilltree.agent', agent); $('cmd').textContent = commands(left) } }
  home(); chrome();
}
// ---- goals: a numbered route across the tree
function openGoals() {
  cur = null; mode = 'goals'; found = route = guest = null; anchor(); list = [];
  show(`<div class="top">${X}<h2>What do you want to do?</h2><p>Pick a goal and the tree draws a route through it.</p></div><ul class="goals">${GOALS.map((q, i) => { const n = q.st.filter(x => lit.has(x.s.k)).length; return `<li><button data-goal="${i}"><b>${esc(q.t)}</b><span>${esc(q.x)}</span><small>${n ? `${n} of ${q.st.length} lit` : q.st.length + ' steps'}</small></button></li>` }).join('')}</ul>`);
  home(); chrome();
}
function openGoal(q) {
  if (!open) return ask(() => openGoal(q));
  cur = null; mode = 'goal'; found = new Set(q.st.map(x => x.s.k)); route = q; guest = null; list = []; anchor('g-' + q.t.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  show(`<div class="top">${X}<h2>${esc(q.t)}</h2><p>${esc(q.x)} Take the steps in order, or skip what you know.</p><div class="row"><button class="btn go" data-route>Light the whole route</button><button class="btn" data-goals>Other goals</button></div></div><ul><li class="sec">Skills on this route</li>${q.st.map(x => item(x.s, 1, x.why)).join('')}<li class="sec">Courses that go with it</li>${[...new Set(q.st.map(x => x.s.b))].map(i => `<li class="goals"><button data-course="${i}"><b>${esc(B[i].c.name)}</b><span>6 lessons you take in your own AI</span></button></li>`).join('')}</ul>`);
  home(); chrome();
}
// ---- a tree somebody shared by link
function openGuest(set) {
  cur = null; mode = 'guest'; guest = set; found = route = null; list = []; const l = [...set].map(k => known.get(k)), fresh = l.filter(s => !lit.has(s.k)).length;
  show(`<div class="top">${X}<h2>A shared tree</h2><p>Someone lit ${l.length} ${l.length === 1 ? 'leaf' : 'leaves'}. ${fresh ? `${fresh} of them ${fresh === 1 ? 'is' : 'are'} not on your tree yet.` : 'You already have all of them.'}</p><div class="row"><button class="btn go" data-take>Add to my tree</button><button class="btn" data-x>Start my own</button></div></div><ul>${l.map(s => item(s, 1)).join('')}</ul>`);
  home(); chrome();
}
function poster() { // draw the tree again on its own canvas
  const W = tall ? 1080 : 1600, H = tall ? 1350 : 1100, c = document.createElement('canvas'), q = c.getContext('2d'); c.width = W; c.height = H;
  const top = 210, k = Math.min((W - 60) / (box.r - box.l), (H - top - 70) / (box.b - box.t));
  draw(0, { g: q, W, H, dpr: 1, poster: true, cam: { k, x: (box.l + box.r) / 2, y: box.b - (H - 70 - H / 2) / k } });
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.textAlign = 'left'; q.textBaseline = 'alphabetic'; q.fillStyle = '#fff3df'; q.font = '850 84px Anybody,"Arial Black",sans-serif'; q.fillText('My AI skill tree', 48, 112);
  q.font = '600 32px "Instrument Sans",sans-serif'; q.fillText(`${learned.size} lessons learned, ${lit.size} skills lit`, 50, 166); q.textAlign = 'right'; q.fillText('@f0rgent', W - 48, H - 26);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
let shot;
async function share() {
  const url = shareUrl(); if (shot) URL.revokeObjectURL(shot); shot = URL.createObjectURL(await poster());
  $('shot').src = $('get').href = shot; $('tweet').href = 'https://x.com/intent/post?text=' + encodeURIComponent(`My AI skill tree: ${learned.size} lessons learned, ${lit.size} skills lit. Free on AI Fundamentals by @f0rgent`) + (/^https:/.test(url) && !/claude/.test(location.hostname) ? '&url=' + encodeURIComponent(url) : '');
  $('link').onclick = () => copy(url, 'Link to your tree copied'); $('share').showModal();
}
// ---- sound: one soft pluck, higher as you light more in a row
let ac, step = 0, lastPluck = 0;
function pluck(up) {
  if (!soundOn) return; try {
    ac ??= new AudioContext(); const now = ac.currentTime; step = up ? (now - lastPluck < 4 ? step + 1 : 0) : 0; lastPluck = now;
    const f = 330 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(step, 10)] / 12) * (up ? 1 : .5);
    for (const [m, v] of [[1, .16], [2.01, .05]]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = 'triangle'; o.frequency.value = f * m; a.gain.setValueAtTime(v, now); a.gain.exponentialRampToValueAtTime(.0001, now + .7); o.connect(a).connect(ac.destination); o.start(now); o.stop(now + .75) }
  } catch {}
}
function search(q) {
  q = q.trim().toLowerCase(); if (!q) return mode === 'find' && close();
  if (!open) return ask(() => search($('find').value));
  const w = q.split(/\s+/), seen = new Set(), hits = [];
  for (const [nm, s] of B.flatMap(b => b.s.map(s => [s.n.toLowerCase(), s]))) {
    const all = nm + ' ' + (s.d + ' ' + s.r + ' ' + B[s.b].t + ' ' + B[s.b].h).toLowerCase();
    if (!seen.has(s.k) && w.every(x => all.includes(x))) { seen.add(s.k); hits.push([nm.startsWith(q) ? 0 : w.every(x => nm.includes(x)) ? 1 : 2, s]) }
  }
  hits.sort((a, b) => a[0] - b[0]); cur = null; mode = 'find'; route = guest = null; list = []; found = seen; const shown = pick(hits.map(h => h[1]));
  const les = B.flatMap(b => b.f.map(f => ({ f, a: (b.t + ' ' + b.h + ' ' + b.c.name + ' ' + b.c.l[f.i]).toLowerCase() }))).filter(x => w.every(q => x.a.includes(q))).map(x => x.f);
  const some = les.length > 5 ? [...new Map(les.map(f => [f.b, { ...f, i: -1 }])).values()].slice(0, 5) : les;
  show(`<div class="top">${X}<h2>${hits.length || 'No'} ${hits.length === 1 ? 'skill' : 'skills'}</h2><p>${hits.length ? 'They glow on the tree.' + (shown.length > 80 ? ' Showing the first 80.' : '') : 'Try one plain word, such as video, legal or excel.'}</p>${hits.length > 1 ? filt(hits.map(h => h[1])) : ''}</div><ul>${some.length ? `<li class="sec">Lessons</li>${some.map(f => `<li class="goals"><button data-course="${f.b.i}" data-at="${f.i}"><b>${esc(f.i < 0 ? f.b.c.name : lessonParts(f.b.c, f.i).t)}</b><span>${f.i < 0 ? '6 lessons' : esc(f.b.c.name)}</span></button></li>`).join('')}<li class="sec">Skills and tools</li>` : ''}${shown.slice(0, 80).map(s => item(s, 1)).join('')}</ul>`); wire(() => search(q));
  home(); chrome();
}
function close() { cur = null; mode = ''; found = route = guest = null; anchor(); hot = null; side.classList.remove('on'); $('find').value = ''; home(); chrome() }
function tally() {
  if (mode === 'branch') { const c = tab === 'course', n = c ? cur.f.filter(f => learned.has(f.k)).length : count(cur), of = c ? 6 : cur.s.length; $('prog').textContent = `${n} of ${of} ${c ? 'learned' : 'lit'}`; side.querySelector('.bar i').style.width = n / of * 100 + '%' }
  $('snd').textContent = soundOn ? 'Sound on' : 'Sound off'; $('mine').textContent = `My tree: ${lit.size + learned.size}`;
}
function chrome() {
  const small = narrow(), on = side.classList.contains('on');
  $('head').style.display = (small && on && mode !== 'find') || (!small && on && mode !== 'find' && mode !== 'mine') ? 'none' : '';
  $('lead').style.display = small && on ? 'none' : '';
  $('quick').style.display = on ? 'none' : ''; $('goals').setAttribute('aria-pressed', mode === 'goals' || mode === 'goal');
  const l = cur ? cur.l : -1;
  $('limbs').innerHTML = T.limbs.map((x, i) => `<button data-limb="${i}" aria-pressed="${i === l}" title="${esc(x[1])}">${esc(x[0])}</button>`).join('');
  tally(); dirty = true;
}
function toggle(s) {
  const up = !lit.has(s.k); pluck(up); if (!up) { done.delete(s.k); save('skilltree.done', [...done]) }
  !up ? lit.delete(s.k) : (lit.add(s.k), still || burst.push({ s, t: performance.now() })); save('skilltree.lit', [...lit]);
  side.querySelectorAll('[data-lit]').forEach(e => e.setAttribute('aria-pressed', lit.has(list[e.dataset.lit].k))); marks(); tally(); dirty = true;
}
function marks() {
  side.querySelectorAll('[data-done]').forEach(e => { const k = list[e.dataset.done].k; e.hidden = !lit.has(k); e.textContent = done.has(k) ? 'Installed' : 'Mark installed' });
  side.querySelectorAll('[data-lit]').forEach(e => e.toggleAttribute('data-fruit', done.has(list[e.dataset.lit].k)));
}
let tm; function say(m) { $('say').textContent = m; $('say').classList.add('on'); clearTimeout(tm); tm = setTimeout(() => $('say').classList.remove('on'), 1900) }
async function copy(t, m) { try { await navigator.clipboard.writeText(t); say(m) } catch { say('Copy is blocked here. Select the text by hand.') } }

// ---- follow step: a friendly ask with a short wait, it does not check the follow
let after, tick;
function ask(fn) { after = fn; $('gate').open || $('gate').showModal() }
$('follow').onclick = e => {
  if (open) { e.preventDefault(); $('gate').close(); after?.(); return }
  if (tick) return; let n = WAIT; const a = $('follow'); a.textContent = `Opening in ${n}`;
  tick = setInterval(() => { if (--n) a.textContent = `Opening in ${n}`; else { clearInterval(tick); open = true; save('skilltree.open', true); a.textContent = 'Open the branches' } }, 1000);
};
$('later').onclick = () => { $('gate').close(); $('find').value = '' };

// ---- input
side.onclick = e => {
  const al = e.target.closest('[data-also]'); if (al) return copy(lessonPrompt(cur.c, +al.dataset.also, me), 'Prompt copied too, in case the chat opens empty');
  const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
  if ('x' in d) close(); else if (d.lit) toggle(list[d.lit]); else if (d.copy) copy(forAgent(list[d.copy].c), 'Install command copied');
  else if (d.done) { const k = list[d.done].k; done.has(k) ? done.delete(k) : done.add(k); save('skilltree.done', [...done]); pluck(true); const y = side.querySelector('ul').scrollTop; if (mode === 'mine') { openMine(); side.querySelector('ul').scrollTop = y } else marks(); dirty = true }
  else if (d.tab) openBranch(cur, null, d.tab); else if (d.learn) learn(d.learn); else if (d.course) openBranch(B[d.course], null, 'course', d.at >= 0 ? +d.at : null);
  else if (d.copyles) copy(lessonPrompt(cur.c, +d.copyles, me), 'Lesson copied. Paste it into any AI chat'); else if (d.copytest) copy(testPrompt(cur.c, +d.copytest, me), 'Test copied. Paste it into any AI chat');
  else if (d.teach) copy(skillPrompt(list[d.teach], me), 'Lesson about this skill copied. Paste it into any AI chat');
  else if (d.goal) openGoal(GOALS[d.goal]); else if ('goals' in d) openGoals(); else if ('share' in d) share();
  else if ('route' in d) route.st.filter(q => !lit.has(q.s.k)).forEach((q, i) => setTimeout(() => lit.has(q.s.k) || toggle(q.s), still ? 0 : i * 260));
  else if ('take' in d) { for (const k of guest) lit.add(k); save('skilltree.lit', [...lit]); guest = null; openMine(); say('Added to your tree') }
  else if (d.go) openBranch(B[(cur.i + +d.go + B.length) % B.length]); else if ('all' in d) copy($('cmd').textContent, 'Install list copied');
  else if ('clear' in d) { const old = [...lit], od = [...done]; lit.clear(); done.clear(); save('skilltree.done', []); save('skilltree.lit', []); openMine(); side.querySelector('.top').insertAdjacentHTML('beforeend', '<div class="row"><button class="btn" id="undo">Undo clear</button></div>'); $('undo').onclick = () => { old.forEach(k => lit.add(k)); od.forEach(k => done.add(k)); save('skilltree.lit', old); save('skilltree.done', od); openMine() } }
};
$('limbs').onclick = e => { const l = e.target.closest('button')?.dataset.limb; if (l == null) return; const k = B.filter(b => b.l == l), i = k.indexOf(cur); openBranch(k[(i + 1) % k.length]) };
$('mine').onclick = () => { guest = null; openMine() }; $('goals').onclick = openGoals;
$('snd').onclick = () => { soundOn = !soundOn; save('skilltree.sound', soundOn); tally(); pluck(true) };
$('quick').innerHTML = [1, 0, 2, 5].map(i => `<button data-goal="${i}">${esc(GOALS[i].t)}</button>`).join('') + '<button data-more>All goals</button>';
$('quick').onclick = e => { const d = e.target.dataset; if (d.goal) openGoal(GOALS[d.goal]); else if ('more' in d) openGoals() };
$('done').onclick = () => $('share').close();
let st; $('find').oninput = e => { clearTimeout(st); st = setTimeout(() => search(e.target.value), 180) };
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape' && mode) close();
  else if (/INPUT|SELECT/.test(e.target.tagName)) return;
  else if (e.key === '/') { e.preventDefault(); if (mode) close(); $('find').focus() }
  else if (cur && e.key === 'ArrowRight') openBranch(B[(cur.i + 1) % B.length]);
  else if (cur && e.key === 'ArrowLeft') openBranch(B[(cur.i + B.length - 1) % B.length]);
});
function at(x, y) {
  const X = (x - innerWidth / 2) / cam.k + cam.x, Y = (y - innerHeight / 2) / cam.k + cam.y; let s = null, d = Math.max(16, 14 / cam.k), b = null;
  for (const c of B) for (const f of c.f) if (Math.hypot(f.x - X, f.y - Y) < Math.max(13, 9 / cam.k)) return { b: c, s: null, f };
  for (const c of B) { const q = Math.hypot(c.x - X, c.y - Y); if (q < c.R + 8) { b = c; for (const l of c.s) { const m = Math.hypot(l.x - X, l.y - Y); if (m < d) { d = m; s = l } } } }
  return { b, s };
}
const pts = new Map(); let moved = 0, pinch = 0;
function zoom(x, y, f) { const k = Math.min(4, Math.max(aim.k * f, .12)), r = 1 / aim.k - 1 / k; aim.x += (x - innerWidth / 2) * r; aim.y += (y - innerHeight / 2) * r; aim.k = k; dirty = true }
cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId) } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0 };
cv.onpointermove = e => {
  const p = pts.get(e.pointerId);
  if (p) {
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch); pinch = d }
    else if (moved > 6) { aim.x = cam.x -= dx / cam.k; aim.y = cam.y -= dy / cam.k; dirty = true } return;
  }
  if (e.pointerType !== 'mouse') return; const h = at(e.clientX, e.clientY), tip = $('tip'); mouse.v = Math.min(.9, mouse.v + Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) * .006); mouse.x = e.clientX; mouse.y = e.clientY; hot = h.s || h.f || null; cv.style.cursor = h.b ? 'pointer' : 'grab'; dirty = true;
  if (hot) { tip.replaceChildren(Object.assign(document.createElement('b'), { textContent: h.f ? lessonParts(h.b.c, h.f.i).t : h.s.n }), h.f ? `Lesson ${h.f.i + 1}, ${h.b.c.name}` : cur === h.b ? h.s.d : h.b.t); tip.style.left = Math.min(e.clientX + 16, innerWidth - 270) + 'px'; tip.style.top = Math.min(e.clientY + 16, innerHeight - 110) + 'px' } tip.style.opacity = hot ? 1 : 0;
};
cv.onpointerup = cv.onpointercancel = e => {
  const one = pts.size === 1; pts.delete(e.pointerId); if (!one || moved > 6 || e.type === 'pointercancel') return;
  const h = at(e.clientX, e.clientY); if (h.b) { if (h.f) openBranch(h.b, null, 'course', h.f.i); else if (h.b === cur && h.s) { if (tab !== 'skills') openBranch(cur, h.s); toggle(h.s); side.querySelector('.flash')?.classList.remove('flash'); const li = side.querySelector(`[data-i="${list.indexOf(h.s)}"]`); li?.classList.add('flash'); li?.scrollIntoView({ block: 'center' }) } else openBranch(h.b, cam.k > .8 ? h.s : null, cam.k > .8 && h.s ? 'skills' : 'course') } else if (mode) close();
};
cv.onpointerleave = () => { hot = null; $('tip').style.opacity = 0; dirty = true };
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.clientX, e.clientY, Math.exp(-e.deltaY * .0016)) }, { passive: false });
addEventListener('resize', () => { size(); chrome() });

$('lead').textContent = `${B.length} free courses you take inside your own AI, and ${T.total.toLocaleString('en-US')} skills and tools to give it. Flowers are lessons, leaves are skills.`;
size(); chrome();
{ const h = location.hash.slice(1); // open what the link points at
  if (h.startsWith('t-')) { const set = new Set((h.slice(2).match(/.{4}/g) || []).map(x => bySid.get(x)).filter(Boolean)); if (set.size) openGuest(set) }
  else if (h.startsWith('b-')) { const b = B.find(b => slug(b) === h); if (b) openBranch(b) }
  else if (h.startsWith('g-')) { const q = GOALS.find(q => 'g-' + q.t.toLowerCase().replace(/[^a-z0-9]+/g, '-') === h); if (q) openGoal(q) }
  if (mode) Object.assign(cam, aim) }
window.__tree = { bySid, known, GOALS, raw: window.GOALS, B };
requestAnimationFrame(frame); document.fonts?.ready.then(() => dirty = true);
}
