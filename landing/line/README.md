# The production line

The page to look at is the landing (`landing/index.html`). `node build.mjs` makes `index.html`, the scene alone, only for tests; git ignores it. The landing page takes the same `src/main.js` through `landing/lend.mjs`. What each machine is made of: `scripts/machines/`.

## How it gets ready

`src/main.js` makes the scene a piece at a time and waits between pieces, so whoever draws gets a turn:

- **`window.__pause`** (optional): a function that gives back a promise. The scene awaits it every time a turn has taken 4 ms or more. Without it, it waits with `setTimeout(r, 0)`.
- **`window.__line`** is there as soon as the belt, Manguibot and the stop you asked for plus the next two are ready. Same handle as always: `step, see, change, order, at, clocks, growing, freeze, foreman, mascot, camera, renderer`.
- **`self.__words = [right, bottom]`**, in pixels of the picture, says how far the page's words go over it; the scenery is drawn faint behind them (Manguibot never is). `null` when the words are not over the picture. The landing sends it by itself (`src/line.js`).
- **`__line.ready`**: a promise for when every stop is made. Nothing is left to do on arrival after that.
- The other stops go on by themselves, nearest first: the one asked for, the two after it, the one before it, then the rest. The dots change what is nearest. If the next stop is not ready yet, Manguibot stays where he is and leaves when it is; on a jump he stays away until it is.
- `change()` (long or short line) waits for `ready`. `freeze(k, seconds)` answers at once: it makes stop `k` right there if it is missing.

```js
window.__pause = () => new Promise((r) => setTimeout(r, 0));
// … run the scene …
const line = window.__line; line.see(true);  // it can be shown now
await line.ready;                            // and now it is whole
```

It works the same in the page and in a worker. From the page it only uses canvas elements, `new Image()`, `document.fonts.load`, `matchMedia`, `devicePixelRatio` and `requestAnimationFrame`.

## From one stop to another

- One stop on or back: the belt moves and he travels with it.
- Two or more (`FAR` in `src/main.js`): he is gone in a puff (`OUT`), the whole picture is at the other stop at once, and he comes back there (`IN`). What happens there starts from its beginning. The last stop you ask for wins, also in the middle of it.
- With reduced motion it is a plain change.

## Adding a stop

A stop is a recipe in `src/stations.js`, `src/more.js` or `src/end.js`: a generator that gives back `[what happens there, its room, who works there, what it has on the plate]`. Put a `yield` between two things that take long. If something in it is drawn for the first time in the middle of the stop, add that moment to `FIRSTS` in `src/main.js`, so it is drawn once beforehand. Put the second when the first of its crew comes up in `ENTER`, so on a jump they come up together with him.
