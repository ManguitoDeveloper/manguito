# manguitodev mascot

Copy this folder into your app. It needs a web server; it does not open from a double-clicked file.

Read [`LICENSE.md`](LICENSE.md) first and keep it with the folder: the code is free to use, Manguibot himself isn't.

## Plain HTML

```html
<div id="mascot" style="width: 320px; height: 360px"></div>
<script type="module">
  import { mountMascot } from "./manguitodev-mascot/mascot.standalone.js";
  const mascot = await mountMascot(document.querySelector("#mascot"));
  mascot.play("happy");
</script>
```

## An app that already uses three.js (React, Vue, Vite, Next...)

Import `mascot.js` instead: it uses your own copy of `three`. Put the `assets` folder where your app serves static files and pass its address.

```jsx
useEffect(() => {
  let mascot, closed = false;
  mountMascot(ref.current, { assetsUrl: "/mascot/" }).then((m) => { if (closed) m.dispose(); else mascot = m; });
  return () => { closed = true; mascot?.dispose(); };
}, []);
```

## How he behaves

```js
await mountMascot(element, { movable: false, bored: false, rest: "presentleft" });
```

- `movable`: false, nobody can drag him or his hands. He still follows the pointer, reacts to touches, and his leaf can be pulled. A finger on him then scrolls the page, except on the leaf.
- `bored`: false, he never wanders off, gets curious or falls asleep.
- `rest`: the state he comes back to after every reaction, and after `play("neutral")`. It has to be one that repeats.
- `interactive`: false, he ignores the visitor completely.

All of them can also be changed later, for example `mascot.movable = true`.

## States

`mascot.play("name")` plays one. Most play once and return to `neutral`. These stay until you play another: `thinking`, `sad`, `angry`, `sleepy`, `emo`, `dance`, `rock`, `loading`, `lowbattery`, `offline` (no connection), `presentright`, `presentleft`, `off`. `lowbattery` runs out after about 5 seconds and stays off. `play("off")` turns him off like an old TV, `play("on")` wakes him up.

`presentright` leans on a wall on the left and shows what is on the right; `presentleft` is the mirror. No wall is drawn, only the soft shade he throws on it, so it works on any background.

A state your app plays always wins over what the visitor does. All names are in `mascot.d.ts`.

## Coat and screen

`mascot.shell` opens him up. The defaults are his normal look.

- `size`: 1 to 0, the screen shrinks away and leaves an empty coat
- `module`: 0 to 1, his screen becomes a loose module with a grey shell
- `light`: 0 to 1, the light of his face
- `power`: 1 to 0, turns the screen off like an old TV (a star of light, then a dot), and back on

## Good to know

- The background is transparent.
- It pauses when it is off screen or the tab is hidden, and lowers its sharpness on slow devices.
- On phones, a finger on the mascot plays with it; a finger beside it scrolls the page.
