/* Opening lessons. Each line is plain moves with {notes}. Every move was checked with Stockfish. */
const LESSONS = [
{ id: 'scotch', side: 'w', name: 'Scotch Game', sub: '1. e4 e5 2. Nf3 Nc6 3. d4',
  idea: 'Open the center at once, get your pieces out quickly and castle.', lines: [
  { name: 'Black trades knights', text: 'e4 {Takes the center and opens the queen and bishop.} e5 Nf3 {Attacks e5.} Nc6 d4 {The Scotch: open the center straight away.} exd4 Nxd4 {Your knight stands well in the center.} Nxd4 {Common at your level, but it helps you.} Qxd4 {Your queen is strong here, and no knight is left on c6 to chase it.} d6 Nc3 {Develop. The knight also eyes d5.} Nf6 Bg5 {Pins the knight to the queen.} Be7 O-O-O {King safe, and the rook lands on the open d-file.}' },
  { name: 'Black attacks with 4… Bc5', text: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 {A second piece attacks your knight.} Be3 {Protects the knight and lines up against the bishop.} Qf6 {Adds a third attacker.} c3 {Now the knight is solid.} Nge7 Bc4 {Develop and get ready to castle.} O-O O-O' },
  { name: 'Black plays 4… Nf6', text: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 {Attacks e4.} Nxc6 {Trade first, so the e-pawn can advance.} bxc6 e5 {Kicks the knight.} Qe7 {Pins your pawn.} Qe2 {Protects e5 and breaks the pin idea.} Nd5 c4 {Chases the knight again and gains space.}' },
  { name: 'Early queen: 4… Qh4', text: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 {Hits e4, but the queen is out early.} Nc3 {Protects e4 and develops.} Bb4 Be2 {Give up the pawn for fast development.} Qxe4 Nb5 {Threatens the fork on c7.}' },
  { name: 'Punish 3… d6', text: 'e4 e5 Nf3 Nc6 d4 d6 {Common, but it gives you a pawn.} dxe5 dxe5 {It looks normal, but it drops something.} Qxd8+ {Trade queens. The knight must stop guarding e5, or the king loses castling.} Nxd8 Nxe5 {A free pawn: nothing defends e5 any more.}' },
  { name: 'Punish 3… f6', text: 'e4 e5 Nf3 Nc6 d4 f6 {Weakens the king and takes the f6 square from the knight.} Bc4 {Aim straight at f7 and stop Black from castling.} exd4 O-O {King safe first. The d-pawn can wait.} Bc5 c3 {Open more lines while Black’s king is stuck.}' } ] },
{ id: 'e5traps', side: 'w', name: 'Punish odd second moves', sub: '1. e4 e5 2. Nf3, and Black avoids 2… Nc6',
  idea: 'Black’s second move often leaves e5 or the king weak. Learn the one strong answer to each.', lines: [
  { name: '2… f6 loses by force', text: 'e4 e5 Nf3 f6 {The worst way to protect e5.} Nxe5 {Give the knight. The king is wide open.} fxe5 Qh5+ {The queen and bishop attack does the rest.} Ke7 {If 4… g6, then 5. Qxe5+ wins the rook on h8.} Qxe5+ Kf7 Bc4+ {Bring the next attacker with check.} d5 Bxd5+ Kg6 Qg3+ {Keep checking. You already have three pawns for the knight, and Black’s king is lost in the open.}' },
  { name: '2… f6 when Black says no', text: 'e4 e5 Nf3 f6 Nxe5 Qe7 {The best try: attack the knight instead of taking it.} Nf3 {Step back. You keep the better position.} Qxe4+ Be2 {Block, and get ready to castle.} Nc6 O-O {Next, Nc3 or Re1 hits the queen.}' },
  { name: '2… Qf6: chase the queen', text: 'e4 e5 Nf3 Qf6 {The queen blocks her own knight.} Nc3 {Threatens Nd5, hitting the queen and c7.} Bc5 Nd5 {There it is.} Qd6 d4 {Open the center while the queen is misplaced.} exd4 Bf4 {Hits the queen, with c7 next.}' },
  { name: '2… d6 (Philidor)', text: 'e4 e5 Nf3 d6 d4 {Take space at once.} exd4 Nxd4 Nf6 Nc3 {Protect e4 and develop.} Be7 Bf4 {Simple, active development.} O-O Qd2 {Get ready to castle long.}' },
  { name: '2… d6 with 3… Bg4', text: 'e4 e5 Nf3 d6 d4 Bg4 {A very common slip.} dxe5 {Threatens to win a pawn.} Bxf3 {Forced. If 4… dxe5, then 5. Qxd8+ Kxd8 6. Nxe5 wins a pawn.} Qxf3 dxe5 Bc4 {Threatens checkmate on f7.} Nf6 Qb3 {A double attack on f7 and b7.} Qe7 Nc3 {Keep developing. Black is tied up.}' },
  { name: '2… Nf6 (Petrov)', text: 'e4 e5 Nf3 Nf6 {Black copies you.} Nxe5 {Take the pawn.} d6 Nf3 {Go back. Do not get greedy.} Nxe4 d4 {Take the center.} d5 Bd3 {Challenge the knight and prepare to castle.} Be7 O-O' },
  { name: 'Petrov trap: win the queen', text: 'e4 e5 Nf3 Nf6 Nxe5 Nxe4 {The mistake: Black must play 3… d6 first.} Qe2 {Attacks the knight, and the e-file is dangerous.} Nf6 {It looks natural, and it loses the queen.} Nc6+ {A discovered check from your queen. The knight wins the queen next.}' } ] },
{ id: 'vs-scandi', side: 'w', name: 'Against the Scandinavian', sub: '1. e4 d5',
  idea: 'Take the pawn, then gain time by attacking the queen while you develop.', lines: [
  { name: '3… Qa5, the main line', text: 'e4 d5 exd5 {Always take. It gives the best results.} Qxd5 Nc3 {Develop and hit the queen.} Qa5 d4 {Take the center.} Nf6 Nf3 c6 {An escape square for the queen.} Bc4 Bf5 Bd2 {Now a knight move would uncover an attack on the queen.} e6 Qe2 {Ready to castle long and push d5.}' },
  { name: '3… Qd8', text: 'e4 d5 exd5 Qxd5 Nc3 Qd8 {Safe, but it wasted two moves.} d4 Nf6 Nf3 Bg4 h3 {Ask the bishop to decide.} Bxf3 Qxf3 {You have both bishops and the center.} c6 Be3 {Protects d4 and prepares to castle long.}' },
  { name: '3… Qe5+', text: 'e4 d5 exd5 Qxd5 Nc3 Qe5+ Be2 {Block the check. Nf3 comes next and hits the queen.} c6 Nf3 {Gains time again.} Qc7 d4 {You are far ahead in development.} Nf6 O-O' },
  { name: '3… Qe6+', text: 'e4 d5 exd5 Qxd5 Nc3 Qe6+ {The queen blocks her own e-pawn.} Be2 {Block the check.} Nf6 Nf3 {Develop. Castling and Re1 will bother the queen.} c6 O-O Qd6 d4' } ] },
{ id: 'vs-french', side: 'w', name: 'Against the French', sub: '1. e4 e6',
  idea: 'Push e5, build a pawn wall and attack on the king’s side.', lines: [
  { name: 'Advance: the main plan', text: 'e4 e6 d4 {Take the whole center.} d5 e5 {Gain space and lock in the bishop on c8.} c5 {Black attacks the base of your pawns.} c3 {Protect d4 with a pawn.} Nc6 Nf3 Qb6 {More pressure on d4 and b2.} a3 {Prepares b4 to win space.} c4 Nbd2 {Finish developing.}' },
  { name: 'Trap: win the queen', text: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3 {It looks like it loses the d-pawn.} cxd4 cxd4 Nxd4 {Greedy.} Nxd4 Qxd4 Bb5+ {A discovered attack. The bishop checks and your queen takes on d4.}' },
  { name: 'Black forgets … c5', text: 'e4 e6 d4 d5 e5 Nc6 {It blocks the c-pawn, so Black has no plan.} Nf3 Bd7 c3 {Keep the center solid.} Nge7 Bd3 {Point at the king’s side.} Nf5 O-O' } ] },
{ id: 'vs-caro', side: 'w', name: 'Against the Caro-Kann', sub: '1. e4 c6',
  idea: 'Take space with e5 and develop simply.', lines: [
  { name: 'Advance with 3… Bf5', text: 'e4 c6 d4 d5 e5 {Take space.} Bf5 Nf3 e6 Be2 {A calm setup that is easy to play.} c5 {Black hits the center.} Be3 {Protect d4.} Nd7 O-O' },
  { name: 'Black plays 3… c5', text: 'e4 c6 d4 d5 e5 c5 {It attacks at once but loses time.} dxc5 {Take it. The pawn is awkward to win back.} e6 Be3 {Hold on to the extra pawn for now.} Nh6 Nf3 {Develop.}' } ] },
{ id: 'vs-sicilian', side: 'w', name: 'Against the Sicilian', sub: '1. e4 c5 2. c3',
  idea: 'Prepare d4, so you can recapture with a pawn and own the center.', lines: [
  { name: 'Black plays 2… d5', text: 'e4 c5 c3 {Prepares d4.} d5 exd5 Qxd5 d4 {There is no knight on c3 to chase the queen, but the center is yours.} Nf6 Nf3 e6 Be3 {Now dxc5 is a real threat.}' },
  { name: 'Black plays 2… Nf6', text: 'e4 c5 c3 Nf6 e5 {Chase the knight.} Nd5 d4 cxd4 Nf3 {Develop before taking back.} Nc6 Bc4 {Hits the knight.} Nb6 Bb3' },
  { name: 'Black plays 2… Nc6', text: 'e4 c5 c3 Nc6 d4 cxd4 cxd4 {A big pawn center.} d5 exd5 Qxd5 Nf3 {Protect d4 first.} e6 Nc3 {Now hit the queen.}' } ] },
{ id: 'scandi', side: 'b', name: 'Scandinavian Defense', sub: '1. e4 d5',
  idea: 'Trade the e-pawn, put the queen on a5 and build the solid shape c6, Bf5, e6.', lines: [
  { name: 'Main line with 3… Qa5', text: 'e4 d5 exd5 Qxd5 Nc3 Qa5 {Play this instead of 3… Qe6+. The queen is active and does not block your pieces.} d4 Nf6 Nf3 c6 {An escape square for the queen.} Bc4 Bf5 {Get the bishop out before … e6.} Bd2 e6 {Solid. Next come … Bb4, … Nbd7 and castling.}' },
  { name: 'White pushes 2. e5', text: 'e4 d5 e5 Bf5 {Better than 2… Nc6: the bishop gets out first.} d4 e6 {A good French, because the bishop is not locked in.} Nf3 c5 {Hit the base of the pawn chain.} c3 Nc6 Be2 Nge7 {Ready for … Ng6 or … Nf5.}' },
  { name: 'White plays 2. Nf3', text: 'e4 d5 Nf3 dxe4 {Take the free pawn.} Ng5 Nf6 {Protect it and develop.} Bc4 e6 {Block the attack on f7.} Nc3 Be7 {Keep the knight on g5 under watch, then castle.}' },
  { name: 'White plays 2. Nf3 and 3. Ne5', text: 'e4 d5 Nf3 dxe4 Ne5 Nd7 {Challenge the knight at once. Avoid 3… f6, because Qh5+ is dangerous.} d4 exd3 {Take in passing.} Nxd3 Ngf6 {You are a pawn up with easy development.}' },
  { name: 'White plays 2. Nc3', text: 'e4 d5 Nc3 dxe4 {Simpler than 2… d4.} Nxe4 Nf6 {Trade or chase the knight.} Nxf6+ exf6 {Opens a line for your bishop, and castling is quick.} d4 Bd6 Nf3 O-O' } ] },
{ id: 'e5defence', side: 'b', name: 'Playing 1… e5', sub: '1. e4 e5',
  idea: 'Know the quick attacks on f7, and the rest is normal development.', lines: [
  { name: 'Stop the early queen attack', text: 'e4 e5 Qh5 Nc6 {Protect e5 first.} Bc4 g6 {Stop checkmate on f7 and hit the queen.} Qf3 Nf6 {Block the second threat.} Ne2 Bg7 {Next, castle. White’s queen has wasted time.} d3 O-O' },
  { name: 'Italian with 4. Ng5', text: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 {Two pieces hit f7.} d5 {The only good way to stop it.} exd5 Na5 {Do not take back with the knight: 5… Nxd5 allows 6. Nxf7 or 6. d4.} Bb5+ c6 dxc6 bxc6 Be2 h6 Nf3 e4 {You gave a pawn, but your pieces come out with tempo.}' },
  { name: 'Quiet Italian', text: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5 {Active square for the bishop.} c3 d6 O-O O-O Re1 a6 {Gives the bishop a retreat on a7.}' },
  { name: 'Against the Scotch', text: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 {Hit e4. Do not trade on d4: it helps White’s queen.} Nc3 Bb4 {Pin the knight, so e4 is under attack again.} Nxc6 bxc6 Bd3 d5 {Strike in the center.} exd5 cxd5 O-O O-O' },
  { name: 'Four Knights', text: 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 {Copy White. It is simple and sound.} O-O O-O d3 d6' } ] },
{ id: 'vs-d4', side: 'b', name: 'Against 1. d4', sub: '1. d4 d5',
  idea: 'Hold d5, and use the c-pawn to fight for the center.', lines: [
  { name: 'London: 2. Bf4', text: 'd4 d5 Bf4 c5 {Attack the center at once, while the bishop is away from b2.} e3 Nc6 {Now the knight comes out behind the pawn.} c3 Nf6 Nd2 e6 Ngf3 Bd6 {Offer to trade White’s best bishop.} Bg3 O-O' },
  { name: '2. Nc3 and 3. Bf4', text: 'd4 d5 Nc3 Nf6 Bf4 e6 {Solid. It also opens your bishop.} Nb5 {The famous threat on c7.} Na6 {It is protected. The knight will be chased away.} e3 Be7 Nf3 O-O {Then … c6 kicks the knight.}' },
  { name: 'Queen’s Gambit: 2. c4', text: 'd4 d5 c4 e6 {Protect d5 with a pawn.} Nc3 Nf6 Bg5 Be7 {Break the pin.} e3 O-O Nf3 h6 {Ask the bishop what it wants.} Bh4 b6 {The other bishop comes to b7.}' },
  { name: 'Trap: win a piece', text: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 {It looks as if d5 is hanging.} cxd5 exd5 Nxd5 {White thinks your knight is pinned.} Nxd5 {It is not.} Bxd8 Bb4+ {White has only one way out of check.} Qd2 Bxd2+ Kxd2 Kxd8 {Count it: you won a piece.}' },
  { name: 'Quiet 2. Nf3', text: 'd4 d5 Nf3 Nf6 e3 Bf5 {Bishop out before … e6.} c4 e6 Nc3 c6 {A solid wall. Develop and castle.} Bd3 Bxd3 Qxd3 Nbd7' } ] }
];
// Moves and notes of one line: [{san, note}]
const lessonMoves = l => { const out = []; for (const m of l.text.matchAll(/\{([^}]*)\}|(\S+)/g)) if (m[1] !== undefined) out[out.length - 1].note = m[1]; else out.push({ san: m[2], note: '' }); return out; };
