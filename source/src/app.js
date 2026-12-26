/* The page: game list, board, graph, report. LIVE is true in the copy that may call chess.com itself. */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = {
  get(k, d) { try { const v = localStorage.getItem('chess-review:' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('chess-review:' + k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem('chess-review:' + k); } catch { } }
};
const CLOSED = 'This page can’t reach chess.com on its own.';
const mark = l => `<span class="mk ${l}" style="background:var(--${l})" aria-hidden="true">${LABELS[l].mark}</span>`;

const S = { games: [], g: null, lines: null, out: null, ply: 0, flip: false, side: null, retry: null, pick: null, busy: null, user: store.get('user', DATA.user), show: 40, months: null, res: 'all', cls: 'all' };
// Reviews kept on this device by an engine the page no longer has are dropped, so they are done again.
try {
  for (const k of Object.keys(localStorage)) if (k.startsWith('chess-review:lines:')) { let v = null; try { v = JSON.parse(localStorage.getItem(k)); } catch { } if (!v || !ENGINES[v.e]) localStorage.removeItem(k); }
} catch { }
const ready = {}; for (const id in DATA.reviews) ready[id] = { e: DATA.engine, l: DATA.reviews[id] };              // reviews worked out ahead of time, by game id
const accCache = {};

/* ---------- games ---------- */
const mine = g => { const u = S.user.toLowerCase(); return g.white.name.toLowerCase() === u ? 'w' : g.black.name.toLowerCase() === u ? 'b' : ''; };
const saved = id => { const v = store.get('lines:' + id, null); return v && ENGINES[v.e] ? v : ready[id] || null; }; // {e: engine, l: lines}
const speed = g => { const m = /^(\d+)(?:\/(\d+))?(?:\+(\d+))?$/.exec(g.tc || ''); if (!m) return ''; if (m[2]) return Math.round(m[2] / 86400) + ' days a move'; return (m[1] < 60 ? m[1] + ' sec' : m[1] / 60 + ' min') + (m[3] ? ' + ' + m[3] : ''); };
const when = g => g.end ? new Date(g.end * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: new Date(g.end * 1000).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) : '';
const outcome = g => { const m = mine(g); return g.result === '1/2-1/2' ? 'D' : g.result === '*' || !m ? '–' : (g.result === '1-0') === (m === 'w') ? 'W' : 'L'; };

function addGames(list, keep) {
  const have = new Set(S.games.map(g => g.id)), fresh = [];
  for (const g of list) if (!have.has(g.id)) { have.add(g.id); S.games.push(g); fresh.push(g); }
  S.games.sort((a, b) => (b.end || 0) - (a.end || 0));
  if (keep && fresh.length) {
    const old = store.get('added', []);
    const slim = fresh.map(({ fens, moves, over, ...g }) => g);
    let all = [...slim, ...old].slice(0, 300);
    while (all.length && !store.set('added', all)) all = all.slice(0, Math.floor(all.length / 2));
  }
  return fresh;
}

function drawGames() {
  const pass = S.games.filter(g => (S.res === 'all' || outcome(g) === S.res) && (S.cls === 'all' || g.cls === S.cls));
  const opt = (v, t, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`;
  const html = where => `<h2>${where === 'gamesDlg' ? '' : 'My games'}</h2>
    <div class="filters"><select data-f="res" id="${where}Res" aria-label="Result">${[['all', 'All results'], ['W', 'Wins'], ['L', 'Losses'], ['D', 'Draws']].map(o => opt(...o, S.res)).join('')}</select>
    <select data-f="cls" id="${where}Cls" aria-label="Time control">${[['all', 'All speeds'], ['rapid', 'Rapid'], ['blitz', 'Blitz'], ['bullet', 'Bullet'], ['daily', 'Daily']].map(o => opt(...o, S.cls)).join('')}</select></div>
    <div class="list">${pass.slice(0, S.show).map(g => {
      const m = mine(g), foe = m === 'b' ? g.white : g.black, a = accCache[g.id], o = outcome(g), op = a ? a.opening : '';
      const title = m ? foe.name : g.white.name + ' – ' + g.black.name;
      return `<button class="game" data-g="${esc(g.id)}"${S.g && S.g.id === g.id ? ' aria-current="true"' : ''}><span class="res ${o === '–' ? '' : o}">${o}</span><b>${esc(title)}</b><span class="num">${a ? a[m || 'w'].toFixed(0) + '%' : ''}</span><small>${esc([when(g), speed(g), op].filter(Boolean).join(' · '))}</small></button>`;
    }).join('') || (S.games.length ? '<p>No games match.</p>' : '<p>Your games will show here.</p>')}</div>
    ${pass.length > S.show ? '<button data-more="1">Show more</button>' : S.months && S.months.length ? '<button data-older="1">Load older games</button>' : ''}`;
  for (const id of ['games', 'gamesDlg']) {
    const box = $(id), y = box.querySelector('.list')?.scrollTop || 0;
    box.innerHTML = (id === 'gamesDlg' ? '<div class="head"><h2>My games</h2><button data-close="1">Close</button></div>' : '') + html(id).replace('<h2></h2>', '');
    box.querySelector('.list').scrollTop = y;
  }
}
for (const id of ['games', 'gamesDlg']) {
  $(id).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g) { $('gamesDlg').close(); openGame(S.games.find(g => g.id === b.dataset.g)); }
    if (b.dataset.close) $('gamesDlg').close();
    if (b.dataset.more) { S.show += 40; drawGames(); }
    if (b.dataset.older) loadMonth();
  });
  $(id).addEventListener('change', e => { S[e.target.dataset.f] = e.target.value; drawGames(); });
}
// accuracy and opening for games already reviewed, worked out in spare moments
function fillCache() {
  const g = S.games.find(g => !accCache[g.id] && saved(g.id));
  if (!g) return;
  if (!g.fens) finishGame(g);
  const v = saved(g.id), o = judge(g, v.l, mine(g), v.e); accCache[g.id] = { w: o.acc.w ?? 0, b: o.acc.b ?? 0, opening: o.opening.name };
  drawGames(); setTimeout(fillCache, 30);
}

function note(t) { $('note').hidden = !t; $('note').textContent = t || ''; }

/* ---------- loading from chess.com ---------- */
async function api(path) {
  const r = await fetch('https://api.chess.com/pub/player/' + path);
  if (r.status === 404) throw Object.assign(new Error('missing'), { missing: true });
  if (!r.ok) throw new Error('chess.com answered with error ' + r.status);
  return r.json();
}
async function loadUser(name) {
  name = name.trim().replace(/^.*\/member\//, ''); if (!name) return;
  $('load').disabled = true; note('Loading games for ' + name + '…');
  try {
    const a = await api(encodeURIComponent(name.toLowerCase()) + '/games/archives');
    if (name.toLowerCase() !== S.user.toLowerCase()) S.games = S.games.filter(g => [g.white.name, g.black.name].some(n => n.toLowerCase() === name.toLowerCase()));
    S.user = name; store.set('user', name); $('user').value = name;
    S.months = a.archives.map(u => u.split('/').slice(-2).join('/'));
    if (!S.months.length) { note(name + ' has no games on chess.com yet.'); drawGames(); return; }
    let got = 0; while (S.months.length && got < 20) got += await loadMonth(true);
    note(''); drawGames(); fillCache();
    if (S.games.length && (!S.g || !S.games.includes(S.g) || !S.touched)) openGame(S.games[0], 0);
  } catch (e) {
    note(e.missing ? 'chess.com has no player called ' + name + '. Check the spelling.' : e instanceof TypeError ? 'Couldn’t reach chess.com. Check your connection, or use Add a game.' : e.message);
  } finally { $('load').disabled = false; }
}
async function loadMonth(quiet) {
  const m = S.months.pop(); let n = 0;
  try {
    const j = await api(encodeURIComponent(S.user.toLowerCase()) + '/games/' + m), list = [];
    for (const a of j.games) try { const g = gameFromApi(a); if (g) list.push(g); } catch { }
    n = addGames(list).length; if (!quiet) S.show += n;
  } catch (e) { S.months.push(m); if (quiet) throw e; note('Couldn’t load older games. Try again in a moment.'); }
  if (!quiet) { drawGames(); fillCache(); }
  return n || 0;
}
$('userForm').addEventListener('submit', e => { e.preventDefault(); loadUser($('user').value); });

/* ---------- adding a game by hand ---------- */
function openPaste() {
  const d = new Date(), url = 'https://api.chess.com/pub/player/' + encodeURIComponent(S.user.toLowerCase()) + '/games/' + d.getUTCFullYear() + '/' + String(d.getUTCMonth() + 1).padStart(2, '0');
  $('monthHelp').innerHTML = (LIVE ? '' : `<p>${CLOSED} You can bring your newest games in with one copy and paste.</p>
    <h3 style="margin-top:12px">All of this month’s games</h3>
    <ol><li>Open <a href="${esc(url)}" target="_blank" rel="noopener">your games page on chess.com</a>. It looks like plain text.</li><li>Select everything and copy it.</li><li>Paste it below and press Add.</li></ol>`) +
    `<h3>One game</h3><p>On chess.com, open the game, press Share, choose PGN and copy it. Then paste it below.</p>`;
  $('pasteMsg').hidden = true; $('pasteDlg').showModal();
}
$('openPaste').onclick = openPaste; $('closePaste').onclick = () => $('pasteDlg').close();
$('openGames').onclick = () => $('gamesDlg').showModal();
$('addPgn').onclick = () => {
  const say = t => { $('pasteMsg').textContent = t; $('pasteMsg').hidden = false; };
  let r; try { r = gamesFromText($('pgn').value); } catch { return say('That text was cut short. Copy the whole page and paste it again.'); }
  if (!r.games.length) return say($('pgn').value.trim() ? 'No game found in that text. It should include the moves, like 1. e4 e5.' : 'Paste a game first.');
  const fresh = addGames(r.games, true), first = [...(fresh.length ? fresh : r.games)].sort((a, b) => (b.end || 0) - (a.end || 0))[0];
  $('pgn').value = ''; $('pasteDlg').close(); S.res = S.cls = 'all';
  note(r.games.length > 1 ? (fresh.length ? fresh.length + ' new game' + (fresh.length > 1 ? 's' : '') + ' added.' : 'All of those games were here already.') : '');
  openGame(S.games.find(g => g.id === first.id)); fillCache();
};

/* ---------- opening a game ---------- */
function openGame(g, ply) {
  if (S.busy) S.busy.stop = true;
  if (!g.fens) finishGame(g);
  Object.assign(S, { g, side: null, retry: null, pick: null, flip: mine(g) === 'b', lines: null, eng: null, out: null, ply: 0 });
  const v = saved(g.id); if (v) { S.lines = v.l; S.eng = v.e; finish(ply); } else { draw(); run(); }
  drawGames();
}
function finish(ply) {
  S.out = judge(S.g, S.lines, mine(S.g), S.eng);
  accCache[S.g.id] = { w: S.out.acc.w ?? 0, b: S.out.acc.b ?? 0, opening: S.out.opening.name };
  if (ply !== undefined) S.ply = Math.min(ply, S.g.moves.length);
  draw();
}

/* ---------- running the engine ---------- */
let pool = null, lightData = null, loading = null;
const LEVELS = { 200000: 'Quick', 500000: 'Normal', 2000000: 'Deep' };
const FULL_ID = '19-full';
const onPC = !/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent) && !(/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const canFull = !!FULL && onPC;
const engineNow = () => canFull && store.get('full', false) ? FULL_ID : LIGHT;

async function lightBytes(tell) {
  if (lightData) return lightData;
  let text;
  if ($('engine-data')) text = $('engine-data').textContent;
  else {
    const r = await fetch('engine.json'); if (!r.ok) throw new Error('The engine file did not load. Reload the page to try again.');
    const rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; tell('Loading the engine, ' + (n / 1e6).toFixed(1) + ' of ' + (ENGINE_SIZE / 1e6).toFixed(1) + ' MB', n / ENGINE_SIZE); }
    text = await new Blob(parts).text();
  }
  const [{ src, wasm }] = JSON.parse(text), bin = atob(wasm), b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return lightData = { src, module: await WebAssembly.compile(b) };
}

/* The full engine is about 95 MB, so it is fetched only when asked for and then kept in this browser (IndexedDB). */
const shelf = {
  db: null,
  open() { return this.db || (this.db = new Promise((ok, no) => { const r = indexedDB.open('chess-review', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); },
  async do(mode, f) { const d = await this.open(); return new Promise((ok, no) => { const t = d.transaction('files', mode), q = f(t.objectStore('files')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); },
  async get(k) { try { return await this.do('readonly', s => s.get(k)); } catch { return undefined; } },
  async put(k, v) { try { await this.do('readwrite', s => s.put(v, k)); return true; } catch { return false; } },
  async clear() { try { await this.do('readwrite', s => s.clear()); } catch { } }
};
const mb = n => Math.round(n / 1048576);
async function rightFile(buf) { // the exact file this page was tested with, nothing else
  if (buf.byteLength !== FULL.size) return false;
  if (!self.crypto || !crypto.subtle) return true;
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('') === FULL.sha;
}
async function fullKept() { const b = await shelf.get(FULL_ID); return b && b.size === FULL.size ? b : null; }
async function keepFull(buf) {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  await shelf.clear(); return shelf.put(FULL_ID, new Blob([buf]));
}
let fullOnce = null; // when the browser can't keep it: good for this visit
async function downloadFull(tell, signal) {
  const bufs = []; let n = 0;
  for (let i = 0; i < FULL.parts; i++) {
    const key = 'part' + i, had = await shelf.get(key); // finished parts survive a stopped download
    if (had) { bufs.push(had); n += had.size; tell('Downloading the full engine, ' + mb(n) + ' of ' + mb(FULL.size) + ' MB', n / FULL.size); continue; }
    const r = await fetch('engine-full/' + i + '.bin', { signal }); if (!r.ok) throw new Error('The full engine did not download. Try again in a moment.');
    const rd = r.body.getReader(), got = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; got.push(value); n += value.length; tell('Downloading the full engine, ' + mb(n) + ' of ' + mb(FULL.size) + ' MB', n / FULL.size); }
    const b = new Blob(got); bufs.push(b); await shelf.put(key, b);
  }
  tell('Checking the download', 1);
  const buf = await new Blob(bufs).arrayBuffer();
  if (!await rightFile(buf)) { await shelf.clear(); throw new Error('The download was damaged, so it was thrown away. Try again.'); }
  if (!await keepFull(buf)) fullOnce = buf;
}
async function fullBytes(tell) {
  tell('Opening the full engine', 0);
  const b = fullOnce || await fullKept();
  if (!b) { store.set('full', false); drawReport(); throw new Error('The full engine is no longer in this browser. Switch Full strength on again to get it back.'); }
  return { src: FULL.src, module: await WebAssembly.compile(b.size ? await b.arrayBuffer() : b) };
}
function closePool() { if (pool) pool.list.forEach(e => e.quit()); pool = null; }
async function engines(tell, id) {
  if (pool && pool.id === id) return pool.list;
  closePool();
  const d = id === LIGHT ? await lightBytes(tell) : await fullBytes(tell), spare = Math.max(1, (navigator.hardwareConcurrency || 2) - 1);
  // the full engine needs about half a gigabyte a copy
  const most = id === FULL_ID ? (navigator.deviceMemory && navigator.deviceMemory < 8 ? 1 : 2) : matchMedia('(max-width:680px)').matches ? 2 : 4;
  tell('Starting the engine', 1);
  pool = { id, list: await Promise.all(Array.from({ length: Math.min(most, spare) }, () => new Engine(d.src, d.module).start())) };
  return pool.list;
}
async function switchFull(on) {
  if (S.busy) $('cancel').click();
  note('');
  if (!on) { store.set('full', false); closePool(); return drawReport(); }
  if (!await fullKept() && !fullOnce) {
    if (!FULL.parts) { drawReport(); $('fullMsg').hidden = true; return $('fullDlg').showModal(); }
    loading = new AbortController();
    try { await downloadFull(tell, loading.signal); }
    catch (e) { if (e.name !== 'AbortError') note(e instanceof TypeError ? 'The full engine did not download. Check your connection and switch it on again; it carries on from where it stopped.' : e.message); $('prog').hidden = true; return drawReport(); }
    finally { loading = null; }
  }
  fullReady();
}
function fullReady() {
  store.set('full', true); $('prog').hidden = true; if (fullOnce) note('This browser can’t keep the full engine, so it will be needed again next time.');
  if (S.g && !S.g.blank && S.eng !== FULL_ID) run(); else drawReport();
}
$('fullFile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  const say = t => { $('fullMsg').textContent = t; $('fullMsg').hidden = false; };
  if (f.size !== FULL.size) { e.target.value = ''; return say('That isn’t the full engine file. It should be about ' + mb(FULL.size) + ' MB.'); }
  say('Checking the file…');
  const buf = await f.arrayBuffer(); e.target.value = '';
  if (!await rightFile(buf)) return say('That file is damaged or a different version. Download it again.');
  if (!await keepFull(buf)) fullOnce = buf;
  $('fullDlg').close(); fullReady();
};
$('closeFull').onclick = () => $('fullDlg').close();

function tell(t, part) { $('prog').hidden = false; $('progText').textContent = t; const pc = Math.round(Math.min(1, part) * 100); $('progPc').textContent = pc + '%'; $('progBar').firstElementChild.style.width = pc + '%'; $('progBar').setAttribute('aria-valuenow', pc); }
let turn = Promise.resolve();
function run() {
  const g = S.g, job = { stop: false }; if (S.busy) S.busy.stop = true; S.busy = job;
  const nodes = store.get('nodes', 500000), id = engineNow();
  tell('Getting ready', 0); drawReport(); drawCoach();
  turn = turn.then(async () => {
    if (job.stop) return;
    try {
      const say = (t, p) => { if (!job.stop) tell(t, p); };
      const en = await engines(say, id);
      const lines = await analyseGame(g, en, nodes, (n, all, i, out) => {
        if (job.stop) return; say('Checked ' + Math.min(n, all - 1) + ' of ' + (all - 1) + ' moves', n / all);
        if (S.g === g) { S.partial = out; drawGraph(); }
      }, () => job.stop);
      if (!lines || S.g !== g) return;
      saveLines(g.id, { e: id, l: lines }); S.lines = lines; S.eng = id; S.partial = null; S.busy = null; finish(S.ply); drawGames();
    } catch (e) { if (!job.stop) note(e.message); }
    finally { if (S.busy === job || !S.busy) { S.busy = null; S.partial = null; $('prog').hidden = true; draw(); } }
  });
}
function saveLines(id, v) {
  const key = store.get('kept', []).filter(x => x !== id); key.push(id); ready[id] = v; // for this visit, even with no storage
  store.del('lines:' + id);
  while (!store.set('lines:' + id, v) && key.length > 1) store.del('lines:' + key.shift());
  while (key.length > 120) store.del('lines:' + key.shift());
  store.set('kept', key);
}
$('cancel').onclick = () => { if (loading) loading.abort(); if (S.busy) S.busy.stop = true; S.busy = null; S.partial = null; $('prog').hidden = true; draw(); };

/* ---------- board ---------- */
const now = () => {
  if (S.side) { const x = S.side.line[S.side.k]; return { fen: x ? x.fen : S.side.fen, mv: x && x.m }; }
  return { fen: S.g.fens[S.ply], mv: S.ply ? S.g.moves[S.ply - 1] : null };
};
const at = sq => { const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1; return S.flip ? [7 - f, r] : [f, 7 - r]; };
let boardFlip = null; const pieces = [];
function drawBoard() {
  const { fen, mv } = now();
  if (boardFlip !== S.flip) {
    boardFlip = S.flip; let h = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const f = S.flip ? 7 - x : x, r = S.flip ? y : 7 - y;
      h += `<div data-s="${'abcdefgh'[f]}${r + 1}" class="${(x + y) % 2 ? 'd' : ''}">${x === 0 ? `<em class="r">${r + 1}</em>` : ''}${y === 7 ? `<em class="f">${'abcdefgh'[f]}</em>` : ''}</div>`;
    }
    $('squares').innerHTML = h;
  }
  // pieces: reuse the picture already on (or nearest to) each square, so moves slide
  const want = []; fen.split(' ')[0].split('/').forEach((row, i) => { let f = 0; for (const ch of row) if (ch > '0' && ch < '9') f += +ch; else want.push({ t: (ch < 'a' ? 'w' : 'b') + ch.toLowerCase(), sq: 'abcdefgh'[f++] + (8 - i) }); });
  const left = pieces.splice(0), put = [];
  const rest = want.filter(w => { const k = left.findIndex(p => p.sq === w.sq && p.t === w.t); if (k < 0) return true; put.push(left.splice(k, 1)[0]); });
  const gap = (a, b) => Math.hypot(a.charCodeAt(0) - b.charCodeAt(0), a[1] - b[1]);
  for (const w of rest) {
    const c = left.filter(p => p.t === w.t).sort((a, b) => gap(a.sq, w.sq) - gap(b.sq, w.sq))[0]; let p;
    if (c) { left.splice(left.indexOf(c), 1); p = c; } else { p = { t: w.t, el: new Image() }; p.el.src = PIECES[w.t]; p.el.alt = ''; p.el.draggable = false; $('pieces').append(p.el); }
    p.sq = w.sq; put.push(p);
  }
  left.forEach(p => p.el.remove()); pieces.push(...put);
  for (const p of pieces) { const [x, y] = at(p.sq); p.el.style.transform = `translate(${x * 100}%,${y * 100}%)`; }

  const r = !S.side && S.out && S.ply ? S.out.moves[S.ply - 1] : null, hide = S.retry !== null;
  const targets = S.pick ? new Chess(fen).moves({ square: S.pick, verbose: true }).map(m => m.to) : [];
  for (const d of $('squares').children) {
    const s = d.dataset.s, on = mv && !hide && (s === mv.from || s === mv.to);
    d.style.setProperty('--tint', on ? (r ? `var(--${r.label})` : '#dcae2a') : 'transparent');
    d.classList.toggle('sel', S.pick === s); d.classList.toggle('dot', targets.includes(s));
  }
  $('badge').hidden = !(r && !hide);
  if (r && !hide) { const [x, y] = at(mv.to); $('badge').innerHTML = mark(r.label); $('badge').style.left = Math.min(98, (x + 1) * 12.5) + '%'; $('badge').style.top = Math.max(1.5, y * 12.5) + '%'; }
  // arrow: what was better, or the engine's plan from here
  let arrow = '';
  if (!S.side && !hide && r && !r.isBest && r.best && r.label !== 'book') arrow = line(r.best.pv[0]);
  $('arrows').innerHTML = arrow;

  const L = S.side ? null : (S.lines || S.partial || [])[S.ply], score = L && L[0];
  const c = new Chess(fen), w = S.side ? sideWin() : c.isCheckmate() ? (c.turn() === 'w' ? 0 : 100) : c.isGameOver() ? 50 : score ? lineWin(score) : null;
  $('bar').classList.toggle('flip', S.flip); $('bar').firstElementChild.style.height = (w ?? 50) + '%';
  const t = $('bar').lastElementChild, white = (w ?? 50) >= 50;
  t.textContent = c.isCheckmate() ? '#' : S.side || !score ? '' : scoreText(score).replace(/^[+-]/, ''); t.style.color = white ? '#10181b' : '#fff';
  t.style.top = white !== S.flip ? 'auto' : '4px'; t.style.bottom = white !== S.flip ? '4px' : 'auto';
  $('bar').setAttribute('aria-label', w === null ? 'No evaluation yet' : 'White’s winning chances: ' + Math.round(w) + '%');
  for (const [id, col] of [['pTop', S.flip ? 'w' : 'b'], ['pBottom', S.flip ? 'b' : 'w']]) {
    const p = S.g[col === 'w' ? 'white' : 'black'], k = S.g.clk || []; let i = S.ply - 1; if (i >= 0 && S.g.moves[i].color !== col) i--;
    const cl = k.length && i >= 0 ? Math.floor(k[i] / 60) + ':' + String(Math.floor(k[i] % 60)).padStart(2, '0') : '';
    $(id).innerHTML = `<i class="${col}"></i><b>${esc(p.name)}</b><span>${p.rating || ''}</span><span class="num">${cl}</span>`;
  }
  $('side').hidden = !S.side && !hide;
  $('side').firstElementChild.textContent = hide ? 'Your turn: find a better move' : S.side ? S.side.title : '';
  $('cFirst').disabled = $('cPrev').disabled = S.side ? S.side.k < 0 : !S.ply;
  $('cLast').disabled = $('cNext').disabled = S.side ? S.side.k >= S.side.line.length - 1 : S.ply >= S.g.moves.length;
  $('cKey').disabled = !S.out || !S.out.key.length;
}
function sideWin() { return S.side.win ?? null; }
function line(u) {
  const c = s => at(s).map(v => v + .5), [x1, y1] = c(u.slice(0, 2)), [x2, y2] = c(u.slice(2, 4)), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
  const hx = x2 - ux * .42, hy = y2 - uy * .42, tip = [x2 - ux * .04, y2 - uy * .04];
  return `<g fill="var(--best)" stroke="var(--best)" opacity=".88"><path d="M${x1 + ux * .3} ${y1 + uy * .3}L${hx} ${hy}" stroke-width=".17" stroke-linecap="round"/><path stroke="none" d="M${tip}L${hx - uy * .25} ${hy + ux * .25}L${hx + uy * .25} ${hy - ux * .25}Z"/></g>`;
}
$('squares').addEventListener('click', e => {
  if (S.retry === null || S.trying) return;
  const s = e.target.closest('div').dataset.s, c = new Chess(S.g.fens[S.retry]), p = c.get(s);
  if (p && p.color === c.turn()) { S.pick = S.pick === s ? null : s; return drawBoard(); }
  if (!S.pick) return;
  const m = c.moves({ square: S.pick, verbose: true }).find(m => m.to === s && (!m.promotion || m.promotion === 'q'));
  S.pick = null; if (m) attempt(m); else drawBoard();
});

/* ---------- stepping ---------- */
function go(p) { S.touched = true; S.side = S.retry = S.pick = null; S.ply = Math.max(0, Math.min(S.g.moves.length, p)); draw(true); }
const step = d => { if (S.side) { S.side.k = Math.max(-1, Math.min(S.side.line.length - 1, S.side.k + d)); draw(true); } else go((S.retry ?? S.ply) + d); };
$('cPrev').onclick = () => step(-1); $('cNext').onclick = () => step(1);
$('cFirst').onclick = () => S.side ? step(-99) : go(0); $('cLast').onclick = () => S.side ? step(99) : go(1e9);
$('cKey').onclick = () => { const k = S.out.key.map(i => i + 1); go(k.find(p => p > S.ply) || k[0]); };
$('cFlip').onclick = () => { S.flip = !S.flip; drawBoard(); };
$('back').onclick = () => { const p = S.retry !== null ? S.retry + 1 : S.ply; go(p); };
addEventListener('keydown', e => {
  if (e.target.closest('input,select,textarea,dialog') || e.ctrlKey || e.metaKey || e.altKey) return;
  const f = { ArrowLeft: () => step(-1), ArrowRight: () => step(1), Home: () => $('cFirst').click(), End: () => $('cLast').click(), f: () => $('cFlip').click() }[e.key];
  if (f) { e.preventDefault(); f(); }
});

// The Android app's back button: close what is open first. Returns false when there is nothing to close.
window.appBack = () => {
  const d = document.querySelector('dialog[open]'); if (d) { d.close(); return true; }
  if (S.side || S.retry !== null) { $('back').click(); return true; }
  return false;
};

/* ---------- graph ---------- */
function drawGraph(hover) {
  const el = $('graph'), W = el.clientWidth || 300, H = 96, n = S.g.moves.length, src = S.lines || S.partial || [], x = i => n ? i / n * W : 0;
  const pts = []; S.g.fens.forEach((_, i) => { if (src[i] && src[i].length || S.lines && i === n) pts.push([x(i), H - posWin(S.g, i, src) / 100 * H]); });
  const cur = x(hover ?? S.ply), dots = S.out && !hover ? S.out.key : S.out ? S.out.key : [];
  el.setAttribute('viewBox', `0 0 ${W} ${H}`);
  el.innerHTML = (pts.length ? `<path fill="#f2f6f4" d="M${pts[0][0]} ${H}${pts.map(p => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('')}L${pts[pts.length - 1][0]} ${H}Z"/>` : '') +
    `<path d="M0 ${H / 2}H${W}" stroke="#84979d" stroke-dasharray="3 4"/>` +
    dots.map(i => `<circle cx="${x(i + 1)}" cy="${Math.max(6, Math.min(H - 6, H - S.out.win[i + 1] / 100 * H))}" r="5" fill="var(--${S.out.moves[i].label})" stroke="#fff" stroke-width="1.5"/>`).join('') +
    `<path d="M${cur} 0V${H}" stroke="var(--accent)" stroke-width="2"/>`;
  const p = hover ?? S.ply, m = p ? S.g.moves[p - 1] : null, s = src[p] && src[p][0];
  $('graphNote').textContent = (m ? num(p - 1) + m.san : 'Start') + (s ? ', ' + scoreText(s) : '') + (S.out && m ? ', ' + LABELS[S.out.moves[p - 1].label].name.toLowerCase() : '');
}
const num = i => { const c = S.g.moves[i].color, base = S.g.startFen ? +S.g.startFen.split(' ')[5] || 1 : 1, off = S.g.startFen && S.g.moves[0].color === 'b' ? 1 : 0; return base + Math.floor((i + off) / 2) + (c === 'w' ? '.\u00a0' : '…\u00a0'); };
const plyAt = e => { const r = $('graph').getBoundingClientRect(); return Math.max(0, Math.min(S.g.moves.length, Math.round((e.clientX - r.left) / r.width * S.g.moves.length))); };
$('graph').addEventListener('pointermove', e => e.buttons ? go(plyAt(e)) : e.pointerType === 'mouse' && drawGraph(plyAt(e)));
$('graph').addEventListener('pointerleave', () => S.g && drawGraph());
$('graph').addEventListener('pointerdown', e => go(plyAt(e)));

/* ---------- words beside the board ---------- */
function drawCoach() {
  const box = $('coach'), g = S.g, i = S.ply - 1;
  if (g.blank) { box.innerHTML = '<div class="top">Review your chess.com games</div><p>Type your chess.com username at the top and press Load games. Stockfish then checks every move, right here in your browser.</p><p>You can also paste any game with Add a game.</p>'; return; }
  if (S.retry !== null) {
    box.innerHTML = `<div class="top">${esc(num(S.retry))}What would you play?</div><p>${S.trying ? 'Checking ' + esc(S.trying) + '…' : S.said ? esc(S.said) : 'Tap a piece, then the square it should go to.'}</p><div class="acts"><button data-a="show">Show the answer</button></div>`; return;
  }
  if (!S.out) {
    box.innerHTML = S.busy ? '<div class="top">Reviewing this game</div><p>Stockfish is checking every move. You can step through the game meanwhile.</p>'
      : '<div class="top">Not reviewed yet</div><p>Stockfish will check every move here in your browser.</p><div class="acts"><button class="main" data-a="run">Review this game</button></div>'; return;
  }
  if (i < 0) {
    box.innerHTML = `<div class="top">${esc(headline(g, S.out, mine(g)))}</div><p>${esc([S.out.opening.name && 'Opening: ' + S.out.opening.name, g.how && 'ended by ' + g.how.replace('abandoned', 'a player leaving').replace(/^time$/, 'time running out')].filter(Boolean).join('. ').replace(/\. e/, ', e'))}.</p><div class="acts">${S.out.key.length ? '<button class="main" data-a="key">Go to the first key moment</button>' : ''}</div>`; return;
  }
  const r = S.out.moves[i], mv = g.moves[i], sc = (S.lines[i + 1] || [])[0], canTry = BAD.includes(r.label) && r.best && (!mine(g) || mv.color === mine(g));
  const pv = (title, k, list, act) => list.length > 1 ? `<div class="lineRow"><span>${title}</span>${list.slice(0, 7).map((s, j) => `<button data-a="${act}" data-k="${j}"${S.side && S.side.act === act && S.side.k === j ? ' aria-current="true"' : ''}>${esc(s)}</button>`).join('')}</div>` : '';
  box.innerHTML = `<div class="top">${mark(r.label)}<span>${esc(num(i) + mv.san)}, ${LABELS[r.label].name.toLowerCase()}</span><span class="num">${/#/.test(mv.san) ? '' : scoreText(sc)}</span></div><p>${esc(r.text)}</p>` +
    (r.label !== 'book' && !r.isBest ? pv('Better:', i, r.bestLine, 'best') : '') +
    (BAD.includes(r.label) ? pv('What follows:', i, r.replyLine, 'reply') : '') +
    (canTry ? '<div class="acts"><button data-a="try">Try it yourself</button></div>' : '');
}
$('coach').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, i = S.ply - 1; S.touched = true;
  if (a === 'run') run();
  if (a === 'key') go(S.out.key[0] + 1);
  if (a === 'try') { S.retry = i; S.said = ''; S.side = null; S.ply = i; draw(); }
  if (a === 'show') { const k = S.retry + 1; go(k); }
  if (a === 'best' || a === 'reply') {
    const r = S.out.moves[i], from = a === 'best' ? S.g.fens[i] : S.g.fens[i + 1], src = a === 'best' ? r.best : r.next;
    S.side = { act: a, fen: from, k: +b.dataset.k, line: playLine(from, src.pv, 7), title: a === 'best' ? 'The better line' : 'What follows', win: lineWin(src) }; draw(true);
  }
});
async function attempt(m) {
  const i = S.retry, g = S.g, r = S.out.moves[i], uci = m.from + m.to + (m.promotion || ''), s = m.color === 'w' ? 1 : -1, own = w => s > 0 ? w : 100 - w;
  const good = () => { S.retry = null; S.side = { act: 'best', fen: g.fens[i], k: 0, line: playLine(g.fens[i], [uci], 1), title: 'Yes, ' + m.san + ' is right', win: r.best && lineWin(r.best) }; S.ply = i + 1; draw(); };
  if (r.best.pv[0] === uci) return good();
  if (uci === g.moves[i].uci) { S.said = m.san + ' is what was played. Look for something else.'; return draw(); }
  if (S.busy) { S.said = 'The engine is busy with a review. Try again when it finishes.'; return draw(); }
  S.trying = m.san; draw();
  try {
    const en = await engines(tell, engineNow()); $('prog').hidden = true;
    const c = new Chess(g.fens[i]); c.move(m);
    const w = c.isCheckmate() ? 100 : c.isGameOver() ? 50 : own(lineWin((await en[0].look(c.fen(), 300000))[0]));
    S.trying = null; if (S.g !== g || S.retry !== i) return;
    const loss = r.before - w;
    if (loss <= 5) { r.best.pv[0] === uci || (S.said = ''); S.retry = null; S.side = { act: '', fen: g.fens[i], k: 0, line: playLine(g.fens[i], [uci], 1), title: m.san + ' works too' + (loss > 2 ? ', though ' + r.bestSan + ' is a bit stronger' : ''), win: s > 0 ? w : 100 - w }; S.ply = i + 1; return draw(); }
    S.said = m.san + (r.loss - loss > 5 ? ' is better than what was played, but there’s something stronger.' : ' has the same kind of problem. Try another.'); draw();
  } catch (e) { S.trying = null; $('prog').hidden = true; S.said = e.message; draw(); }
}

function drawReport() {
  const o = S.out, g = S.g, box = $('summary');
  if (g.blank) { box.innerHTML = ''; return; }
  const lv = store.get('nodes', 500000), again = `<div class="run" style="margin-top:16px"><select id="level" aria-label="How hard the engine looks">${Object.entries(LEVELS).map(([v, t]) => `<option value="${v}"${+v === lv ? ' selected' : ''}>${t} check</option>`).join('')}</select><button id="again"${S.busy ? ' disabled' : ''}>${o ? 'Review again' : 'Review this game'}</button>${g.url ? `<a href="${esc(g.url)}" target="_blank" rel="noopener">See it on chess.com</a>` : ''}</div>
    ${o ? `<p class="by">Reviewed with ${ENGINES[S.eng].name}, ${ENGINES[S.eng].kind}.</p>` : ''}
    ${canFull ? `<label class="full"><input type="checkbox" id="full"${engineNow() === FULL_ID ? ' checked' : ''}${loading ? ' disabled' : ''}><span><b>Full strength</b><br>Uses the full Stockfish 19. Better judgement, but slower, and it needs a ${mb(FULL.size)} MB file, once.</span></label>` : ''}`;
  const m = mine(g), order = m === 'b' ? ['b', 'w'] : ['w', 'b'], name = c => c === m ? 'You' : g[c === 'w' ? 'white' : 'black'].name;
  const moves = `<h2 style="margin-top:20px">Moves</h2><div id="moves">${g.moves.map((mv, i) => (mv.color === 'w' || !i ? `<span>${parseInt(num(i))}</span>` + (mv.color === 'b' ? '<span></span>' : '') : '') + `<button data-p="${i + 1}">${o ? mark(o.moves[i].label) : ''}${esc(mv.san)}</button>`).join('')}</div>`;
  if (!o) { box.innerHTML = moves + again; return wire(); }
  box.innerHTML = `<h2>Accuracy</h2><div class="acc">${order.map(c => `<div><span>${esc(name(c))}</span><b>${o.acc[c] === null ? '–' : o.acc[c].toFixed(1)}</b><small>${g.theirs ? 'chess.com gave ' + g.theirs[c].toFixed(1) : c === 'w' ? 'White' : 'Black'}</small></div>`).join('')}</div>` +
    (o.key.length ? `<h2 style="margin-top:20px">Key moments</h2><div class="key">${o.key.map(i => { const r = o.moves[i]; return `<button data-p="${i + 1}">${mark(r.label)}<b>${esc(num(i) + g.moves[i].san)}</b><span class="num">${esc(name(g.moves[i].color))}, ${LABELS[r.label].name.toLowerCase()}</span></button>`; }).join('')}</div>` : '') +
    moves +
    `<h2 style="margin-top:20px">Move labels</h2><table><thead><tr><th></th>${order.map(c => `<th>${esc(name(c))}</th>`).join('')}</tr></thead><tbody>${Object.entries(LABELS).map(([k, l]) => `<tr><td><span class="lb">${mark(k)}${l.name}</span></td>${order.map(c => { const n = o.counts[c][k] || 0; return `<td class="${n ? '' : 'zero'}"><b>${n}</b></td>`; }).join('')}</tr>`).join('')}</tbody></table>` +
    `<table class="ph"><thead><tr><th>Accuracy by stage</th>${order.map(c => `<th>${esc(name(c))}</th>`).join('')}</tr></thead><tbody>${o.phases.filter(p => p.w !== null || p.b !== null).map(p => `<tr><td>${p.name}</td>${order.map(c => `<td>${p[c] === null ? '–' : p[c].toFixed(0)}</td>`).join('')}</tr>`).join('')}</tbody></table>` + again;
  wire();
}
function wire() { $('again').onclick = () => { S.touched = true; run(); }; $('level').onchange = e => store.set('nodes', +e.target.value); if ($('full')) $('full').onchange = e => switchFull(e.target.checked); }
$('summary').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) go(+b.dataset.p); });
function markMove() {
  for (const b of $('summary').querySelectorAll('[data-p]')) b.toggleAttribute('aria-current', false), +b.dataset.p === S.ply && b.closest('#moves') && b.setAttribute('aria-current', 'true');
  const box = $('moves'), b = box && box.querySelector('[aria-current]');
  if (b) { const y = b.offsetTop; if (y < box.scrollTop || y + 40 > box.scrollTop + box.clientHeight) box.scrollTop = y - box.clientHeight / 2; } else if (box) box.scrollTop = 0;
}

function draw(light) { drawBoard(); drawGraph(); drawCoach(); if (!light) drawReport(); markMove(); remember(); }
const hot = window.HOST_STATE; // set only where the page's host can carry its state over an update
function remember() { if (S.g && !S.g.blank) store.set('last', { id: S.g.id, ply: S.ply }); }
hot && hot.snapshot && hot.snapshot(() => ({ id: S.g && S.g.id, ply: S.ply, pgn: $('pgn').value }));

/* ---------- start ---------- */
function start(kept) {
  setBook(DATA.book);
  const asked = /^#([\w-]{3,30})$/.exec(location.hash); // a link like …/#username opens that player's games
  if (LIVE && asked) { S.user = asked[1]; store.set('user', S.user); }
  $('user').value = S.user;
  if (!LIVE) $('userForm').hidden = true;
  if (DATA.user && S.user.toLowerCase() === DATA.user.toLowerCase() || !LIVE) addGames(DATA.games.map(gameFromLine));
  addGames(store.get('added', []));
  const last = kept && kept.id ? kept : null, g = last && S.games.find(g => g.id === last.id);
  if (kept && kept.pgn) $('pgn').value = kept.pgn;
  if (S.games.length) openGame(g || S.games[0], g ? last.ply : 0);
  else { S.g = finishGame({ id: '', blank: true, sans: [], white: { name: 'White' }, black: { name: 'Black' }, result: '*' }); drawGames(); draw(); }
  setTimeout(fillCache, 60);
  const ro = new ResizeObserver(() => S.g && drawGraph()); ro.observe($('graph'));
  if (LIVE && S.user) loadUser(S.user);
  if (window.SITE && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
