/* Review logic: reading games, running the engine, judging moves, explaining them.
   Needs the global Chess (chess.js) and, for names and theory, setBook(). */
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const LABELS = {
  brilliant: { name: 'Brilliant', mark: '!!' }, great: { name: 'Great', mark: '!' },
  best: { name: 'Best', mark: '★' }, excellent: { name: 'Excellent', mark: '✓' },
  good: { name: 'Good', mark: '·' }, book: { name: 'Book', mark: '≡' },
  inaccuracy: { name: 'Inaccuracy', mark: '?!' }, mistake: { name: 'Mistake', mark: '?' },
  miss: { name: 'Miss', mark: '×' }, blunder: { name: 'Blunder', mark: '??' }
};
// Engines the page knows. Files are in engines/ID.js and engines/ID.wasm; reviews remember which one made them.
// curve: how fast winning chances grow with the score. The light engine uses the curve lichess publishes. The full engine
// gives bigger scores for the same slip, and a gentler curve brought both its labels and its accuracy closer to chess.com's.
// scale: see accuracy().
const LIGHT = '19-lite';
const ENGINES = {
  '19-lite': { name: 'Stockfish 19', kind: 'light', curve: 0.00368208, scale: 2.2 },
  '19-full': { name: 'Stockfish 19', kind: 'full strength', curve: 0.0027, scale: 2.14 }
};
const BAD = ['inaccuracy', 'mistake', 'miss', 'blunder'];

/* ---------- reading games ---------- */

const TCN = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?{~}(^)[_]@#$,./&-*++=';
const sqName = i => 'abcdefgh'[i & 7] + ((i >> 3) + 1);

// chess.com's compact move text: two characters a move
function movesFromTcn(t) {
  const c = new Chess(), out = [];
  for (let i = 0; i < t.length; i += 2) {
    const a = TCN.indexOf(t[i]);
    let b = TCN.indexOf(t[i + 1]), promotion;
    if (b > 63) { promotion = 'qnrbkp'[Math.floor((b - 64) / 3)]; b = a + (a < 16 ? -8 : 8) + ((b - 1) % 3) - 1; }
    out.push(c.move({ from: sqName(a), to: sqName(b), promotion }).san);
  }
  return out;
}

function finishGame(g) {
  // positions, from the moves; fens[i] is the position before move i
  const c = new Chess(g.startFen || START);
  g.fens = [c.fen()]; g.moves = [];
  for (const san of g.sans) {
    const m = c.move(san);
    g.moves.push({ san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to, color: m.color, piece: m.piece, captured: m.captured, promotion: m.promotion });
    g.fens.push(c.fen());
  }
  g.over = c.isCheckmate() ? 'checkmate' : c.isGameOver() ? 'draw' : '';
  return g;
}

function gameFromLine(line) {
  const p = line.split('|'), acc = p[10] && p[10].split(',').map(Number);
  return {
    id: p[0], url: 'https://www.chess.com/game/live/' + p[0],
    white: { name: p[1], rating: +p[2] }, black: { name: p[3], rating: +p[4] },
    result: p[5], end: +p[6], tc: p[7], cls: p[8], how: p[9],
    theirs: acc ? { w: acc[0], b: acc[1] } : null, sans: movesFromTcn(p[11])
  };
}

const HOW = { checkmated: 'checkmate', resigned: 'resignation', timeout: 'time', abandoned: 'abandoned', stalemate: 'stalemate', repetition: 'repetition', agreed: 'agreement', insufficient: 'insufficient material', '50move': 'the 50-move rule', timevsinsufficient: 'time, not enough material' };

function gameFromApi(a) {
  if (a.rules && a.rules !== 'chess') return null;
  const g = gameFromPgn(a.pgn || ''); if (!g) return null;
  const end = a.white.result === 'win' ? a.black.result : a.white.result;
  return Object.assign(g, {
    id: String(a.url || '').split('/').pop() || g.id, url: a.url,
    white: { name: a.white.username, rating: a.white.rating }, black: { name: a.black.username, rating: a.black.rating },
    end: a.end_time, tc: a.time_control, cls: a.time_class, how: HOW[end] || end,
    theirs: a.accuracies ? { w: a.accuracies.white, b: a.accuracies.black } : null
  });
}

function hashText(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }

function gameFromPgn(pgn) {
  const c = new Chess();
  c.loadPgn(pgn.trim());
  const h = c.getHeaders(), sans = c.history(); if (!sans.length) return null;
  const clk = [];
  const texts = [...pgn.matchAll(/\[%clk (\d+):(\d+):([\d.]+)\]/g)];
  if (texts.length === sans.length) texts.forEach(m => clk.push(+m[1] * 3600 + +m[2] * 60 + +m[3]));
  const known = v => v && v !== '?' ? v : '';
  const date = /^(\d{4})\.(\d\d)\.(\d\d)$/.exec(h.UTCDate || h.Date || ''), time = /^(\d\d):(\d\d)/.exec(h.EndTime || h.UTCTime || '');
  const link = /^https:\/\/www\.chess\.com\/[\w/-]+$/.test(h.Link || '') ? h.Link : '';
  return {
    id: /\/(\d+)$/.test(link) ? link.split('/').pop() : 'p' + hashText(sans.join(' ') + (h.White || '') + (h.Black || '')), url: link,
    white: { name: known(h.White) || 'White', rating: +h.WhiteElo || 0 }, black: { name: known(h.Black) || 'Black', rating: +h.BlackElo || 0 },
    result: ['1-0', '0-1', '1/2-1/2'].includes(h.Result) ? h.Result : '*', end: date ? Date.UTC(+date[1], date[2] - 1, +date[3], time ? +time[1] : 12, time ? +time[2] : 0) / 1000 : 0,
    tc: known(h.TimeControl), cls: '', how: '', theirs: null, sans, clk,
    startFen: h.FEN || undefined
  };
}

// Pasted text: one PGN, several PGNs, or the text of a chess.com monthly games page
function gamesFromText(text) {
  text = text.trim(); const games = [], errors = [];
  if (text[0] === '{') {
    const j = JSON.parse(text);
    for (const a of j.games || (j.pgn ? [j] : [])) try { const g = gameFromApi(a); if (g) games.push(g); } catch (e) { errors.push(e.message); }
  } else {
    const parts = text.replace(/\r/g, '').split(/\n(?=\[Event )/);
    for (const p of parts) if (p.trim()) try { const g = gameFromPgn(p); if (g) games.push(g); } catch (e) { errors.push(e.message); }
  }
  return { games, errors };
}

/* ---------- opening theory ---------- */

let BOOK = new Map(), BOOK_NAMES = [];
const posKey = fen => { // 52-bit hash of board, side and castling rights
  const s = fen.split(' ').slice(0, 3).join(' '); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); a = Math.imul(a ^ ch, 2654435761); b = Math.imul(b ^ ch, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (2097151 & b).toString(36) + (a >>> 0).toString(36).padStart(7, '0');
};
function setBook(b) {
  BOOK_NAMES = b.names; BOOK = new Map();
  for (const e of b.keys.split(' ')) { const [k, n] = e.split(':'); BOOK.set(k, n ? parseInt(n, 36) : -1); }
}
function openingOf(g) {
  let name = '', eco = '', bookPlies = 0, leaving = false;
  for (let i = 1; i < g.fens.length && i < 40; i++) {
    const n = BOOK.get(posKey(g.fens[i]));
    if (n === undefined) { leaving = true; continue; }
    if (!leaving || i - bookPlies <= 3) { bookPlies = i; leaving = false; } // a different move order can step out of the table and back in
    if (n >= 0) [eco, name] = BOOK_NAMES[n].split('\t');
  }
  if (g.startFen) bookPlies = 0;
  return { name, eco, bookPlies };
}

/* ---------- engine ---------- */

// One Stockfish worker. src: engine script text, module: its wasm, already compiled, so several workers can share it
class Engine {
  constructor(src, module) {
    // The engine fetches and compiles its own wasm file; hand it the compiled one instead.
    const shim = 'let give;const got=new Promise(r=>give=r);self.addEventListener("message",e=>{if(e.data&&e.data.module){e.stopImmediatePropagation();give(e.data.module)}});' +
      'self.fetch=async()=>new Response(new Uint8Array(8),{headers:{"Content-Type":"application/wasm"}});' +
      'WebAssembly.instantiateStreaming=async(r,imports)=>{const module=await got;return{module,instance:await WebAssembly.instantiate(module,imports)}};\n';
    this.url = URL.createObjectURL(new Blob([shim, src], { type: 'text/javascript' }));
    this.w = new Worker(this.url + '#engine.wasm');
    this.w.onmessage = e => this.on && this.on(String(e.data));
    this.failed = new Promise((_, no) => this.w.onerror = e => no(new Error('The engine could not start' + (e.message ? ': ' + e.message : ''))));
    this.failed.catch(() => {});
    this.w.postMessage({ module });
  }
  wait(cmd, until, each) {
    return Promise.race([this.failed, new Promise(ok => {
      this.on = l => { if (each) each(l); if (l.startsWith(until)) { this.on = null; ok(l); } };
      this.w.postMessage(cmd);
    })]);
  }
  async start() {
    await this.wait('uci', 'uciok');
    this.w.postMessage('setoption name Hash value 32');
    this.w.postMessage('setoption name MultiPV value 2');
    await this.wait('isready', 'readyok');
    return this;
  }
  // Best two lines, scores seen from White's side
  async look(fen, nodes) {
    const lines = [], side = fen.split(' ')[1] === 'w' ? 1 : -1;
    this.w.postMessage('ucinewgame'); // forget the last position, so the same game always gets the same review
    await this.wait('isready', 'readyok');
    this.w.postMessage('position fen ' + fen);
    await this.wait('go nodes ' + nodes, 'bestmove', l => {
      const m = /^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+)(?! \w*bound).* pv (.+)$/.exec(l);
      if (!m || / (upper|lower)bound /.test(l)) return;
      lines[m[2] - 1] = { d: +m[1], [m[3]]: +m[4] * side, pv: m[5].split(' ').slice(0, 10) };
    });
    return lines.filter(Boolean);
  }
  quit() { this.w.terminate(); URL.revokeObjectURL(this.url); }
}

// Look at every position with a few engines side by side. Returns lines per position.
async function analyseGame(g, engines, nodes, tick, cancelled) {
  const out = new Array(g.fens.length); let next = 0, done = 0;
  await Promise.all(engines.map(async en => {
    while (next < g.fens.length && !cancelled()) {
      const i = next++, c = new Chess(g.fens[i]);
      out[i] = c.isGameOver() && !c.isThreefoldRepetition() ? [] : await en.look(g.fens[i], nodes);
      tick(++done, g.fens.length, i, out);
    }
  }));
  return cancelled() ? null : out;
}

/* ---------- judging ---------- */

// Chance to win, 0 to 100, for White
// Labels use a flatter curve and their own cut-offs, fitted to 49 labels read from chess.com's review of two real games
// between players rated about 750 to 800, so they fit that level best. Accuracy and the graph keep each engine's own curve.
const LABEL_CURVE = 0.002, CUT = { excellent: 1.4, good: 3.3, inaccuracy: 5, mistake: 28 }, GREAT_GAP = 4.5;
const lineCp = l => l.mate !== undefined ? (l.mate > 0 ? 1500 : -1500) : Math.max(-1500, Math.min(1500, l.cp));
const labelWin = cp => 100 / (1 + Math.exp(-LABEL_CURVE * cp));
const winPct = (cp, engine = LIGHT) => 50 + 50 * (2 / (1 + Math.exp(-ENGINES[engine].curve * Math.max(-1500, Math.min(1500, cp)))) - 1);
const lineWin = (l, engine) => l.mate !== undefined ? (l.mate > 0 ? 100 : 0) : winPct(l.cp, engine);
function posWin(g, i, lines, engine) {
  if (lines[i] && lines[i].length) return lineWin(lines[i][0], engine);
  const c = new Chess(g.fens[i]);
  return c.isCheckmate() ? (c.turn() === 'w' ? 0 : 100) : 50;
}
const scoreText = l => {
  if (!l) return '';
  if (l.mate !== undefined) return (l.mate < 0 ? '-' : '') + 'M' + Math.abs(l.mate);
  const v = l.cp / 100; return (v > 0 ? '+' : '') + v.toFixed(1);
};

const balance = fen => { // material, White minus Black
  let s = 0; for (const ch of fen.split(' ')[0]) { const v = VAL[ch.toLowerCase()]; if (v) s += ch < 'a' ? v : -v; } return s;
};

// What the side to move wins by capturing on sq, both sides capturing with their cheapest piece
function exchange(c, sq) {
  const takes = c.moves({ verbose: true }).filter(m => m.to === sq && m.captured);
  if (!takes.length) return 0;
  takes.sort((a, b) => VAL[a.piece] + (a.piece === 'k' ? 99 : 0) - VAL[b.piece] - (b.piece === 'k' ? 99 : 0));
  const m = takes[0], gain = VAL[m.captured] + (m.promotion ? VAL[m.promotion] - 1 : 0);
  c.move(m); const back = exchange(c, sq); c.undo();
  return Math.max(0, gain - back);
}
// Best single capture for the side to move: {gain, move}
function bestCapture(fen) {
  const c = new Chess(fen); let best = { gain: 0 };
  const seen = new Set();
  for (const m of c.moves({ verbose: true })) if (m.captured && !seen.has(m.to)) {
    seen.add(m.to); const gain = exchange(c, m.to);
    if (gain > best.gain) best = { gain, sq: m.to, piece: m.captured };
  }
  return best;
}

// Did this move really give up a piece? (the reply can win material, and it can't simply be won back)
function isSacrifice(before, mv, after) {
  const c = new Chess(after); if (c.isGameOver()) return null;
  const got = mv.captured ? VAL[mv.captured] : 0, seen = new Set(); let worst = null;
  for (const m of c.moves({ verbose: true })) if (m.captured && m.captured !== 'p' && !seen.has(m.to)) {
    seen.add(m.to); const lose = exchange(c, m.to) - got;
    if (lose >= 2 && (!worst || lose > worst.lose)) worst = { lose, sq: m.to, piece: m.captured, take: m };
  }
  if (!worst) return null;
  c.move(worst.take); // if the piece comes straight back by another capture, it was a trade
  if (!c.isGameOver() && bestCapture(c.fen()).gain >= worst.lose) return null;
  return worst;
}

function playLine(fen, pv, max) {
  const c = new Chess(fen), out = [];
  for (const u of pv.slice(0, max)) {
    try { const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); out.push({ san: m.san, m, fen: c.fen() }); } catch { break; }
  }
  return out;
}
// Material the side `color` is up after the line settles, compared with its start
function lineGain(fen, line, color) {
  const s = color === 'w' ? 1 : -1, b0 = balance(fen);
  for (let k = 0; k < line.length; k++) {
    const quiet = !(line[k + 1] && line[k + 1].m.captured) && !(line[k + 2] && line[k + 2].m.captured);
    if (quiet && k >= 1 || k === line.length - 1) return { gain: s * (balance(line[k].fen) - b0), ply: k };
  }
  return { gain: 0, ply: 0 };
}

const worth = n => n >= 9 ? 'a queen' : n >= 8 ? 'a queen for a pawn' : n >= 5 ? 'a rook' : n >= 3 ? 'a piece' : n === 2 ? 'two points of material' : 'a pawn';
const other = c => c === 'w' ? 'b' : 'w';

function forkTargets(fen, sq, by) { // pieces attacked from sq that are worth hitting
  const c = new Chess(fen), hit = [], me = c.get(sq); if (!me) return hit;
  for (const row of c.board()) for (const p of row) if (p && p.color !== by && p.type !== 'p') {
    if (c.attackers(p.square, by).includes(sq) && (p.type === 'k' || VAL[p.type] > VAL[me.type] || !c.attackers(p.square, p.color).length)) hit.push(p.type);
  }
  return hit;
}

// What a move does, in a few words, for the side that plays it. '' when nothing plain stands out
function pointOf(fen, x) {
  const m = x.m, by = m.color, c = new Chess(fen), d = new Chess(x.fen);
  if (/#$/.test(x.san)) return 'with checkmate';
  if (/^O-O/.test(x.san)) return 'getting the king safe';
  if (m.promotion) return 'making a new ' + NAME[m.promotion];
  if (m.captured && m.captured !== 'p') return 'taking the ' + NAME[m.captured];
  const hits = forkTargets(x.fen, m.to, by).filter(t => t !== 'k');
  if (hits.length > 1) return (/\+$/.test(x.san) ? 'with check, and ' : '') + 'attacking the ' + NAME[hits[0]] + ' and the ' + NAME[hits[1]];
  if (hits.length) return (/\+$/.test(x.san) ? 'with check, and ' : '') + 'attacking the ' + NAME[hits[0]];
  if (m.piece !== 'k' && m.piece !== 'p' && !m.captured) {
    const at = c.attackers(m.from, other(by)).map(q => c.get(q).type);
    if (at.length && (!c.attackers(m.from, by).length || at.some(t => VAL[t] < VAL[m.piece] && t !== 'k')) && !d.attackers(m.to, other(by)).length) return 'moving the ' + NAME[m.piece] + ' out of danger';
  }
  if (/\+$/.test(x.san)) return 'with check';
  if (m.captured) return 'taking a pawn';
  for (const row of c.board()) for (const p of row) if (p && p.color === by && p.type !== 'k' && p.type !== 'p' && p.square !== m.from) {
    if (c.attackers(p.square, other(by)).length && !c.attackers(p.square, by).length && d.attackers(p.square, by).length) return 'protecting the ' + NAME[p.type] + ' on ' + p.square;
  }
  if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === (by === 'w' ? '1' : '8')) return 'bringing a new piece into play';
  if (m.piece === 'p' && 'cdef'.includes(m.to[0]) && '45'.includes(m.to[1])) return 'taking space in the center';
  return '';
}

// lines: engine lines per position. me: 'w' | 'b' | '' (whose review this is). engine: who made the lines
function judge(g, lines, me, engine = LIGHT) {
  const { scale } = ENGINES[engine];
  const op = openingOf(g), res = [], win = g.fens.map((_, i) => posWin(g, i, lines, engine));
  for (let i = 0; i < g.moves.length; i++) {
    const mv = g.moves[i], s = mv.color === 'w' ? 1 : -1, L = lines[i] || [], best = L[0], second = L[1];
    const own = w => s > 0 ? w : 100 - w;
    const before = own(win[i]), after = own(win[i + 1]);
    const isBest = !best || best.pv[0] === mv.uci || (second && second.pv[0] === mv.uci && second.cp !== undefined && second.cp === best.cp);
    const loss = isBest ? 0 : Math.max(0, before - after);
    const nextLine = (lines[i + 1] || [])[0], labelBefore = best ? labelWin(s * lineCp(best)) : before, labelAfter = nextLine ? labelWin(s * lineCp(nextLine)) : after;
    const slip = isBest ? 0 : Math.max(0, labelBefore - labelAfter);
    const prev = res[i - 1], prevMv = g.moves[i - 1];
    const c = new Chess(g.fens[i]), legal = c.moves().length;
    const r = { i, loss, before, after, isBest, best, second, next: (lines[i + 1] || [])[0], tag: '' };
    const ownMate = l => l && l.mate !== undefined && l.mate * s > 0 ? Math.abs(l.mate) : 0;
    r.hadMate = ownMate(best); r.keepsMate = ownMate(r.next) || /#$/.test(mv.san) ? 1 : 0;

    if (i < op.bookPlies) r.label = 'book';
    else if (isBest) r.label = 'best';
    else if (slip <= CUT.excellent) r.label = 'excellent';
    else if (slip <= CUT.good) r.label = 'good';
    else if (slip <= CUT.inaccuracy) r.label = 'inaccuracy';
    else if (slip <= CUT.mistake) r.label = 'mistake';
    else r.label = 'blunder';
    // still completely winning: giving a little back is not marked as an error
    if (['inaccuracy', 'mistake'].includes(r.label) && slip <= 2 * CUT.inaccuracy && labelAfter >= 75) r.label = 'good';

    // a chance the opponent just handed over, not taken, without the game being thrown away
    if (['mistake', 'blunder'].includes(r.label) && prev && prev.loss >= 10 && after >= 40) r.label = 'miss';
    if (r.hadMate && r.hadMate <= 3 && !r.keepsMate && ['good', 'excellent', 'inaccuracy'].includes(r.label)) r.label = 'miss';

    if (r.label === 'best' || r.label === 'excellent') {
      const mateNow = /#$/.test(mv.san), recapture = prevMv && prevMv.captured && prevMv.to === mv.to;
      const alt = second ? own(lineWin(second, engine)) : 100;
      if (legal > 1 && !mateNow && after >= 50 && alt < 97) {
        const sac = isSacrifice(g.fens[i], mv, g.fens[i + 1]);
        if (sac) { r.label = 'brilliant'; r.sac = sac; }
      }
      // the one good move: clearly ahead of the second choice, and not just taking back
      if (r.label === 'best' && legal > 1 && !mateNow && !recapture && second && labelBefore >= 35 && labelBefore - labelWin(s * lineCp(second)) >= GREAT_GAP) r.label = 'great';
    }
    // accuracy of one move, from how much winning chance it gave away (lichess's published formula)
    r.acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
    res.push(r);
  }
  const out = { moves: res, win, opening: op, acc: { w: accuracy(res, g, scale, 'w'), b: accuracy(res, g, scale, 'b') }, counts: { w: {}, b: {} } };
  res.forEach((r, i) => { const k = out.counts[g.moves[i].color]; k[r.label] = (k[r.label] || 0) + 1; });
  res.forEach((r, i) => { r.text = explain(g, out, i, me); });
  out.phases = phases(g, res, scale);
  out.key = keyMoments(g, res);
  return out;
}

// Whole-game accuracy. The average move accuracy, stretched onto chess.com's scale. Each engine's `scale`
// was fitted to 16 accuracies chess.com itself published for 8 real games, with a perfect game at 100.
function accuracy(res, g, scale, color, from = 0, to = 1e9) {
  const x = res.filter((r, i) => i >= from && i < to && g.moves[i].color === color);
  return x.length ? Math.max(5, 100 - scale * (100 - x.reduce((s, r) => s + r.acc, 0) / x.length)) : null;
}

function phases(g, res, scale) {
  // opening until most minor pieces have moved or move 12; endgame once few pieces are left
  let mid = g.moves.length, end = g.moves.length;
  for (let i = 0; i < g.fens.length; i++) {
    const b = g.fens[i].split(' ')[0], heavy = (b.match(/[nbrqNBRQ]/g) || []).length;
    const home = (b.split('/')[7].match(/[NB]/g) || []).length + (b.split('/')[0].match(/[nb]/g) || []).length;
    if (mid === g.moves.length && (i >= 24 || home <= 2 && i >= 12 || heavy <= 10)) mid = i;
    if (heavy <= 6) { end = i; break; }
  }
  if (mid > end) mid = end;
  return [['Opening', 0, mid], ['Middlegame', mid, end], ['Endgame', end, g.moves.length]].map(([name, a, b]) => ({ name, w: accuracy(res, g, scale, 'w', a, b), b: accuracy(res, g, scale, 'b', a, b) }));
}

function keyMoments(g, res) {
  const score = r => r.label === 'brilliant' ? 60 : r.label === 'great' ? 18 : ['mistake', 'blunder', 'miss'].includes(r.label) ? 12 + r.loss : 0;
  return res.filter(r => score(r) > 0).sort((a, b) => score(b) - score(a)).slice(0, 7).map(r => r.i).sort((a, b) => a - b);
}

/* ---------- plain words ---------- */

function explain(g, out, i, me) {
  const r = out.moves[i], mv = g.moves[i], mine = mv.color === me, side = mv.color === 'w' ? 'White' : 'Black', opp = mv.color === 'w' ? 'Black' : 'White';
  const I = me ? (mine ? 'you' : 'your opponent') : side, my = me ? (mine ? 'your' : 'their') : side + '\u2019s', they = me ? (mine ? 'your opponent' : 'you') : opp, their = me ? (mine ? 'their' : 'your') : opp + '\u2019s';
  const S = I === 'you' ? '' : 's', T = they === 'you' ? '' : 's';
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const mateIn = n => n === 1 ? 'checkmate next move' : 'checkmate in ' + n;
  const bestLine = r.best ? playLine(g.fens[i], r.best.pv, 9) : [], bestSan = bestLine[0] && bestLine[0].san;
  const reply = r.next ? playLine(g.fens[i + 1], r.next.pv, 8) : [];
  const s = mv.color === 'w' ? 1 : -1;
  r.bestSan = bestSan; r.bestLine = bestLine.map(x => x.san); r.replyLine = reply.map(x => x.san);

  if (/#$/.test(mv.san)) return 'Checkmate. The game ends here.';
  if (r.label === 'book') return out.opening.name && i === out.opening.bookPlies - 1 ? 'Still a known opening: ' + out.opening.name + '.' : 'A known opening move.';

  if (BAD.includes(r.label)) {
    const say = [];
    const oppMate = r.next && r.next.mate !== undefined && r.next.mate * s < 0 ? Math.abs(r.next.mate) : 0;
    const wasMated = r.best && r.best.mate !== undefined && r.best.mate * s < 0;
    const lostAll = lineGain(g.fens[i + 1], reply, other(mv.color)), gain = bestLine.length ? lineGain(g.fens[i], bestLine, mv.color) : { gain: 0 };
    const first = reply[0], given = mv.captured ? VAL[mv.captured] : 0;
    const drop = lostAll.gain - given, worse = drop + gain.gain; // points down from here, and against the best line
    if (r.hadMate && !r.keepsMate) {
      say.push(cap(I) + ' had ' + mateIn(r.hadMate) + ', starting with ' + bestSan + '.'); r.tag = 'mate missed';
      if (r.after > 90) say.push('This still wins, just more slowly.');
    } else if (oppMate && !wasMated) {
      say.push(oppMate === 1 && first ? 'This lets ' + they + ' checkmate with ' + first.san + '.' : 'This lets ' + they + ' force ' + mateIn(oppMate) + (first ? ', starting with ' + first.san : '') + '.'); r.tag = 'mate allowed';
    } else if (first && first.m.captured && first.m.captured !== 'p' && drop >= 2 && worse >= 2) {
      const same = first.m.to === mv.to;
      say.push(first.san + ' now wins ' + (same ? 'the ' + NAME[first.m.captured] + ' ' + I + ' just moved' : my + ' ' + NAME[first.m.captured] + ' on ' + first.m.to) + '.'); r.tag = 'piece lost';
    } else if (first && drop >= 2 && worse >= 2) {
      const f = forkTargets(first.fen, first.m.to, other(mv.color));
      say.push(f.length >= 2 ? first.san + ' attacks ' + my + ' ' + NAME[f[0]] + ' and ' + NAME[f[1]] + ' at the same time, and one of them falls.' : 'After ' + first.san + ' ' + I + ' end' + S + ' up losing about ' + worth(drop) + '.');
      r.tag = 'tactic';
    } else if (gain.gain >= 2 && bestSan) {
      const b = bestLine[0].m;
      say.push(b.captured && b.captured !== 'p' ? cap(I) + ' could take the ' + NAME[b.captured] + ' on ' + b.to + ' with ' + bestSan + '.' : bestSan + ' would have won about ' + worth(gain.gain) + '.'); r.tag = 'win missed';
    } else if (first && first.m.captured === 'p' && drop >= 1 && worse >= 1) {
      say.push(first.san + ' wins a pawn.'); r.tag = 'pawn lost';
    } else {
      const point = first && pointOf(g.fens[i + 1], first), swing = r.before >= 45 && r.after < 45;
      const cost = r.before >= 70 && r.after < 70 ? 'most of ' + my + ' advantage goes' : swing ? they + ' take' + T + ' over' : r.before < 30 ? my + ' position gets harder still' : my + ' position gets worse';
      say.push(first ? (point ? first.san + ' follows, ' + point + ', and ' + cost + '.' : 'After ' + first.san + ', ' + cost + '.') : cap(cost) + '.'); r.tag = 'position';
    }

    if (bestSan && !say[0].includes(bestSan)) {
      const p = pointOf(g.fens[i], bestLine[0]), why = p ? ', ' + p : gain.gain >= 2 ? ', which wins about ' + worth(gain.gain) : '';
      say.push('Better was ' + bestSan + why + '.');
    }
    if (r.label === 'miss' && !r.hadMate) say.push(cap(they) + ' had just slipped, and the chance went by.');
    return say.join(' ');
  }
  if (r.label === 'brilliant') return 'This gives up the ' + NAME[r.sac.piece] + ' on ' + r.sac.sq + ', and it works. Taking it doesn\u2019t help ' + they + '.';
  if (r.label === 'great') {
    const alt = r.second && playLine(g.fens[i], r.second.pv, 1)[0];
    return 'The one move that ' + (r.after >= 70 ? 'keeps ' + (me ? my : 'the') + ' winning position' : r.after >= 55 ? 'keeps ' + (me ? my : 'the') + ' edge' : 'holds the game') + '.' + (alt ? ' The next best, ' + alt.san + ', is clearly worse.' : '');
  }
  if (r.label === 'best') {
    if (r.keepsMate && r.next && r.next.mate) return 'The strongest move, with ' + mateIn(Math.abs(r.next.mate)) + ' to come.';
    const p = pointOf(g.fens[i], { san: mv.san, m: mv, fen: g.fens[i + 1] });
    return 'The strongest move' + (p ? ', ' + p : '') + '.';
  }
  const tail = bestSan ? ' ' + bestSan + ' was a little stronger.' : '';
  return (r.label === 'excellent' ? 'Almost as good as the best move.' : 'A fair move.') + tail;
}

// One or two sentences on the whole game
function headline(g, out, me) {
  const col = me || 'w', won = g.result === (col === 'w' ? '1-0' : '0-1'), draw = g.result === '1/2-1/2';
  const mine = out.moves.filter(r => g.moves[r.i].color === col), own = w => col === 'w' ? w : 100 - w;
  const who = me ? 'You' : 'White', my = me ? 'your' : 'White\u2019s';
  const num = r => Math.floor(r.i / 2) + 1 + (g.moves[r.i].color === 'w' ? '.\u00a0' : '\u2026\u00a0') + g.moves[r.i].san;
  const peak = Math.max(...out.win.map(own)), low = Math.min(...out.win.map(own));
  const worst = mine.filter(r => BAD.includes(r.label)).sort((a, b) => b.loss - a.loss)[0];
  const theirWorst = out.moves.filter(r => g.moves[r.i].color !== col && BAD.includes(r.label)).sort((a, b) => b.loss - a.loss)[0];
  if (g.result === '*') return worst ? 'The biggest slip was ' + num(worst) + '.' : 'A clean game so far.';
  if (won) {
    if (low < 20) return who + ' won from a losing position.' + (theirWorst ? ' The game turned on ' + num(theirWorst) + '.' : '');
    return who + ' won.' + (worst && worst.loss >= 10 ? ' The one to look at is ' + num(worst) + '.' : ' No serious mistakes along the way.');
  }
  if (draw) return peak > 85 && worst ? who + ' had a winning position and it ended in a draw. ' + num(worst) + ' cost the most.' : 'A draw.' + (worst && worst.loss >= 10 ? ' The biggest slip was ' + num(worst) + '.' : '');
  if (peak > 85 && worst) return who + ' lost from a winning position. ' + num(worst) + ' cost the most.';
  return who + ' lost' + (g.how === 'time' ? ' on time' : '') + '.' + (worst && worst.loss >= 10 ? ' The biggest slip was ' + num(worst) + '.' : '');
}
