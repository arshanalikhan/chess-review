/* Openings: learn a line move by move, then play it from memory. Uses Chess and PIECES from data.js. */
{
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const KEY = 'openings:done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
let done = load();
const key = (l, x) => l.id + '/' + x.name;
const T = { l: null, x: null, mv: [], fens: [], k: 0, mode: 'learn', pick: null, slips: 0, tries: 0, say: '', wait: 0 };
const mineAt = k => (k % 2 === 0) === (T.l.side === 'w');
const numbered = k => (k >> 1) + 1 + (k % 2 ? '… ' : '. ') + T.mv[k].san;

function drawList() {
  const all = LESSONS.flatMap(l => l.lines.map(x => key(l, x))), n = all.filter(k => done[k]).length;
  $('learnBody').innerHTML = `<p>Pick a line, step through it, then practice it from memory. ${n ? `You know <b>${n} of ${all.length}</b> lines.` : 'Start at the top, or open the one you play.'}</p>
    <div class="acts"><button class="main" id="lNext">${n === all.length ? 'Practice a random line' : n ? 'Continue with the next line' : 'Start with the first line'}</button></div>` +
    [['w', 'When you play White'], ['b', 'When you play Black']].map(([s, t]) => `<h3 class="lside">${t}</h3>` + LESSONS.filter(l => l.side === s).map(l =>
      `<details class="lesson"><summary><b>${esc(l.name)}</b><span>${l.lines.filter(x => done[key(l, x)]).length}/${l.lines.length}</span><small>${esc(l.sub)}</small></summary>
        <p>${esc(l.idea)}</p>${l.record ? `<p class="rec">${esc(l.record)}</p>` : ''}<div class="key">${l.lines.map((x, i) => `<button data-l="${l.id}" data-i="${i}">${esc(x.name)}<span class="num">${done[key(l, x)] ? 'Known ✓' : 'Learn'}</span></button>`).join('')}</div></details>`).join('')).join('') +
    `<p class="rec">${LESSONS.some(l => l.record) ? 'Percentages come from your rapid and blitz games over the last 12 months. ' : ''}Every move here was checked with Stockfish.</p>`;
  $('lNext').onclick = nextLine;
}
function nextLine() {
  const all = LESSONS.flatMap(l => l.lines.map(x => [l, x])), left = all.filter(([l, x]) => !done[key(l, x)] && x !== T.x);
  const [l, x] = left[0] || all[Math.floor(Math.random() * all.length)]; open(l, x, left.length ? 'learn' : 'practice');
}
function open(l, x, mode) {
  clearTimeout(T.wait); const c = new Chess(); T.l = l; T.x = x; T.mv = lessonMoves(x); T.fens = [c.fen()];
  for (const m of T.mv) { const r = c.move(m.san); m.from = r.from; m.to = r.to; m.promotion = r.promotion; T.fens.push(c.fen()); }
  begin(mode);
}
function begin(mode) { clearTimeout(T.wait); T.mode = mode; T.k = 0; T.pick = null; T.slips = T.tries = 0; T.say = ''; drawLine(); reply(); }
function reply() { // the other side's move, in practice
  if (T.mode !== 'practice' || T.k >= T.mv.length || mineAt(T.k)) return;
  T.wait = setTimeout(() => { T.k++; drawLine(); }, 550);
}
function drawLine() {
  const flip = T.l.side === 'b', fen = T.fens[T.k], last = T.k ? T.mv[T.k - 1] : null, end = T.k >= T.mv.length, prac = T.mode === 'practice', turn = prac && !end && mineAt(T.k);
  const at = {}; fen.split(' ')[0].split('/').forEach((row, i) => { let f = 0; for (const ch of row) if (ch > '0' && ch < '9') f += +ch; else at['abcdefgh'[f++] + (8 - i)] = (ch < 'a' ? 'w' : 'b') + ch.toLowerCase(); });
  const dots = turn && T.pick ? new Chess(fen).moves({ square: T.pick, verbose: true }).map(m => m.to) : [], hint = turn && T.tries >= 2 ? T.mv[T.k].from : '';
  let sq = ''; const names = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const s = 'abcdefgh'[flip ? 7 - x : x] + (flip ? y + 1 : 8 - y), p = at[s];
    sq += `<button type="button" tabindex="${turn ? 0 : -1}" data-s="${s}" aria-label="${s}${p ? ' ' + (p[0] === 'w' ? 'white ' : 'black ') + names[p[1]] : ''}" class="${(x + y) % 2 ? 'd' : ''}${last && (last.from === s || last.to === s) ? ' last' : ''}${T.pick === s ? ' sel' : ''}${hint === s ? ' hint' : ''}${dots.includes(s) ? ' dot' : ''}">${p ? `<img src="${PIECES[p]}" alt="">` : ''}</button>`; }
  let title, text;
  if (prac && end) { title = T.slips ? 'Finished, with ' + T.slips + (T.slips === 1 ? ' slip' : ' slips') : 'Perfect. You know this line'; text = T.slips ? 'Play it once more without a slip to mark it as known.' : (last.note || ''); }
  else if (turn) { title = 'Your move'; text = T.say || (last ? 'They played ' + numbered(T.k - 1) + (last.note ? '. ' + last.note : '.') : 'Play the first move of the line.'); }
  else if (!T.k) { title = prac ? 'Watch the first move' : esc(T.l.idea); text = prac ? '' : 'Press Next to see the first move.'; }
  else { title = numbered(T.k - 1); text = last.note || (mineAt(T.k - 1) ? 'Your move.' : 'Their reply.'); }
  $('learnBody').innerHTML = `<div class="lgrid"><div class="lboard">${sq}</div><div class="lside2">
    <button class="lback" id="lBack">All openings</button><h3>${esc(T.l.name)}: ${esc(T.x.name)}</h3>
    <div class="lnote" aria-live="polite"><b>${prac || T.k ? esc(title) : title}</b><p>${esc(text)}</p></div>
    <div class="acts">${prac ? (end ? `<button class="main" id="lGo">${T.slips ? 'Try again' : 'Next line'}</button>` : `<button id="lShow">Show the move</button>`) + `<button id="lLearn">Back to learning</button>`
      : `<button id="lPrev" ${T.k ? '' : 'disabled'}>Back</button><button id="lStep" class="${end ? '' : 'main'}" ${end ? 'disabled' : ''}>Next</button><button id="lPrac" class="${end ? 'main' : ''}">Practice this line</button>`}</div>
    <p class="lmoves">${T.mv.slice(0, prac ? T.k : T.mv.length).map((m, i) => (i % 2 ? '' : `<span>${(i >> 1) + 1}.</span> `) + `<b class="${i === T.k - 1 ? 'on' : ''}">${esc(m.san)}</b>`).join(' ')}</p></div></div>`;
  const on = (id, f) => { const e = $(id); if (e) e.onclick = f; };
  on('lBack', () => { clearTimeout(T.wait); T.l = null; drawList(); }); on('lPrev', () => step(-1)); on('lStep', () => step(1)); on('lPrac', () => begin('practice')); on('lLearn', () => begin('learn'));
  on('lGo', () => T.slips ? begin('practice') : nextLine()); on('lShow', () => { if (!mineAt(T.k)) return; T.slips++; played(); });
}
function step(d) { T.k = Math.max(0, Math.min(T.mv.length, T.k + d)); drawLine(); const b = $(d > 0 ? 'lStep' : 'lPrev'); (b && !b.disabled ? b : $('lPrac')).focus(); }
function played() {
  T.k++; T.pick = null; T.tries = 0; T.say = '';
  if (T.k >= T.mv.length && !T.slips) { done[key(T.l, T.x)] = 1; save(done); }
  drawLine(); reply();
}
function tap(s) {
  if (T.mode !== 'practice' || T.k >= T.mv.length || !mineAt(T.k)) return;
  const c = new Chess(T.fens[T.k]), want = T.mv[T.k], p = c.get(s);
  if (p && p.color === T.l.side) { T.pick = T.pick === s ? null : s; return drawLine(); }
  if (!T.pick || !c.moves({ square: T.pick, verbose: true }).some(m => m.to === s)) { T.pick = null; return drawLine(); }
  if (T.pick === want.from && s === want.to) return played();
  T.slips++; T.tries++; T.pick = null;
  T.say = T.tries >= 2 ? 'Not in this line. The piece to move is marked.' : 'That is legal, but not the move in this line. Try again.'; drawLine();
}
$('learnBody').addEventListener('click', e => {
  const b = e.target.closest('[data-l]'), s = e.target.closest('[data-s]');
  if (b) { const l = LESSONS.find(l => l.id === b.dataset.l); open(l, l.lines[+b.dataset.i], 'learn'); } else if (s) tap(s.dataset.s);
});
$('learnDlg').addEventListener('keydown', e => { if (!T.l || T.mode !== 'learn') return; if (e.key === 'ArrowRight' && T.k < T.mv.length) { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft' && T.k) { e.preventDefault(); step(-1); } e.stopPropagation(); });
$('openLearn').onclick = () => { if (!T.l) drawList(); $('learnDlg').showModal(); };
$('closeLearn').onclick = () => $('learnDlg').close(); $('learnDlg').addEventListener('close', () => { clearTimeout(T.wait); if (T.l) begin(T.mode === 'practice' ? 'learn' : T.mode); });
}
