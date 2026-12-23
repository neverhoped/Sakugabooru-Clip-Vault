'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const icon = n => `<svg><use href="#i-${n}"/></svg>`;
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mouseUser = matchMedia('(hover:hover) and (pointer:fine)').matches;
const FPS = 24000 / 1001; // film rate, as Sakugabooru clips use

/* ───────── Data ─────────
   data.json is shown as it is. Tidying (One Piece / One piece, Explosion / Explosions)
   happens here only, so an export never changes entries nobody edited. */
let clips = [], views = [], byId = new Map(), colors = {}, dirty = false;
let saved = new Set();
try { saved = new Set(JSON.parse(store('cv_saved') || '[]')); } catch {}
const SAME_TAG = { explosion: 'Explosions', dashing: 'Dash', slicing: 'Slice', chain: 'Chains', eyes: 'Eye', shooting: 'Gun', spin: 'Spinning' };
const NOBODY = new Set(['', '/', 'unknown', 'idk', '?']);
const key = s => String(s || '').trim().toLowerCase();
const web = u => /^https?:\/\//i.test(u || '') ? u : '';
const isVideo = u => /\.(mp4|webm|mov)(\?|$)/i.test(u) || u.includes('sakugabooru.com/data/');
const rank = m => [...m].sort((a, b) => b[1] - a[1]);
const count = list => { const m = new Map(); for (const x of list) m.set(x, (m.get(x) || 0) + 1); return m; };

function tidy() {
  const names = new Map();
  for (const [n] of rank(count(clips.map(c => String(c.anime || 'Unknown').trim())))) if (!names.has(key(n))) names.set(key(n), n);
  views = clips.map(c => {
    const m = /^(.*) #(\d+)(?: by (.+))?$/.exec(c.name || '');
    const series = NOBODY.has(key(c.anime)) ? 'Unknown series' : names.get(key(c.anime));
    const tags = [...new Set((Array.isArray(c.tags) ? c.tags : []).map(t => String(t).trim()).filter(Boolean).map(t => SAME_TAG[key(t)] || t[0].toUpperCase() + t.slice(1)))];
    const link = web(c.discordLink), own = /\/images\/([^/?]+)\.\w+(\?|$)/.exec(web(c.thumbnail));
    return {
      c, id: String(c.id), series, tags, link, animator: m && m[3] ? m[3].trim() : '',
      title: m ? series : c.name || 'Untitled', post: m ? m[2] : '',
      character: NOBODY.has(key(c.character)) ? '' : String(c.character).trim(),
      thumb: own ? `images/thumbs/${own[1]}.webp` : web(c.thumbnail), full: web(c.thumbnail), sharp: !!own,
      video: isVideo(link) ? link : '',
      text: [c.name, c.anime, c.character, c.sceneType, ...tags, ...(c.tags || [])].join(' ').toLowerCase()
    };
  });
  byId = new Map(views.map(v => [v.id, v]));
}

/* A missing picture falls back to the clip's own thumbnail, then to nothing. */
document.addEventListener('error', e => {
  const im = e.target;
  if (im.tagName !== 'IMG') return;
  if (im.dataset.full && im.src !== im.dataset.full) im.src = im.dataset.full;
  else im.style.visibility = 'hidden';
  delete im.dataset.full;
}, true);
const pic = (v, alt = '') => v.thumb ? `<img src="${esc(v.thumb)}" data-full="${esc(v.full)}" alt="${esc(alt)}" loading="lazy" decoding="async">` : '';

/* ───────── Lists ───────── */
const seed = Math.floor(Date.now() / 864e5);
const mixOf = s => { let h = seed; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h ^ h >>> 13) >>> 0; };
const url = (kind, v) => `#/${kind}/${encodeURIComponent(v)}`;
let list = [], shown = 0, base = null, who = '', admin = false;
const spots = {};

const MOVES = [['Fire', 'benimarufire'], ['Sword', '61'], ['Impact frames', '64'], ['Lightning', '26'], ['Flying', '21'], ['Punch', '59'], ['Explosions', '35'], ['Dash', '33'], ['Kick', '104']];

function parse() {
  const [, kind = '', ...rest] = location.hash.split('/');
  let val = rest.join('/');
  try { val = decodeURIComponent(val); } catch {}
  return { kind, val };
}

function pick({ kind, val }) {
  const k = key(val);
  if (kind === 'series') return views.filter(v => key(v.series) === k);
  if (kind === 'tag') return views.filter(v => v.tags.some(t => key(t) === k));
  if (kind === 'animator') return views.filter(v => key(v.animator) === k);
  if (kind === 'saved') return views.filter(v => saved.has(v.id));
  if (kind === 'search') { const w = k.split(/\s+/).filter(Boolean); return views.filter(v => w.every(x => v.text.includes(x))); }
  return views.slice();
}

const plural = (n, w) => `${n} ${w}${n === 1 || w === 'series' ? '' : 's'}`;

function renderList() {
  const { kind, val } = base, inner = !!kind && kind !== 'clips' && !((kind === 'series' || kind === 'animators') && !val);
  let all = pick(base);
  const people = kind === 'series' && val ? rank(count(all.map(v => v.character).filter(Boolean))) : [];
  if (who && !people.some(([n]) => n === who)) who = '';
  list = who ? all.filter(v => v.character === who) : all;
  const s = $('sort').value;
  if (s === 'mix') list.sort((a, b) => mixOf(a.id) - mixOf(b.id));
  if (s === 'new') list.sort((a, b) => String(b.c.addedAt || '').localeCompare(String(a.c.addedAt || '')));
  if (s === 'az') list.sort((a, b) => a.series.localeCompare(b.series));

  $('listTitle').textContent = !inner ? 'All clips' : kind === 'saved' ? 'Saved' : kind === 'search' ? `“${val}”` : (all[0] && (kind === 'series' ? all[0].series : kind === 'animator' ? all[0].animator : all[0].tags.find(t => key(t) === key(val)))) || val;
  const makers = new Set(all.map(v => v.animator).filter(Boolean)).size;
  $('listInfo').textContent = plural(list.length, 'clip') + (kind === 'series' && makers ? `, ${plural(makers, 'credited animator')}` : kind === 'saved' ? ', kept in this browser' : '');
  $('chips').innerHTML = people.length > 1
    ? people.map(([n, c]) => `<button data-who="${esc(n)}" aria-pressed="${n === who}">${esc(n)} ${c}</button>`).join('')
    : inner ? '' : rank(count(views.flatMap(v => v.tags))).slice(0, 22).map(([t]) => `<a href="${url('tag', t)}">${esc(t)}</a>`).join('');
  $('grid').innerHTML = list.length ? '' : `<p class="none">${kind === 'saved' ? 'Nothing saved yet. Use the bookmark on any clip and it will wait for you here.' : kind === 'search' ? 'No clips match. Try a series, a move such as “sword”, or an animator.' : 'No clips here.'}</p>`;
  shown = 0; stopHover(); more();
}

function card(v, i) {
  const wide = v.sharp && i % 7 === 0 && list.length > 6, on = saved.has(v.id);
  return `<article class="card${wide ? ' wide' : ''}" data-id="${esc(v.id)}"><a href="${url('clip', v.id)}">${pic(v)}<div class="cap"><b>${esc(v.title)}</b><span>${esc(v.animator || (v.title === v.series ? v.tags.slice(0, 3).join(', ') : v.series))}</span></div></a>
  <div class="tools"><button class="adm" data-do="edit">Edit</button><button class="adm" data-do="delete">Delete</button><button data-do="copy" aria-label="Copy clip link">Copy</button><button data-do="save" class="${on ? 'saved' : ''}" aria-pressed="${on}" aria-label="Save clip">${icon('save')}</button></div></article>`;
}
function more() {
  if (shown >= list.length) return;
  $('grid').insertAdjacentHTML('beforeend', list.slice(shown, shown + 42).map((v, i) => card(v, shown + i)).join(''));
  shown += 42;
}
new IntersectionObserver(es => { if (es.at(-1).isIntersecting) { more(); requestAnimationFrame(nearEnd); } }, { rootMargin: '900px' }).observe($('more'));
function nearEnd() { if (shown < list.length && $('more').getBoundingClientRect().top < innerHeight + 900 && $('clips').offsetHeight) { more(); requestAnimationFrame(nearEnd); } }

function renderIndexes() {
  const entry = (kind, big) => ([n, c]) => `<a href="${url(kind, n)}" data-hover="${kind}" style="${big ? `font-size:${(1 + Math.min(c, 40) / 24).toFixed(2)}em` : ''}">${esc(n)}<small>${c}</small></a>`;
  $('seriesList').innerHTML = [...count(views.map(v => v.series))].sort((a, b) => a[0].localeCompare(b[0])).map(entry('series', true)).join('');
  $('animatorList').innerHTML = rank(count(views.map(v => v.animator).filter(Boolean))).map(entry('animator')).join('');
  const tags = count(views.flatMap(v => v.tags));
  $('moves').innerHTML = MOVES.filter(([t]) => tags.has(t)).map(([t, img]) => `<a href="${url('tag', t)}"><img src="images/thumbs/${img}.webp" alt=""><b>${t}</b></a>`).join('');
  $('heroLine').textContent = `${views.length} anime clips from ${new Set(views.map(v => v.series)).size} series, ready to study frame by frame.`;
}
const countSaved = () => { $('savedCount').textContent = [...saved].filter(id => byId.has(id)).length || ''; };
function refresh() { tidy(); renderIndexes(); renderList(); countSaved(); }

/* ───────── Pages: every view has its own link ───────── */
function route() {
  const to = parse();
  if (to.kind === 'clip') {
    if (!base) show({ kind: '', val: '' });
    const v = byId.get(to.val);
    if (v) openClip(v); else { toast('That clip is not in the vault'); location.replace('#/'); }
    return;
  }
  closeClip();
  if (!base || base.kind !== to.kind || base.val !== to.val) show(to);
}
function show(to) {
  if (base) spots[base.kind + '/' + base.val] = lastY;
  const typing = base && base.kind === 'search' && to.kind === 'search';
  base = to; who = '';
  const { kind, val } = to, whole = val ? '' : kind;
  document.body.className = [admin && 'admin', kind && 'inner', whole === 'series' && 'only-series', whole === 'animators' && 'only-animators'].filter(Boolean).join(' ');
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#/' + kind));
  if (kind !== 'search') $('search').value = ''; else if ($('search').value.trim() !== val) $('search').value = val;
  renderList();
  if (!typing) {
    const y = back ? spots[kind + '/' + val] || 0 : 0;
    while (y > document.documentElement.scrollHeight - innerHeight && shown < list.length) more();
    scrollTo(0, y);
  }
  back = false;
}
let back = false, lastY = 0;
history.scrollRestoration = 'manual';
addEventListener('popstate', () => { back = true; });
addEventListener('hashchange', route);
document.addEventListener('click', e => { if (e.target.closest('a[href^="#/"]')) setTimeout(() => { back = false; }); }, true);
addEventListener('scroll', () => { lastY = scrollY; $('top').classList.toggle('solid', scrollY > 40); hideFloat(); }, { passive: true });

$('search').addEventListener('input', e => {
  const q = e.target.value.trim(), hash = q ? url('search', q) : '#/clips';
  if (base.kind === 'search') history.replaceState(null, '', hash); else history.pushState(null, '', hash);
  route();
});
$('sort').addEventListener('change', renderList);

/* ───────── Hover previews: one shared video ───────── */
const peek = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true });
let hoverTimer, hoverCard;
function stopHover() { clearTimeout(hoverTimer); hoverCard = null; peek.pause(); peek.removeAttribute('src'); peek.load(); peek.remove(); }
function peekIn(box, v) {
  if (!v.video) return;
  peek.style.opacity = 0; peek.src = v.video; box.append(peek);
  peek.onplaying = () => { peek.style.opacity = 1; };
  peek.play().catch(() => {});
}
if (mouseUser) $('grid').addEventListener('pointerover', e => {
  const c = e.target.closest('.card');
  if (c === hoverCard) return;
  stopHover(); hoverCard = c;
  if (c) hoverTimer = setTimeout(() => { const a = c.querySelector('a'); peekIn(a, byId.get(c.dataset.id)); a.append(a.querySelector('.cap')); }, 160);
});
if (mouseUser) $('grid').addEventListener('pointerleave', stopHover);

function hideFloat() { if ($('float').classList.contains('on')) { $('float').classList.remove('on'); stopHover(); } }
let floatFor = null;
if (mouseUser) for (const box of [$('seriesList'), $('animatorList')]) {
  box.addEventListener('pointermove', e => {
    const a = e.target.closest('a'), f = $('float');
    if (!a) { floatFor = null; return hideFloat(); }
    f.style.transform = `translate(${Math.min(e.clientX + 24, innerWidth - 356)}px,${e.clientY > innerHeight / 2 ? e.clientY - 215 : e.clientY + 24}px)`;
    if (floatFor === a && f.classList.contains('on')) return;
    floatFor = a; stopHover();
    const name = decodeURIComponent(a.hash.split('/').slice(2).join('/'));
    const own = views.filter(v => v[a.dataset.hover] === name), v = own.find(x => x.sharp) || own[0];
    f.innerHTML = pic(v); f.classList.add('on');
    hoverTimer = setTimeout(() => peekIn(f, v), 200);
  });
  box.addEventListener('pointerleave', () => { floatFor = null; hideFloat(); });
}

/* ───────── The impact frame: a flash of ink when a clip opens ───────── */
function impact(v) {
  const box = $('impact');
  if (reduced || !box.showPopover) return;
  const cv = box.querySelector('canvas'), im = box.querySelector('img'), x = cv.getContext('2d');
  im.style.visibility = ''; im.dataset.full = v.full; im.src = v.thumb;
  const w = cv.width = innerWidth, h = cv.height = innerHeight, R = Math.hypot(w, h);
  const lines = n => {
    x.clearRect(0, 0, w, h); x.fillStyle = '#fff';
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, d = .003 + Math.random() * .022, r = R * (.16 + Math.random() * .24);
      x.beginPath(); x.moveTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * .7);
      x.lineTo(w / 2 + Math.cos(a - d) * R, h / 2 + Math.sin(a - d) * R); x.lineTo(w / 2 + Math.cos(a + d) * R, h / 2 + Math.sin(a + d) * R); x.fill();
    }
  };
  try { box.hidePopover(); } catch {}
  box.showPopover(); lines(120);
  setTimeout(() => lines(70), 90);
  setTimeout(() => { try { box.hidePopover(); } catch {} }, 210);
}

/* ───────── Player ───────── */
const P = $('player'), V = $('video'), trail = $('trail'), tx = trail.getContext('2d');
let now = null, queue = [], mark = [null, null], reel = false, trails = false, old = [], lastFrame = -1;

function openClip(v) {
  const fresh = !P.open;
  if (now === v && !fresh) return;
  if (fresh) {
    stopHover(); hideFloat();
    if (!queue.includes(v)) queue = list.includes(v) ? list : [v, ...views.filter(x => x !== v).sort((a, b) => mixOf(a.id) - mixOf(b.id))];
    P.showModal(); document.documentElement.style.overflow = 'hidden'; impact(v);
  }
  now = v; mark = [null, null]; old = []; lastFrame = -1;
  P.style.setProperty('--a', colors[v.id] || '#ff4a36');
  $('pTitle').textContent = v.title;
  $('pBy').innerHTML = [v.title !== v.series && `<a href="${url('series', v.series)}">${esc(v.series)}</a>`, v.title === v.series && `<a href="${url('series', v.series)}">All ${esc(v.series)} clips</a>`, v.animator && `animated by <a href="${url('animator', v.animator)}">${esc(v.animator)}</a>`, v.character && esc(v.character)].filter(Boolean).join(', ');
  $('pTags').innerHTML = v.tags.map(t => `<a href="${url('tag', t)}">${esc(t)}</a>`).join('');
  $('srcLink').href = v.post ? `https://www.sakugabooru.com/post/show/${v.post}` : v.link || '#';
  const st = $('still'); st.style.visibility = ''; st.dataset.full = v.full; st.src = v.thumb;
  $('screen').classList.remove('live'); $('fail').hidden = true; tx.clearRect(0, 0, trail.width, trail.height);
  $('deck').hidden = $('dlBtn').hidden = !v.video;
  if (v.video) { V.src = v.video; V.loop = !reel; V.play().catch(() => {}); } else { stopVideo(); failed('This one can’t play here.'); }
  drawMarks(); drawSave(); drawStrip();
  P.scrollTop = 0;
}
function stopVideo() { V.pause(); V.removeAttribute('src'); V.load(); }
function closeClip() {
  if (!P.open) return;
  $('dl').close(); P.close(); stopVideo(); now = null; queue = []; setReel(false);
  document.documentElement.style.overflow = '';
}
function leave() { const h = base.kind ? url(base.kind, base.val).replace(/\/$/, '') : '#/'; history.replaceState(null, '', h); route(); }
P.addEventListener('cancel', e => { e.preventDefault(); leave(); });
function failed(msg) { $('fail').hidden = false; $('fail').innerHTML = `<p>${msg} ${now.link ? `<a href="${esc(now.link)}" target="_blank" rel="noopener">Open the link</a>` : ''}</p>`; }
V.addEventListener('error', () => { if (now && V.getAttribute('src')) failed('This clip didn’t load. Its link may have expired.'); });
V.addEventListener('loadeddata', () => { $('screen').classList.add('live'); trail.width = V.videoWidth; trail.height = V.videoHeight; $('seek').max = V.duration || 1; speed(rate); });
V.addEventListener('ended', () => { if (reel) go(1); });
for (const t of ['play', 'pause']) V.addEventListener(t, () => { $('playBtn').innerHTML = icon(V.paused ? 'play' : 'pause'); });

function go(d) {
  const n = queue[(queue.indexOf(now) + d + queue.length) % queue.length];
  history.replaceState(null, '', url('clip', n.id)); openClip(n);
}
function drawStrip() {
  const i = queue.indexOf(now), from = Math.max(0, Math.min(i - 3, queue.length - 14));
  $('strip').innerHTML = queue.length < 2 ? '' : queue.slice(from, from + 14).map(v => `<button data-clip="${esc(v.id)}" aria-label="${esc(v.title)}" ${v === now ? 'aria-current="true"' : ''}>${pic(v)}</button>`).join('');
}
let rate = 1;
function speed(r) { rate = V.playbackRate = r; document.querySelectorAll('[data-speed]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.speed === r)); }
const step = n => { V.pause(); V.currentTime = Math.max(0, Math.min((V.duration || 0) - .001, (Math.floor(V.currentTime * FPS + .01) + n + .5) / FPS)); };
const toggle = () => V.paused ? V.play().catch(() => {}) : V.pause();
function setReel(on) { reel = on; V.loop = !on; $('reelBtn').setAttribute('aria-pressed', on); }
function setMark(i) {
  if (mark[i] !== null) mark[i] = null; else mark[i] = V.currentTime;
  if (mark[0] !== null && mark[1] !== null && mark[1] - mark[0] < 1 / FPS) mark[1 - i] = null;
  drawMarks();
}
function drawMarks() {
  const d = V.duration || 1, a = mark[0] ?? 0, b = mark[1] ?? d, on = mark[0] !== null || mark[1] !== null;
  $('range').style.cssText = on ? `left:${a / d * 100}%;width:${(b - a) / d * 100}%` : 'width:0';
  document.querySelector('[data-do=in]').setAttribute('aria-pressed', mark[0] !== null);
  document.querySelector('[data-do=out]').setAttribute('aria-pressed', mark[1] !== null);
}
$('seek').addEventListener('input', e => { V.pause(); V.currentTime = +e.target.value; });

/* Trails: the last drawings stay on screen, like onion skin on a light table. */
function drawTrail(f) {
  if (f < lastFrame || f - lastFrame > 12) old = [];
  if (f === lastFrame) return;
  lastFrame = f;
  tx.clearRect(0, 0, trail.width, trail.height);
  if (!trails) { old = []; return; }
  const c = old.length >= 10 ? old.shift() : document.createElement('canvas');
  c.width = trail.width / 2; c.height = trail.height / 2;
  c.getContext('2d').drawImage(V, 0, 0, c.width, c.height);
  for (let i = 0; i < old.length; i += 2) { tx.globalAlpha = .16 + .04 * i; tx.drawImage(old[i], 0, 0, trail.width, trail.height); }
  old.push(c);
}
(function tick() {
  requestAnimationFrame(tick);
  if (!P.open || !V.duration) return;
  if (mark[1] !== null && !V.paused && V.currentTime >= mark[1] || mark[0] !== null && !V.paused && V.currentTime < mark[0] - .05) V.currentTime = mark[0] ?? 0;
  const f = Math.floor(V.currentTime * FPS + .01);
  $('time').textContent = `${Math.floor(f / 24)}+${String(f % 24).padStart(2, '0')}`;
  if (document.activeElement !== $('seek') || !V.paused) $('seek').value = V.currentTime;
  if (V.readyState > 1 && !V.seeking) drawTrail(f);
})();

/* ───────── Small actions ───────── */
let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg;
  if (t.showPopover) { try { t.hidePopover(); } catch {} t.showPopover(); }
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { try { t.hidePopover(); } catch {} }, 2400);
}
const copy = (s, msg) => navigator.clipboard.writeText(s).then(() => toast(msg)).catch(() => toast('Your browser blocked copying'));
function drawSave() { if (now) { $('saveBtn').textContent = saved.has(now.id) ? 'Saved' : 'Save'; $('saveBtn').setAttribute('aria-pressed', saved.has(now.id)); } }
function save(v) {
  const on = !saved.has(v.id);
  on ? saved.add(v.id) : saved.delete(v.id);
  store('cv_saved', JSON.stringify([...saved])); countSaved(); drawSave();
  document.querySelectorAll('.card').forEach(c => { if (c.dataset.id === v.id) { const b = c.querySelector('[data-do=save]'); b.setAttribute('aria-pressed', on); b.classList.toggle('saved', on); } });
  if (base.kind === 'saved' && !P.open) renderList();
}
const playable = () => views.filter(v => v.video && !v.video.includes('cdn.discordapp.com'));
const any = a => a[Math.floor(Math.random() * a.length)];
const visit = v => { if (v) location.hash = url('clip', v.id); };

/* ───────── Download on phones ─────────
   Sakugabooru doesn't let other sites fetch its files, so a script can't save them.
   The phone's own browser can. Android: hold a link to the video. iPhone: open it, then Share,
   because holding a video link there starts the full-screen player over the menu. */
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function download(v) {
  V.pause();
  $('dlLink').href = v.video;
  $('dlLink').textContent = iPhone ? 'Open the video' : 'Hold this button';
  $('dl').classList.toggle('ios', iPhone);
  $('dlSteps').innerHTML = (iPhone
    ? ['Tap <b>Open the video</b> below. It may fill your whole screen.', 'If it does, swipe it down or tap the X. The small video page that is left is the right one.', 'Tap Safari’s <b>Share</b> button (the square with an arrow), then <b>Save to Files</b>.', 'Want it in Photos? Open it in the Files app, tap Share, then <b>Save Video</b>.']
    : ['Hold the button below until a menu opens.', 'Tap <b>Download link</b>. The video goes to your Downloads folder.']).map(s => `<li>${s}</li>`).join('');
  $('dlBrowser').textContent = iPhone ? 'Safari' : 'Chrome';
  $('dl').showModal();
}

/* ───────── Manage ───────── */
const newId = () => 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
function readForm(f) {
  const o = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, v.trim()]));
  if (!o.anime || !o.sceneType || !o.character || !o.name || !o.discordLink) { toast('Fill in every field marked *'); return null; }
  if (!web(o.discordLink)) { toast('The clip link must start with https://'); return null; }
  o.tags = o.tags.split(',').map(t => t.trim()).filter(Boolean);
  return o;
}
const changed = msg => { dirty = true; refresh(); toast(msg + '. Export to keep it.'); };
$('addForm').addEventListener('submit', e => {
  e.preventDefault();
  const o = readForm(e.target); if (!o) return;
  clips.push({ id: newId(), anime: o.anime, sceneType: o.sceneType, character: o.character, name: o.name, thumbnail: o.thumbnail, discordLink: o.discordLink, tags: o.tags, addedAt: today() });
  if ($('quickMode').checked) { for (const k of ['name', 'thumbnail', 'discordLink']) $('inp-' + k).value = ''; $('inp-name').focus(); } else e.target.reset();
  changed('Clip added');
});
let editing = null;
function edit(v) {
  editing = v.c;
  for (const k of ['anime', 'sceneType', 'character', 'name', 'thumbnail', 'discordLink']) $('edit-' + k).value = v.c[k] || '';
  $('edit-tags').value = (v.c.tags || []).join(', ');
  $('edit').showModal();
}
$('editForm').addEventListener('submit', e => {
  e.preventDefault();
  const o = readForm(e.target); if (!o) return;
  Object.assign(editing, o); $('edit').close();
  const id = now && now.id; changed('Clip updated');
  if (id) { now = null; queue = queue.map(v => byId.get(v.id)).filter(Boolean); openClip(byId.get(id)); }
});
function remove(v) {
  if (!confirm(`Delete “${v.c.name}”?`)) return;
  clips = clips.filter(c => c !== v.c);
  if (P.open) leave();
  changed('Clip deleted');
}
function bulk() {
  let arr; try { arr = JSON.parse($('bulkJson').value); } catch { return toast('That is not valid JSON'); }
  if (!Array.isArray(arr)) return toast('Paste a list: [ … ]');
  const good = arr.filter(c => c && (c.name || c.discordLink));
  for (const c of good) clips.push({ id: newId(), anime: c.anime || 'Unknown', sceneType: c.sceneType || 'Unknown', character: c.character || 'Unknown', name: c.name || 'Untitled', thumbnail: c.thumbnail || '', discordLink: c.discordLink || '', tags: Array.isArray(c.tags) ? c.tags : [], addedAt: c.addedAt || today() });
  $('bulkJson').value = ''; changed(`${plural(good.length, 'clip')} added`);
}
function exportData() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(clips, null, 2)], { type: 'application/json' }));
  a.download = 'data.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  dirty = false; toast('Exported data.json');
}
$('importFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!Array.isArray(d)) throw 0; clips = d; refresh(); toast(`Imported ${plural(d.length, 'clip')}`); } catch { toast('That file is not a clip list'); }
});
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

const DO = {
  random: () => visit(any(playable())),
  reel: () => { const all = playable(); if (!all.length) return; queue = all.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]); setReel(true); visit(queue[0]); },
  theme: () => { const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = t; store('cv_theme', t); },
  manage: () => $('manage').showModal(), closemanage: () => $('manage').close(), closeedit: () => $('edit').close(),
  editmode: () => { admin = !admin; document.body.classList.toggle('admin', admin); $('editMode').setAttribute('aria-pressed', admin); },
  bulk, export: exportData, import: () => $('importFile').click(),
  close: leave, prev: () => go(-1), next: () => go(1), toggle, step: () => step(1), stepback: () => step(-1),
  trails: () => { trails = !trails; lastFrame = -1; document.querySelector('[data-do=trails]').setAttribute('aria-pressed', trails); },
  ink: () => document.querySelector('[data-do=ink]').setAttribute('aria-pressed', $('screen').classList.toggle('ink')),
  in: () => setMark(0), out: () => setMark(1), reelmode: () => setReel(!reel),
  download, closedl: () => $('dl').close(),
  save, edit, delete: remove, copy: v => copy(v.link, 'Clip link copied'), share: () => copy(location.href, 'Page link copied')
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const c = b.closest('.card'), v = c ? byId.get(c.dataset.id) : now;
  if (b.dataset.do) DO[b.dataset.do](v);
  else if (b.dataset.speed) speed(+b.dataset.speed);
  else if (b.dataset.clip) { history.replaceState(null, '', url('clip', b.dataset.clip)); openClip(byId.get(b.dataset.clip)); }
  else if (b.dataset.who) { who = who === b.dataset.who ? '' : b.dataset.who; renderList(); }
});
V.addEventListener('click', toggle);
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!P.open) { if (e.key === '/' && !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $('search').focus(); } return; }
  if ($('edit').open || $('dl').open) return;
  if (/^( |Enter)$/.test(e.key) && document.activeElement.closest('a,button') && document.activeElement.matches(':focus-visible')) return;
  const f = { ' ': toggle, ArrowLeft: () => step(-1), ArrowRight: () => step(1), ArrowUp: () => go(-1), ArrowDown: () => go(1), t: DO.trails, k: DO.ink, i: DO.in, o: DO.out, s: () => save(now) }[e.key.length > 1 ? e.key : e.key.toLowerCase()];
  if (f) { e.preventDefault(); f(); }
});

/* ───────── Start ───────── */
(async () => {
  try {
    const r = await fetch('./data.json', { cache: 'no-cache' });
    if (!r.ok) throw 0;
    clips = await r.json();
    if (!Array.isArray(clips)) throw 0;
  } catch { clips = []; toast('The clip list didn’t load. Refresh to try again.'); }
  tidy(); renderIndexes(); countSaved(); route();
  const tip = $('tip'), wall = $('wall');
  let tipId = null;
  const w = await startWall({
    canvas: wall, reduced, onPick: id => visit(byId.get(id)),
    onHover: (id, m) => {
      if (id !== tipId) { tipId = id; const v = byId.get(id); tip.classList.toggle('on', !!v); wall.classList.toggle('hot', !!v); if (v) tip.textContent = v.title === v.series ? v.title : `${v.title}, ${v.series}`; }
      if (id && m) tip.style.transform = `translate(${Math.min(m[0] + 18, innerWidth - 310)}px,${m[1] + 20}px)`;
    }
  });
  if (w) { colors = w.colors; if (now) P.style.setProperty('--a', colors[now.id] || '#ff4a36'); }
})();
