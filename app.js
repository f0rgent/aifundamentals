{
// ---- follow step. The first FREE lessons of a course are open (0 = the step comes before lesson 1); everything after them, and all skills, need the follow button. It does not check the follow.
// Lessons, prompts and install commands live in kit.js, which is loaded only after that, so removing the window opens nothing.
const POST = 'https://x.com/f0rgent/status/2138956428853354655'; // the post that the link step opens; a link to any @f0rgent post is accepted
const GATE = true, FREE = 0, WAIT = 10, LINK = true; // LINK = after the follow, also ask for a link to a @f0rgent post; WAIT = seconds from the follow button to the question
const $ = id => document.getElementById(id), T = window.TREE, B = T.branches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };
const small = () => innerWidth <= 760;

// ---- data. Saved keys: skills by name|repo, lessons by branch name|number
B.forEach((b, bi) => { b.i = bi; b.c = { name: b.name, end: b.end, t: b.les }; b.art = window.COURSE_ART[b.t]; b.s = b.s.map((a, i) => ({ n: a[0], d: a[1], r: a[2], st: a[3], tool: a[4], b: bi, i, k: a[0] + '|' + a[2] + (a[5] ? '|x' : '') })) });
const known = new Map(); B.forEach(b => b.s.forEach(s => known.has(s.k) || known.set(s.k, s)));
const lit = new Set(load('skilltree.lit', []).filter(k => known.has(k))), done = new Set(load('skilltree.done', []).filter(k => lit.has(k)));
const learned = new Set(load('skilltree.learned', [])), me = { level: 'new', lang: '', ...load('skilltree.me', {}) }, LESSONS = 6 * B.length;
let open = load('skilltree.open', false) || !GATE, agent = load('skilltree.agent', ''), soundOn = load('skilltree.sound', true);
const sid = k => { let h = 5381; for (const c of k) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return (h % 1679616).toString(36).padStart(4, '0') };
const bySid = new Map([...known.keys()].map(k => [sid(k), k]));
const HOME = { 'Ship my first app': 'Dev workflow', 'Grow on X': 'SMM', 'Make videos': 'Video', 'Find a job': 'Jobs', 'Get found on Google and in AI': 'SEO', 'Run AI at home': 'Local AI', 'Build AI agents': 'AI agents', 'Make a game': 'Game studio', 'Write a book': 'Stories', 'Tame office work': 'Docs', 'Launch a product': 'Marketing', 'Learn how AI works': 'Learn AI' };
const byT = t => B.find(b => b.t === t), slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const GOALS = window.GOALS.map(([t, x, st]) => ({ t, x, b: byT(HOME[t]), st: st.map(([b, n, why]) => ({ why, s: byT(b)?.s.find(q => q.n === n) })).filter(q => q.s) }));
const starNum = s => parseFloat(s.st || 0) * (/k$/.test(s.st) ? 1000 : 1);
const nDone = b => b.c.t.filter((_, i) => learned.has(b.t + '|' + i)).length, next = b => { const i = b.c.t.findIndex((_, i) => !learned.has(b.t + '|' + i)); return i < 0 ? 5 : i };
let K = null, wait = null;
function kit() { // loads the lessons once
  return wait ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'kit.js'; s.onload = () => { K = window.KIT; delete window.KIT; B.forEach((b, i) => { Object.assign(b.c, K.les[b.t]); b.s.forEach((s, j) => [s.u, s.c] = K.cmd[i][j]) }); ok() }; s.onerror = () => { wait = null; s.remove(); no() }; document.head.append(s) });
}

// ---- from words to a course
const WORDS = { // extra words people use, English and Ukrainian; matched from the start of a word
'Start here': 'beginner start prompt basics new zero assistant everyday почат новач промпт', 'Learn AI': 'machine learning neural understand works theory math model gpt науч навчи розумі', SEO: 'google rank traffic visible search blog пошук гугл трафік', Marketing: 'marketing sell sale customers launch product business promote brand startup продат продаж бізнес клієнт маркет запуст', Copywriting: 'copy text letter email newsletter article landing headline sales page писат текст стат лист', SMM: 'post posts twitter x instagram tiktok linkedin followers audience social account grow viral пост твіт інстаграм підпис соцмереж блог', 'UGC & Ads': 'ad ads advert campaign facebook meta banner реклам', UGC: 'ugc creator creators influencer brand brands unboxing testimonial tiktok юджісі креатор блогер бренд',
Docs: 'office excel spreadsheet word document report table slides presentation powerpoint pdf budget документ таблиц звіт презентац офіс', Product: 'idea product startup mvp feature users interview validate ідея продукт', Jobs: 'job cv resume interview career hire work salary linkedin робот резюме співбесід вакансі', Research: 'research study sources paper thesis essay facts homework university дослід джерел диплом реферат', Legal: 'contract legal law lawyer agreement rent lease nda terms договор договір контракт юрист закон оренд', Healthcare: 'health medical doctor clinic patient hospital nurse медиц лікар клінік здоров', Construction: 'building build house construction renovation repair estimate будів ремонт кошторис будин',
Design: 'design logo website poster interface ui ux figma brand flyer дизайн логотип макет', Video: 'video reel reels short shorts youtube clip edit animation відео ролик кліп монтаж ютуб', Stories: 'story book novel fiction tale script character poem книг роман історі казк оповід', 'Game studio': 'game games unity roblox godot play гра ігр гру', Images: 'image images picture pictures photo photos edit art draw illustration portrait midjourney картин фото зображ малюн', '3D': '3d blender print model render object figurine тривим модел друк',
'Dev workflow': 'python javascript java app apps website site software program code coding tool extension bot mobile web build vibecoding застосун сайт код програм додат', 'Dev stacks': 'backend frontend database login hosting stack server saas shop store база сервер магазин', Security: 'security secure hack password protect safe privacy безпек захист парол', DevOps: 'deploy server monitoring docker kubernetes cloud uptime ci деплой хмар', 'AI agents': 'agent agents automation automate assistant workflow bot tool mcp агент автомат бот',
'Local AI': 'local home private offline computer laptop own ollama llama приват вдома локальн офлайн компютер', 'Search & RAG': 'rag documents knowledge base search files chat answers company wiki базу знань файл', Voice: 'voice audio podcast speech transcribe sound music song narrate dub голос подкаст аудіо озвуч музик пісн', Vision: 'camera detect recognize count vision ocr scan камер розпізн', Training: 'train fine tune finetune dataset lora own model тренув датасет', ChatGPT: 'chatgpt codex openai gpt чатгпт кодекс', Cook: 'cook cooking recipe recipes food dinner lunch meal fridge kitchen рецепт готув вечер їж кухн', Fitness: 'fitness workout gym exercise muscle training sport weight спорт трен вправ мяз', Study: 'exam study student students college university homework notes іспит екзамен студент універ', Home: 'home room flat apartment house floor plan interior furniture decorate кварт кімнат меблі інтерєр', Film: 'film movie cinema director scene short кіно фільм режис',
Manga: 'manga comic comics anime webtoon манг комікс аніме' };
const STOP = new Set('plan a an and or the for my me i to of in on with from make making want need how do does build create get ai is it that this into some new using use your learn about can like help who what be write teach мені для хочу зробити як з на в у і та щоб мій моя моє свій свою'.split(' '));
const words = s => s.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) || [];
B.forEach(b => { b.w = new Set(words(WORDS[b.t] || '')); b.name = new Set(words(b.t + ' ' + b.c.name + ' ' + b.h)); b.les = new Set(words(b.c.t.join(' ') + ' ' + b.c.end)); b.sk = words(b.s.map(s => s.n + ' ' + s.d).join(' ')).reduce((m, w) => m.set(w, (m.get(w) || 0) + 1), new Map()) });
const like = (a, b) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)) && Math.abs(a.length - b.length) < 5);
const has = (set, w) => set.has(w) || (w.length > 3 && [...set].some(x => like(w, x)));
function match(q) {
  let w = words(q).filter(x => !STOP.has(x)); if (!w.length) w = words(q).filter(x => x.length > 2 && !/^(the|for|want|make|with|що|для|хочу)$/.test(x));
  return B.map(b => ({ b, n: w.reduce((n, x, i) => n + (has(b.w, x) ? (b.w.has(x) ? 7 : 4) - Math.min(i, 3) * .3 : 0) + (has(b.name, x) ? 3 : 0) + (has(b.les, x) ? 1 : 0) + Math.min(b.sk.get(x) || 0, 4) * .2, 0) })).filter(x => x.n >= .8).sort((a, b) => b.n - a.n);
}

// ---- the road
const WIDE = { w: 1360, h: 434, d: 'M-400 330C-160 330 40 200 180 200S300 340 400 340 510 180 610 180 730 330 830 330 940 170 1040 170 1130 300 1230 300 1400 210 1760 210', p: [[180, 200], [400, 340], [610, 180], [830, 330], [1040, 170], [1230, 300]] };
const TALL = { w: 390, h: 486, d: 'M-60 60C-30 98 30 104 106 104H284C390 104 390 264 284 264H106C0 264 0 424 106 424H284C340 424 390 440 450 486', p: [[106, 104], [284, 104], [284, 264], [106, 264], [106, 424], [284, 424]] }; // phones: three rows, so all six lessons fit one screen
const TICK = '<svg viewBox="0 0 20 20" fill="none" stroke="#10233c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5l5 5 9-11"/></svg>', PLUS = '<svg viewBox="0 0 20 20" stroke="#10233c" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M10 3v14M3 10h14"/></svg>', X = '<div class="xx"><button class="x" data-x aria-label="Close"><svg viewBox="0 0 20 20" stroke="#10233c" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button></div>';
let cur = byT('Video'), goal = null, also = [], miss = '', all = false, find = '', kind = 'all', sort = 'order', limb = -1, wide = !small();
let roadLen;
function road(anim) {
  wide = !small(); const r = wide ? WIDE : TALL, n = nDone(cur), nx = next(cur);
  $('road').innerHTML = `<svg class="r" viewBox="0 0 ${r.w} ${r.h}" fill="none" stroke-linecap="round" aria-hidden="true">${wide ? `<path d="M-400 418C-100 418 100 392 330 396S800 446 1010 428 1300 384 1760 410V470H-400Z" fill="#deebfb"/>` : ''}<path d="${r.d}" stroke="#fff" stroke-width="${wide ? 46 : 38}"/><path d="${r.d}" stroke="#b3cdee" stroke-width="4" stroke-dasharray="3 15"/><path id="prog" d="${r.d}" stroke="#1d63d8" stroke-width="6"/></svg>` +
    cur.c.t.map((t, i) => { const ok = learned.has(cur.t + '|' + i); return `<button class="stop${ok ? ' done' : ''}${i === nx && !ok ? ' now' : ''}${anim ? ' pop' : ''}" data-les="${i}" style="left:${r.p[i][0] / r.w * 100}%;top:${(r.p[i][1] + (wide ? 6 : 4)) / r.h * 100}%;${anim ? `animation-delay:${.12 + i * .11}s` : ''}" aria-label="Lesson ${i + 1}: ${esc(t)}${ok ? ', learned' : ''}">${artSvg(cur.art[i + 1])}${ok ? `<span class="m">${TICK}</span>` : ''}<span class="n">${i + 1}. ${esc(t)}</span></button>` }).join('');
  // blue line runs to the next lesson
  const p = $('prog'), L = p.getTotalLength(), [tx, ty] = r.p[nx]; let best = 0, bd = 1e9; for (let i = 0; i <= 300; i++) { const q = p.getPointAtLength(L * i / 300), d = Math.hypot(q.x - tx, q.y - ty); if (d < bd) { bd = d; best = L * i / 300 } }
  if (n === 6) best = L; roadLen = best / L; p.style.strokeDasharray = `${best} ${L * 2}`;
}
function about() {
  const n = nDone(cur), nx = next(cur);
  $('about').firstElementChild.innerHTML = `<div><h2>${esc(cur.c.name)}</h2><p>${miss ? `Nothing fits “${esc(miss)}” exactly yet, so here is the best place to start. ` : ''}After 6 free lessons you can ${esc(cur.c.end)}.${n ? ` You have ${n} of 6.` : ''}</p></div><div class="acts"><button class="btn" data-now>Get a result now</button><button class="go" data-les="${nx}">${n === 6 ? 'Open the last lesson' : n ? `Continue with lesson ${nx + 1}` : 'Learn it in 6 lessons'}</button><button class="tl" data-plan>Make my plan with dates</button></div>${also.length ? `<div class="also">Also fits:${also.map(b => `<button class="tl" data-b="${b.i}">${esc(b.c.name)}</button>`).join('')}</div>` : ''}`;
}
function go(b, { g = null, al = [], ms = '', hash = true, top = false } = {}) {
  cur = b; goal = g; also = al; miss = ms; all = false; find = ''; kind = 'all'; sort = 'order'; road(true); about(); skills(); mine();
  if (hash) try { history.replaceState(null, '', '#' + (g ? 'g-' + slug(g.t) : 'b-' + slug(b.t))) } catch {}
  if (top) scrollTo({ top: small() ? $('road').offsetTop - 60 : 0 });
}
$('f').onsubmit = e => { e.preventDefault(); const q = $('q').value.trim(); if (!q) { $('q').value = $('q').placeholder; return $('f').onsubmit(e) }
  const m = match(q); $('q').blur(); m.length ? go(m[0].b, { al: m.slice(1, 4).filter(x => x.n > m[0].n * .3).map(x => x.b), top: true }) : go(byT('Start here'), { ms: q, top: true }) };
// ---- pick by picture
const HAVE = [['glass', 'SEO', 'SEO'], ['phone', 'SMM', 'SMM'], ['cam', 'UGC', 'UGC'], ['fridge', 'A full fridge', 'Cook'], ['cap', 'An exam', 'Study'], ['plan', 'A floor plan', 'Home'], ['bag', 'A new job', 'Jobs'], ['bell2', 'A workout', 'Fitness'], ['comic', 'My manga', 'Manga'], ['clap', 'A short film', 'Film'], ['tv', 'What to watch', 'Watch'], ['laptop', 'A small app', 'Dev workflow']];
$('have').innerHTML = HAVE.map(([a, t, b]) => `<button data-have="${b}">${artSvg(a)}<span>${t}</span></button>`).join('');
$('have').onclick = e => { const x = e.target.closest('button'); if (!x) return; if (x.dataset.have === 'Watch') return now('Watch'); $('q').value = ''; go(byT(x.dataset.have), { top: true }) };

// ---- skills
const row = (s, why) => `<li data-k="${esc(s.k)}"><div><b>${esc(why || s.n)}</b><p>${why ? `${esc(s.n)}. ` : ''}${esc(s.d)}</p></div><button class="add" data-add aria-pressed="${lit.has(s.k)}" aria-label="Add ${esc(s.n)} to my list">${lit.has(s.k) ? TICK : PLUS}</button><div class="meta"><button class="tl" data-copy>Copy install</button><button class="tl" data-teach>Learn it</button>${s.u ? `<a class="tl" style="display:inline-flex;align-items:center" href="${esc(s.u)}" target="_blank" rel="noopener">Source</a>` : '<button class="tl" data-src>Source</button>'}${lit.has(s.k) ? `<button class="tl" data-inst>${done.has(s.k) ? 'Installed' : 'Mark installed'}</button>` : ''}<span>${[s.st && s.st + ' stars', s.tool && 'tool'].filter(Boolean).join(', ')}</span></div></li>`;
function pick() {
  let l = cur.s; const w = words(find);
  if (w.length) { l = [...known.values()].map(s => { const n = s.n.toLowerCase(), x = (n + ' ' + s.d + ' ' + s.r + ' ' + B[s.b].t + ' ' + B[s.b].h).toLowerCase(); return w.every(q => x.includes(q)) ? [w.every(q => n.includes(q)) ? 0 : 1, s] : 0 }).filter(Boolean).sort((a, b) => a[0] - b[0]).map(a => a[1]) }
  l = l.filter(s => kind === 'all' || (kind === 'tool') === !!s.tool); return sort === 'stars' ? [...l].sort((a, b) => starNum(b) - starNum(a)) : l;
}
function skills() {
  $('skills').innerHTML = `<h2>Skills that help your AI do it</h2><p id="skl"></p><div class="tools"><input id="sq" type="search" placeholder="Search all ${T.total.toLocaleString('en-US')} skills and tools" aria-label="Search all skills and tools" value="${esc(find)}"><select id="kind" aria-label="Show"><option value="all">Skills and tools</option><option value="skill">Skills only</option><option value="tool">Tools only</option></select><select id="sort" aria-label="Order"><option value="order">Suggested order</option><option value="stars">Most stars first</option></select></div><div id="sl"></div>`;
  $('kind').value = kind; $('sort').value = sort; $('kind').onchange = e => { kind = e.target.value; list() }; $('sort').onchange = e => { sort = e.target.value; list() };
  let t; $('sq').oninput = e => { clearTimeout(t); t = setTimeout(() => { find = e.target.value; all = false; list() }, 160) }; list();
}
function list() {
  const plain = !find.trim() && kind === 'all' && sort === 'order', gl = plain && goal && !all, l = pick(), cap = all ? 200 : 6;
  $('skl').textContent = find.trim() ? `${l.length} found.` : 'A skill is a set of instructions you install for your AI. Read one before you install it: it is other people’s code.';
  $('sl').innerHTML = `<ul class="sk">${gl ? goal.st.map(x => row(x.s, x.why)).join('') : l.slice(0, cap).map(s => row(s)).join('')}</ul>${!l.length ? '<p class="mu">Nothing found. Try one plain word, such as video, legal or excel.</p>' : ''}${(gl ? cur.s.length : l.length) > (gl ? 0 : cap) ? `<button class="btn more" data-all>${all ? 'Search to narrow it down' : `Show all ${gl ? cur.s.length : l.length}`}</button>` : ''}`;
  const m = $('sl').querySelector('[data-all]'); if (m) m.onclick = () => { if (all) return $('sq').focus(); all = true; list() };
}
const forAgent = c => c.startsWith('npx skills') && agent ? c.replace(/ -a codex$/, '') + ' -a ' + agent : c;
function skillClick(e, after) {
  const li = e.target.closest('[data-k]'), t = e.target.closest('button'); if (!li || !t) return false; const s = known.get(li.dataset.k), d = t.dataset;
  if (!open || !K) { need(() => { D.close(); list(); $('skills').scrollIntoView() }, 'skills'); return true }
  if ('copy' in d) copy(forAgent(s.c), 'Install command copied'); else if ('teach' in d) copy(K.skillPrompt(s, me), 'Lesson about this skill copied. Paste it into any AI chat');
  else { if ('add' in d) { lit.has(s.k) ? (lit.delete(s.k), done.delete(s.k)) : lit.add(s.k); pluck(lit.has(s.k)) } else done.has(s.k) ? done.delete(s.k) : done.add(s.k);
    save('skilltree.lit', [...lit]); save('skilltree.done', [...done]); mine(); const y = $('d').scrollTop; after(); $('d').scrollTop = y;
    ($('d').open ? $('d') : $('skills')).querySelector(`[data-k="${CSS.escape(s.k)}"] ${'add' in d ? '.add' : '[data-inst]'}`)?.focus({ preventScroll: true }) } return true;
}
$('skills').addEventListener('click', e => skillClick(e, list));

// ---- all courses
function courses() {
  $('courses').innerHTML = `<h2>All ${B.length} courses</h2><p>Six short lessons each. Your own AI is the teacher.</p><div class="tools" id="lb"><select id="limb" aria-label="Topic"><option value="-1">All topics</option>${T.limbs.map((l, i) => `<option value="${i}">${esc(l[0])}</option>`).join('')}</select></div><div class="cs">${B.filter(b => limb < 0 || b.l === limb).map(b => `<button class="c" data-b="${b.i}"><span class="pic">${artSvg(b.art[0])}</span><b>${esc(b.c.name)}</b><span>${nDone(b) ? nDone(b) + ' of 6 learned' : '6 lessons'}</span></button>`).join('')}</div>`;
  $('limb').value = limb; $('limb').onchange = e => { limb = +e.target.value; courses(); $('limb').focus() };
}

// ---- lesson window
const D = $('d'); let after = null, shown = -1;
let lock = false; // true while the follow window is up: nothing closes or replaces it
const show = h => { if (lock) return; if (!D.isConnected) document.body.append(D); D.innerHTML = X + h; D.open || D.showModal(); D.scrollTop = 0 };
// Gemini takes no prompt from a link, so there the visitor pastes the copied one
const CHATS = { claude: ['Claude', 'https://claude.ai/new', '?q='], gpt: ['ChatGPT', 'https://chatgpt.com/', '?q='], grok: ['Grok', 'https://grok.com/', '?q='], gemini: ['Gemini', 'https://gemini.google.com/app'] };
const chat = (k, p) => CHATS[k][1] + (p && CHATS[k][2] ? CHATS[k][2] + encodeURIComponent(p) : '');
const openIn = (attr, p) => `<p class="oi">Open in</p><div class="ai">${Object.keys(CHATS).map(k => `<a class="btn" ${attr}="${k}" href="${esc(chat(k, p))}" target="_blank" rel="noopener" aria-label="Open in ${CHATS[k][0]}">${CHATS[k][0]}</a>`).join('')}</div>`;
function lesson(i) {
  if (!K || (!open && i >= FREE)) return need(() => lesson(i), 'lesson', i);
  const x = K.lessonParts(cur.c, i), k = cur.t + '|' + i, ok = learned.has(k); shown = i;
  show(`<div class="hd">${artSvg(cur.art[i + 1])}<div><p>${esc(cur.c.name)}, lesson ${i + 1} of 6</p><h2>${esc(x.t)}</h2></div></div><div class="bd"><p><b>You make:</b> ${esc(x.make)}.</p><p class="mu"><b>You learn:</b> ${esc(x.ideas)}.</p>
<div class="two"><select id="level" aria-label="My level"><option value="new">I am new to this</option><option value="some">I have tried it</option><option value="pro">I do it at work</option></select><input id="lang" maxlength="40" aria-label="Teach me in this language" placeholder="Teach me in any language" list="langs" value="${esc(me.lang)}"></div>
<div class="row"><button class="go" style="flex:1" data-cl>Copy lesson</button></div>${openIn('data-also', K.lessonPrompt(cur.c, i, me))}
<p class="mu" style="margin-top:12px">Paste it into any AI chat and answer its questions. The AI teaches you there, using your own situation.</p>${cur.c.warn ? '<p class="mu">Education only. It does not replace a licensed professional.</p>' : ''}
<div class="row"><button class="btn" data-ok>${ok ? 'Learned. Undo' : 'I learned it'}</button>${i < 5 ? `<button class="btn" data-nx="${i + 1}">Next lesson</button>` : ''}</div><div class="row lk"><button class="tl" data-test>Copy a test on this lesson</button></div></div>`);
  $('level').value = me.level; $('level').onchange = $('lang').onchange = () => { me.level = $('level').value; me.lang = $('lang').value.replace(/[^\p{L}\p{N} ()-]/gu, '').trim(); save('skilltree.me', me); const y = D.scrollTop, a = document.activeElement?.id; lesson(i); D.scrollTop = y; $(a)?.focus() };
}
// ---- a result now: example first, then the prompt with the visitor's own words
let nowT = '', have = {};
function now(t) {
  nowT = t; const [, title, give, got, out] = T.quick[t], b = byT(t), art = b ? b.art[0] : 'tv';
  show(`<div class="hd">${artSvg(art)}<div>${b ? `<p>${esc(b.c.name)}</p>` : ''}<h2>${esc(title)}</h2></div></div><div class="bd"><div class="nw"><div><h3>You give</h3><ul>${give.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="ex"><h3>You get</h3><b>${esc(got)}</b><ul>${out.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div><p class="mu sm">An example written with Claude. Yours will differ.</p>
<label class="lb" for="have1">Your turn. What do you have?</label><textarea id="have1" rows="3" maxlength="1500" placeholder="${esc(give.join(', '))}">${esc(have[t] || '')}</textarea><div class="row"><button class="go" style="flex:1" data-qc>Copy my prompt</button></div>${openIn('data-qa', '')}${b ? '<div class="row lk"><button class="tl" data-les1>Learn it in 6 lessons</button></div>' : ''}</div>`);
  $('have1').oninput = e => have[t] = e.target.value;
}
const quick = () => K.quickPrompt(byT(nowT)?.c, K.quick[nowT], (have[nowT] || '').trim(), me);
function learn(i) {
  const k = cur.t + '|' + i, up = !learned.has(k); up ? learned.add(k) : learned.delete(k); save('skilltree.learned', [...learned]); pluck(up);
  road(); about(); mine(); courses(); lesson(i);
  if (up) say(nDone(cur) === 6 ? 'Course finished' : `${nDone(cur)} of 6 learned`);
}
// ---- the follow step
function need(fn, what, i) { if (!open && !(what === 'lesson' && i < FREE)) return gate(fn, what, i); kit().then(fn, () => say('Could not load the lessons. Check your connection and try again')) }
function gate(fn, what, i) {
  lock = false; after = fn; const s = what === 'skills', w = what === 'quick', q = w && T.quick[nowT], qb = w && byT(nowT);
  show(`<div class="hd">${artSvg(s ? 'box' : w ? (qb ? qb.art[0] : 'tv') : cur.art[i + 1])}<div><p>${s ? 'Skills and tools' : w ? esc(qb ? qb.c.name : 'A result now') : `${esc(cur.c.name)}, lesson ${i + 1} of 6`}</p><h2>${s ? 'Take skills for your AI' : w ? esc(q[1]) : esc(cur.c.t[i])}</h2></div></div><div class="bd"><p style="font-size:19px;font-weight:700">Follow @f0rgent on X to open the ${w ? 'prompt and the lessons' : s ? 'lessons and skills' : 'lessons'}.</p><p class="mu">It is all free: ${LESSONS} lessons, tests for each one, and ${T.total.toLocaleString('en-US')} skills and tools. ${LINK ? '' : 'The follow is all I ask.'}</p><div id="fs"></div></div>`);
  D.querySelector('.xx').style.display = 'none'; lock = true; ask('start'); if (went && went.yes && LINK) ask('link'); else if (went) { run(); count() }
}
function hold() { if (!lock || (D.isConnected && D.open)) return; if (!D.isConnected) { D.removeAttribute('open'); document.body.append(D) } D.open || D.showModal() }
D.addEventListener('cancel', e => { if (lock) e.preventDefault() }); D.addEventListener('close', hold);
addEventListener('keydown', e => { if (lock && e.key === 'Escape') e.preventDefault() }, true);
new MutationObserver(hold).observe(document.body, { childList: true });
let went = load('skilltree.went', null), said = '', tick = 0; if (!went || typeof went.at !== 'number') went = null; // went = { at: when Follow was pressed, seen: the visitor left for X }; kept over a reload
const away = () => document.hidden || !document.hasFocus();
const SAY = { start: '', wait: 'Almost there. Stay here for a moment.', no: 'Then follow @f0rgent first. The lessons open after that.' };
function ask(k) { // the site cannot see the follow, so it asks
  said = k; const f = $('fs'); if (!f) return;
  if (k === 'link') { for (const e of f.parentNode.children) e.hidden = e !== f;
    f.innerHTML = `<p style="font-weight:700;font-size:19px">Last step: open our post on X</p><ol class="how"><li>Open <a data-post href="${POST}" target="_blank" rel="noopener">this @f0rgent post</a>.</li><li>Its link is copied for you.</li><li>Come back here and tap <b>Paste</b>.</li></ol><div class="row"><a class="btn" style="flex:1" data-post href="${POST}" target="_blank" rel="noopener">Open the post on X</a></div><label for="pl" style="display:block;margin:18px 0 8px;font-weight:600">Post link</label><div class="pl"><input id="pl" type="url" inputmode="url" autocomplete="off" maxlength="300" aria-describedby="fm" placeholder="Paste the post link here"><button type="button" data-ps><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M9 5H6v16h12V5h-3M9 3h6v4H9z"/></svg>Paste</button></div><div class="row" style="margin-top:12px"><button class="go" style="flex:1" data-pl>Open the lessons</button></div><p class="mu" role="status" id="fm" style="margin-top:12px">It must be a link to one @f0rgent post, not to the profile or another account.</p>`; f.querySelector('a').focus({ preventScroll: true }); $('pl').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); link() } }; return }
  const m = k === 'sure' ? 'Did you follow @f0rgent?' : SAY[k] || '';
  f.innerHTML = `<p role="status" id="fm" style="font-weight:700;font-size:19px;margin-top:14px">${m}</p><div class="row">` + (k === 'sure' ? '<button class="go" style="flex:1" data-yes>Yes, open</button><button class="btn" style="flex:1" data-no>Not yet</button>'
    : `<a class="go" style="flex:1" data-follow href="https://x.com/intent/follow?screen_name=f0rgent" target="_blank" rel="noopener">${k && k !== 'start' ? 'Open X and follow' : 'Follow @f0rgent'}</a>`) + '</div>'; f.querySelector('a,button').focus({ preventScroll: true });
}
function count(e) { // once the visitor has been on X the clock never stops or restarts, here or there
  if (!went || open || said === 'link') return; if (!went.seen && (away() || (e && e.type === 'pagehide'))) { went.seen = true; save('skilltree.went', went) }
  const s = Math.abs(Date.now() - went.at) / 1000;
  if (s >= (went.seen ? WAIT : WAIT * 2)) { stop(); if (said !== 'sure') ask('sure') } // some in-app browsers never tell that the visitor left: ask a little later
  else if ((went.seen || s >= WAIT) && !away() && said !== 'wait') ask('wait');
}
const stop = () => { clearInterval(tick); tick = 0 }, run = () => { tick = tick || setInterval(count, 250) };
for (const n of ['blur', 'focus', 'pagehide', 'pageshow']) addEventListener(n, count); document.addEventListener('visibilitychange', count);
const isPost = v => /^(https?:\/\/)?((www|mobile)\.)?(x|twitter)\.com\/f0rgent\/status\/\d{5,25}(?!\d)([/?#]\S*)?$/i.test(v.trim()); // only the shape of the link: the site cannot ask X
const note = t => { $('fm').style.cssText = 'margin-top:12px;font-weight:700;color:var(--ink)'; $('fm').textContent = t };
function paste() { // puts the link in itself: reading the clipboard is blocked or asks for permission in many browsers
  if (!went || !went.post) return note('Open the post first, then come back and tap Paste.'); $('pl').value = POST; note('Link added. Now open the lessons.'); D.querySelector('[data-pl]').focus()
}
function link() { const v = $('pl').value; if (isPost(v)) return unlock(); note(!v.trim() ? 'Paste the link first.' : /(x|twitter)\.com\/f0rgent\/?([?#]|$)/i.test(v) ? 'That is the profile. Open the post and copy its link.' : 'That is not a link to a @f0rgent post. Try another one.'); $('pl').focus() }
function follow() { if (!went) { went = { at: Date.now(), seen: false }; save('skilltree.went', went) } run() }
function unlock() { open = true; lock = false; save('skilltree.open', true); const x = D.querySelector('.xx'); if (x) x.style.display = ''; kit().then(list, () => {}); need(after || (() => D.close())) }
D.onclick = e => {
  if (e.target === D) return lock || D.close(); const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset;
  if ('qc' in d || d.qa) { const n = nowT; if (!open || !K) { e.preventDefault(); return need(() => now(n), 'quick') } if (d.qa) t.href = chat(d.qa, quick()); return copy(quick(), d.qa === 'gemini' ? 'Prompt copied. Paste it into Gemini' : 'Prompt copied. Paste it into any AI chat') }
  if ('les1' in d) { const b = byT(nowT); if (cur !== b) go(b); return lesson(next(b)) } if (d.pace) return plan(d.pace);
  if ('x' in d) D.close(); else if ('follow' in d) follow(); else if ('yes' in d) { if (!LINK) return unlock(); went = { ...(went || { at: 0, seen: true }), yes: true }; save('skilltree.went', went); ask('link') } else if ('pl' in d) link(); else if ('ps' in d) paste(); else if ('post' in d) { went = { ...went, post: true }; save('skilltree.went', went); copy(POST, 'Link copied. Come back and tap Paste') } else if ('no' in d) { stop(); went = null; save('skilltree.went', null); ask('no') }
  else if ('cl' in d || 'also' in d) { copy(K.lessonPrompt(cur.c, shown, me), 'cl' in d ? 'Lesson copied. Paste it into any AI chat' : d.also === 'gemini' ? 'Lesson copied. Paste it into Gemini' : 'Lesson copied too, in case the chat opens empty') }
  else if ('ok' in d) learn(shown); else if (d.nx) lesson(+d.nx); else if ('test' in d) copy(K.testPrompt(cur.c, shown, me), 'Test copied. Paste it into any AI chat');
  else if (d.b) { D.close(); go(B[d.b], { top: true }) } else if ('share' in d) share(); else if ('allc' in d) copy($('cmd').textContent, 'Install list copied');
  else if ('snd' in d) { soundOn = !soundOn; save('skilltree.sound', soundOn); t.textContent = soundOn ? 'Sound is on' : 'Sound is off'; pluck(true) }
  else if ('clear' in d) { const a = [...lit], b = [...done]; lit.clear(); done.clear(); keep(); openMine(); $('un').innerHTML = '<button class="btn" id="undo">Undo clear</button>'; $('undo').onclick = () => { a.forEach(k => lit.add(k)); b.forEach(k => done.add(k)); keep(); openMine() } }
  else if ('take' in d) { if (!open || !K) { const g = guest; return need(() => openGuest(g), 'skills') } guest.forEach(k => lit.add(k)); keep(); openMine(); say('Added to your list') }
  else if (d.url) copy(d.url, 'Link copied'); else skillClick(e, openMine);
};
const keep = () => { save('skilltree.lit', [...lit]); save('skilltree.done', [...done]); mine(); list() };

// ---- my path
const mine = () => $('mine').textContent = `My path: ${learned.size + lit.size}`;
function commands(l) { const a = t => [...new Set(l.filter(s => !!s.tool === t).map(s => forAgent(s.c)))], k = a(false), o = a(true); return [k.length && '# skills\n' + k.join('\n'), o.length && '# tools: open each repo and follow its setup\n' + o.join('\n')].filter(Boolean).join('\n\n') }
function openMine() {
  if (lit.size && (!open || !K)) return need(openMine, 'skills'); guest = null; const st = B.filter(nDone).sort((a, b) => nDone(b) - nDone(a)), my = [...lit].map(k => known.get(k)), left = my.filter(s => !done.has(s.k));
  show(`<div class="hd">${artSvg('steps')}<div style="flex:1"><h2>My path</h2><p style="margin-top:6px">${learned.size} of ${LESSONS} lessons learned</p><div class="bar"><i style="width:${learned.size / LESSONS * 100}%"></i></div></div></div><div class="bd">
${st.length ? `<div class="row" style="margin-top:0"><button class="go" data-share>Share my path</button></div><h3>Courses I started</h3><div class="st">${st.map(b => `<button data-b="${b.i}">${artSvg(b.art[0])}<span><b style="color:var(--ink)">${esc(b.c.name)}</b><span>${nDone(b)} of 6 lessons</span></span></button>`).join('')}</div>` : '<p class="mu">Learn a lesson or add a skill and it shows up here. It is saved in this browser.</p>'}
${left.length ? `<h3>Install list</h3><select id="agent" aria-label="Install for"><option value="">Each as listed</option><option value="claude-code">For Claude Code</option><option value="codex">For Codex</option></select><pre id="cmd" tabindex="0">${esc(commands(left))}</pre><button class="go" data-allc>Copy list</button><p class="mu" style="margin-top:10px">Paste it in your terminal. Read a skill before you install it.</p>` : ''}
${my.length ? `<h3>My skills: ${my.length}, installed: ${done.size}</h3><ul class="sk" style="display:block">${my.map(s => row(s)).join('')}</ul><div class="row"><button class="btn" data-url="${esc(skillUrl())}">Copy link to my skills</button><button class="btn" data-clear>Clear skills</button></div>` : ''}<div id="un" class="row"></div><div class="row lk"><button class="tl" data-snd>${soundOn ? 'Sound is on' : 'Sound is off'}</button></div></div>`);
  const a = $('agent'); if (a) { a.value = agent; a.onchange = () => { agent = a.value; save('skilltree.agent', agent); $('cmd').textContent = commands(left) } }
}
$('mine').onclick = openMine;
const base = () => location.href.split('#')[0], skillUrl = () => base() + '#t-' + [...lit].map(sid).join('');
let guest = null;
function openGuest(set) { guest = set; const l = [...set].map(k => known.get(k)); show(`<div class="hd">${artSvg('box')}<div><p>Shared with you</p><h2>${l.length} ${l.length === 1 ? 'skill' : 'skills'} for your AI</h2></div></div><div class="bd"><div class="row" style="margin-top:0"><button class="go" data-take>Add to my list</button></div><ul class="sk" style="display:block">${l.map(s => row(s)).join('')}</ul></div>`) }

// ---- picture to share: the course with the most progress
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });
async function poster(b) {
  const W = 1600, H = 900, c = document.createElement('canvas'), g = c.getContext('2d'), n = nDone(b), s = W / 1360, top = 330; c.width = W; c.height = H;
  g.fillStyle = '#eef5fd'; g.fillRect(0, 0, W, H); g.save(); g.translate(0, top); g.scale(s, s); g.lineCap = 'round'; const p = new Path2D(WIDE.d);
  g.fillStyle = '#deebfb'; g.fill(new Path2D('M-400 412C-100 412 100 386 330 390S800 440 1010 422 1300 378 1760 404V900H-400Z')); g.strokeStyle = '#fff'; g.lineWidth = 46; g.stroke(p); g.strokeStyle = '#b3cdee'; g.lineWidth = 4; g.setLineDash([3, 15]); g.stroke(p); g.setLineDash([]);
  await document.fonts?.ready; g.textAlign = 'center';
  for (let i = 0; i < 6; i++) { const [x, y] = WIDE.p[i], ok = learned.has(b.t + '|' + i), a = await img('data:image/svg+xml,' + encodeURIComponent(artSvg(b.art[i + 1], 'xmlns="http://www.w3.org/2000/svg" width="480" height="438"').replace('-80 -82 160 146', '-96 -98 192 178').replace(' aria-hidden="true"', '')));
    g.globalAlpha = ok ? 1 : .38; g.drawImage(a, x - 98, y - 159, 197, 182); g.globalAlpha = 1; if (ok) { g.fillStyle = '#2fb39a'; g.strokeStyle = '#10233c'; g.lineWidth = 3; g.beginPath(); g.arc(x + 62, y - 16, 17, 0, 7); g.fill(); g.stroke(); g.lineWidth = 3.6; g.beginPath(); g.moveTo(x + 54, y - 15); g.lineTo(x + 60, y - 9); g.lineTo(x + 71, y - 22); g.stroke() }
    g.fillStyle = '#10233c'; g.font = '700 18px Onest,sans-serif'; g.fillText(`${i + 1}. ${b.c.t[i]}`, x, y + 38, 205) } g.restore();
  g.textAlign = 'center'; g.fillStyle = '#10233c'; g.font = '900 92px Onest,sans-serif'; g.letterSpacing = '-3px'; g.fillText(b.c.name, W / 2, 150, W - 140); g.letterSpacing = '0px'; g.font = '600 38px Onest,sans-serif'; g.fillStyle = '#48607c'; g.fillText(n === 6 ? 'I finished all 6 lessons' : `I learned ${n} of 6 lessons`, W / 2, 218);
  g.font = '700 28px Onest,sans-serif'; g.fillStyle = '#10233c'; g.textAlign = 'left'; g.fillText('aifundamentals.study', 56, H - 34); g.textAlign = 'right'; g.fillText('@f0rgent', W - 56, H - 34);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
let shot;
async function share() {
  const b = nDone(cur) ? cur : [...B].sort((a, b) => nDone(b) - nDone(a))[0], n = nDone(b), url = base() + '#b-' + slug(b.t); if (shot) URL.revokeObjectURL(shot); shot = URL.createObjectURL(await poster(b));
  const text = `${n === 6 ? 'I finished' : `I learned ${n} of 6 lessons in`} “${b.c.name}”. Free on AI Fundamentals by @f0rgent`;
  show(`<div class="bd" style="padding-top:26px"><h2 style="font-size:28px;margin-bottom:16px">Share my path</h2><img id="shot" src="${shot}" alt="Picture of my path: ${esc(b.c.name)}, ${n} of 6 lessons"><div class="row"><a class="go" href="https://x.com/intent/post?text=${encodeURIComponent(text)}${/^https:/.test(url) && !/claude/.test(location.hostname) ? '&url=' + encodeURIComponent(url) : ''}" target="_blank" rel="noopener">Post on X</a><a class="btn" href="${shot}" download="my-ai-path.png">Save picture</a><button class="btn" data-url="${esc(url)}">Copy link</button></div><p class="mu" style="margin-top:12px">Save the picture first, then add it to your post. If saving is blocked, press and hold the picture.</p></div>`);
}

// ---- my plan: six lessons with dates, as a picture
const PACE = { week: ['One a week', 7], three: ['Every 3 days', 3], day: ['One a day', 1] };
let pace = 'week';
const starts = () => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + (pace === 'week' ? (8 - d.getDay()) % 7 || 7 : 1)); return d };
async function planPic(b) {
  const W = 1600, H = 900, c = document.createElement('canvas'), g = c.getContext('2d'), d = starts(), left = [0, 1, 2, 3, 4, 5].filter(i => !learned.has(b.t + '|' + i)), day = {}; c.width = W; c.height = H; await document.fonts?.ready;
  left.forEach(i => { day[i] = new Date(d); d.setDate(d.getDate() + PACE[pace][1]) }); const end = day[left[left.length - 1]] || new Date(), will = T.quick[b.t][0];
  g.fillStyle = '#eef5fd'; g.fillRect(0, 0, W, H); g.fillStyle = '#48607c'; g.font = '600 34px Onest,sans-serif'; g.fillText(`My plan for ${end.getFullYear()}`, 80, 112); g.fillStyle = '#10233c'; let s = 100; do { g.font = `900 ${s}px Onest,sans-serif`; g.letterSpacing = `-${s * .03}px` } while (g.measureText('I will ' + will).width > W - 160 && (s -= 2)); g.fillText('I will ' + will, 80, 222); g.letterSpacing = '0px';
  for (let i = 0; i < 6; i++) { const w = 224, x = 80 + i * (w + 19.2), y = 350, a = await img('data:image/svg+xml,' + encodeURIComponent(artSvg(b.art[i + 1], 'xmlns="http://www.w3.org/2000/svg" width="480" height="438"').replace('-80 -82 160 146', '-96 -98 192 178').replace(' aria-hidden="true"', '')));
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y, w, 200, 30); g.fill(); g.drawImage(a, x + 14, y + 12, 196, 182); g.textAlign = 'center'; g.fillStyle = '#10233c'; g.font = '700 25px Onest,sans-serif'; const ls = ['']; for (const p of b.c.t[i].split(' ')) { const n = ls.length - 1, t = (ls[n] + ' ' + p).trim(); if (g.measureText(t).width > w + 4 && ls[n]) ls.push(p); else ls[n] = t } ls.slice(0, 3).forEach((l, n) => g.fillText(l, x + w / 2, y + 244 + n * 31, w + 12));
    g.fillStyle = day[i] ? '#1d63d8' : '#1c8a75'; g.font = '700 28px Onest,sans-serif'; g.fillText(day[i] ? day[i].toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Done', x + w / 2, y + 354); g.textAlign = 'left' }
  g.fillStyle = '#10233c'; g.font = '700 32px Onest,sans-serif'; g.fillText('Make yours: aifundamentals.study', 80, H - 62); g.textAlign = 'right'; g.fillText('@f0rgent', W - 80, H - 62); return new Promise(r => c.toBlob(r, 'image/png'));
}
async function plan(p) {
  if (p) pace = p; const b = cur, will = T.quick[b.t][0], pic = await planPic(b), url = base() + '#b-' + slug(b.t); if (shot) URL.revokeObjectURL(shot); shot = URL.createObjectURL(pic);
  show(`<div class="bd" style="padding-top:26px"><h2 style="font-size:28px;margin-bottom:14px">My plan</h2><div class="pace" role="group" aria-label="How often">${Object.entries(PACE).map(([k, v]) => `<button data-pace="${k}" aria-pressed="${k === pace}">${v[0]}</button>`).join('')}</div><img id="shot" src="${shot}" alt="My plan: I will ${esc(will)}, 6 lessons with dates"><div class="row"><a class="go" href="https://x.com/intent/post?text=${encodeURIComponent(`I will ${will}. 6 lessons, dates set.`)}${/^https:/.test(url) && !/claude/.test(location.hostname) ? '&url=' + encodeURIComponent(url) : ''}" target="_blank" rel="noopener">Post on X</a><a class="btn" href="${shot}" download="my-plan.png">Save picture</a></div><p class="mu" style="margin-top:12px">Save the picture first, then add it to your post. If saving is blocked, press and hold the picture.</p></div>`);
}

// ---- small things
let ac, step = 0, lastP = 0;
function pluck(up) { if (!soundOn) return; try { ac ??= new AudioContext(); const now = ac.currentTime; step = up && now - lastP < 4 ? step + 1 : 0; lastP = now; const f = 330 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(step, 7)] / 12) * (up ? 1 : .5); for (const [m, v] of [[1, .14], [2.01, .04]]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = 'triangle'; o.frequency.value = f * m; a.gain.setValueAtTime(v, now); a.gain.exponentialRampToValueAtTime(.0001, now + .7); o.connect(a).connect(ac.destination); o.start(now); o.stop(now + .75) } } catch {} }
let tm; function say(m) { const s = $('say'); s.textContent = m; try { s.hidePopover(); } catch {} try { s.showPopover() } catch {} s.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => { s.classList.remove('on'); try { s.hidePopover() } catch {} }, 2200) }
async function copy(t, m) { try { await navigator.clipboard.writeText(t); say(m) } catch { const a = document.createElement('textarea'); a.value = t; ($('d').open ? $('d') : document.body).append(a); a.select(); let ok = false; try { ok = document.execCommand('copy') } catch {} a.remove(); say(ok ? m : 'Copy is blocked in this browser') } }
$('road').onclick = $('about').onclick = e => { const t = e.target.closest('button'); if (!t) return; if ('now' in t.dataset) now(cur.t); else if ('plan' in t.dataset) plan(); else if (t.dataset.les) lesson(+t.dataset.les); else if (t.dataset.b) go(B[t.dataset.b], { top: true }) };
$('courses').addEventListener('click', e => { const t = e.target.closest('[data-b]'); if (t) go(B[t.dataset.b], { top: true }) });
document.querySelector('.logo').onclick = e => { e.preventDefault(); scrollTo({ top: 0 }) };
document.querySelectorAll('header a.t').forEach(a => a.onclick = e => { e.preventDefault(); $(a.hash.slice(1)).scrollIntoView() });
addEventListener('resize', () => { if (wide === small()) road() });
function route() {
  let h = ''; try { h = decodeURIComponent(location.hash.slice(1)) } catch {} const k = h.slice(2);
  if (h.startsWith('b-')) { const b = B.find(b => slug(b.t) === k); if (b) go(b, { hash: false }) } else if (h.startsWith('g-')) { const g = GOALS.find(g => slug(g.t) === k); if (g) go(g.b, { g, hash: false }) }
  else if (h.startsWith('t-')) { const s = new Set((k.match(/.{4}/g) || []).map(x => bySid.get(x)).filter(Boolean)); if (s.size) openGuest(s) }
}
addEventListener('hashchange', route);
go(cur, { hash: false }); courses(); route(); if (open) kit().then(list, () => {});
window.__path = { match, B, GOALS, WORDS };
}
