# Chess game review

Review your chess.com games move by move, for free, in your browser.

**Open it:** https://arshanalikhan.github.io/chess-review/

Type your chess.com username and press **Load games**. Pick a game and every move gets checked by Stockfish on your own device. You can also paste any game as PGN.

You get:

- a label for every move, from Brilliant to Blunder
- accuracy for both players, overall and by stage of the game
- a graph of the winning chances, and the key moments
- a short plain explanation of each mistake, with the better line to step through
- a "Try it yourself" button on mistakes
- an **Openings** section: 40 short lines for White and Black, with notes, that you can then practice from memory

A link ending in `#your-username` opens that player's games straight away. On a phone, use "Add to Home screen" to install it.

## How close is it to chess.com?

Close, not the same. Label cut-offs were fitted to 49 labels from chess.com's review of two real games between players rated about 750 to 800. On those same games, the light engine agrees on 35 of 49 labels and the full engine on 40, so expect less on other games. For accuracy, the light engine uses the winning chance curve lichess publishes, and the full engine a gentler one. The accuracy scale was fitted to accuracies chess.com gave for 8 real games. chess.com can review with a different engine, so some moves and scores will differ.

## Full strength

On a PC, the **Full strength** switch under the review uses the full Stockfish 19 instead of the light one. It downloads about 95 MB the first time and stays in your browser after that. It is stronger and a bit closer to chess.com, but slower, and it wants a PC with 8 GB of memory or more. Phones always use the light engine.

## Privacy

There is no server. Games come straight from chess.com's public API to your browser, and reviews are kept in your browser.

## Change it

The website is the files in this folder. The code behind it is in [source](source), with no dependencies beyond Node.js:

```
cd source
node build.mjs dist
```

The site comes out in `source/dist/site`. Copy those files over the ones in this folder to update it.

## Licences and credits

- **Stockfish 19**, the engine, by the Stockfish developers, under the [GNU GPL v3](licences/GPL-3.0-stockfish.txt). It is used unchanged, as the lite and full single-threaded builds from [stockfish.js 19.0.2](https://www.npmjs.com/package/stockfish/v/19.0.2) by Nathan Rugg and Chess.com, LLC. Source: [stockfish.js](https://github.com/nmrugg/stockfish.js) and [Stockfish 19](https://github.com/official-stockfish/Stockfish/releases/tag/sf_19). The light engine's network is by Chris Bao. The full engine is split into the four files in `engine-full`; joined in order they are `stockfish-19-single.wasm`.
- **chess.js 1.4.0**, the rules of chess, by Jeff Hlywa, under the [BSD 2-Clause licence](licences/BSD-2-Clause-chess.js.txt). Source: [chess.js](https://github.com/jhlywa/chess.js).
- **Opening names** from [lichess chess-openings](https://github.com/lichess-org/chess-openings), CC0.
- **Pieces** by Colin M.L. Burnett, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

Not connected to chess.com.
