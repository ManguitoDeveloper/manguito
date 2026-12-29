# Landing

`index.html` is the whole site in one file. Open it with a double click. To put it somewhere else, take `Daniel-Hernandez-CV.pdf`, `Daniel-Hernandez-CV-ES.pdf`, `THIRD-PARTY.txt` and `assets/` with it.

Run `pnpm install` once at the top of the repo, then `pnpm build` here.

- `src/content.js`: every word, in English and Spanish side by side: `t("English", "Español")`. The five projects are the same for every visitor. How the words should sound is in `../brand/voice/VOICE.md`
- `src/pages.js`, `src/page.html`, `src/style.css`: the pages
- `src/app.js`: the doors, where Manguibot stands while you scroll, the links and the keyboard
- `src/travel.js`: his flight through the blank room, from the start to the cord and back. A loop in real depth: `WAY` lists the places he passes (across, height, size; small is far away)
- `src/voyage.js`: the flight from the banner of a page to his desk, on the scroll. He stays in place and the world comes to him: a sheet of dots as wide as the window hangs behind him, and the big word is the hole you see it through. In a solid word the sheet has the colour of its dots there, and that colour fades to the page's (`OPEN`); then the dots leave one after another, the ones near him first (`LEAVE`); he breaks through them, reaches the desk, and everything turns around him until you face him. `sails: true` in `src/content.js` turns it on for a page. Its section then fills the window and its text moves inside it. With reduced motion the page is a normal one
- `src/headset.js`: how he takes the headset from its stand and puts it on when he reaches the desk, and back when he leaves. The order comes from a video of a person doing it, the pace is quicker. `SIT` in `src/voyage.js` is where on the way he starts
- `src/work.js`: what he does at the desk, told as small beats: he reads both screens line by line, types, uses the mouse, holds the monitor while he hunts a bug, answers a message, drinks coffee with both hands, thinks and looks at you. When the visitor moves their mouse, the one on the desk moves with it, with his hand on top. His own moves are one quick reach that lands a bit off, a breath and a small correction; the wrist goes first and the forearm follows, turning around his elbow. `portfolio.trip.work.begin("bug")` in the console repeats one of them
- `src/toolbox.js`: the stack section, the same on the tech and hiring pages. He turns his keyboard away behind the monitor, lifts his toolbox from behind the desk, sets it down, floats up, opens it towards himself and throws one tool after another. The times are at the top (`TAKE` to `LIDS`, then `DIP` to `NEXT` for each tool); leaving runs the same clock backwards. He is nervous: `nerves` is how much he bounces and trembles, `sweat` in `mascot.mood` draws the drops on his screen, and `slips` is how often a tool almost falls. Pointing at a tool, tapping it or reaching it with the arrow keys makes it the next one out.
- `src/pull.js`: the section under the tools. A big text field: the visitor types a tool that is missing and stretches him, to any side or up or down, until it fits, or presses Enter. The letters stretch with him. On a phone a finger over him scrolls the page, except while there is a word he has yet to learn. Its words are `missing` in `src/content.js`; `also` there lists what he uses besides the list. `eggs` are words he plays along with instead (emo, 67).
- `src/pieces.js`: turns every logo in `logos/` into a solid piece, from the same drawing the list shows. A tool without a logo would be a key with its letters; today every one has a logo. A logo that only exists as a picture (Unistyles, Zustand) carries its outline in a `<mask>`, and the piece is cut along that. The list of tools is `stack` in `src/content.js`; add one there and, if it has a logo, its .svg in `logos/`.
- `logos/`: the logos belong to their owners. Drawings from gilbarbara/logos (CC0), Simple Icons (CC0, Better Auth and CSS) and Devicon (MIT, SQL Server, Zustand, TypeORM). Unistyles, Reanimated, Skia and Maestro come from their own repositories, HyperFrames from its repository, ComfyUI from lobe-icons (MIT) on the blue of its app icon, EAS from Expo's own site (the lines of EAS are a little thicker here, so they show when small), Affinity from the icon of the app. Square tiles all have the same round corners (TypeScript, Herdr, Maestro and CSS were rounded here, Better Auth a little).
- `assets/crediscore.svg`: the picture of the Crediscore card. The logo and Crediman come from the app's own files; his wave is CSS inside the file. The build makes `crediscore-wide.svg` from it, for the phone.
- `src/projects.js`: the projects. The cards stand on one line that slides by, one per stop of the scroll, and he glides along under them. He leaves the part before on the right (at the desk he takes off his headset first, moves back from it and passes behind it) and comes in from the left. After the last project he does the same to reach the end of the page, and from his toolbox to the text field too: he shuts the box and goes with his headset on. Going back up is the mirror of it. A project with a `film` in `src/content.js` plays it in its card while you are on it, without sound, and its `picture` shows before that; with reduced motion only the picture shows. `ACTS` is what he does at each project; a project picks its own with `act` in `src/content.js`. Each reaction goes the way a person's does: the eyes find the card, he gathers himself, it shows, he calms down. For Crediscore he waves and gives a thumbs up like the man on the card, for the agency he salutes, and for PokeCode he shows his open palm, a ball stretches out of a light in front of it, his hand closes around it and he throws it at you (`src/ball.js`). While he holds it his hand has the shape `hand_hold`, and `mascot.solid` keeps his hand out of the ball however his wrist bends. A push to the side goes to the next one too. At the private ones he hides behind the card: `cut` takes the card's shape out of his drawing.
- `src/steps.js`: the scroll. The page only rests where it looks finished, and `resting` in `src/app.js` lists those stops: the banner, his desk with the text, the tools, the text field, each project, the end. One push of a wheel or trackpad, or one key, goes to the next one; `FLY` is how long the flight to the desk takes. Nobody waits for an animation: another push while the page moves goes on to the stop after that from where it is, and a push while he is leaving sends the page off at once and he hurries (`HURRY`). A long text is a stretch: it scrolls freely and stops at its last line. A finger scrolls freely and the page finishes the way when it lets go; between the projects the browser does that (`.stop` in the CSS). To and from the projects the page waits until he has left the window, and someone who changes their mind meanwhile goes back to where they were
- `src/splash.js`: the sound of the first screen. It is the first thing in the file, before the fonts, so it is ready before anything moves, and the film starts at the moment the sound is heard. A browser may refuse sound until someone touches the page: then the first touch or key turns it on where the film is, and only the next one skips the film. The button in the bar (`.sound`) turns it off and on, together with the sounds of the cord and the tricks, and the browser remembers it
- `src/line.js`: the production line of [`line/`](line) as a part of the Idea page (the short one) and the Tech team page (the long one, with a button to the short one). Its words, its buttons and its place on the page are here; the scene and the texts stay in `line/src`. Manguibot goes out of one side of the page and comes into the scene from the other, and only one of the two scenes draws at a time (`share` in `src/app.js`). `portfolio.freeze(4, 2.5)` in the console goes there and stands still at step 4 after 2.5 seconds.
- `src/hall.js`: the scene of the line, away from the page. It is built and drawn in a thread of its own (a worker), so the page never stops for it; the page and the scene only write each other short messages. The page fetches the file once its first screen is done and has the scene ready long before anyone gets there. It waits until it is near on a slow connection, when the browser saves data and on phones with little memory. A browser that can't draw in a worker builds it in the page, a few milliseconds at a time. To reach its parts from the console (mascot, camera, renderer), open the page with `?inpage`: they are in `portfolio.line.scene.api`.
- `lend.mjs`: part of the build. It writes the scene to `assets/line.js` and lends it the models and pictures of Manguibot from the page, so they don't come twice. `index.html` and `assets/line.js` belong together. After a change in `line/src`, build this folder again. The build stops when `line/src/main.js` no longer uses `window.__pause` or `window.__line`.
- `src/snap.js`: his trick when you change page from far down. He snaps his fingers, goes in a puff of dots and pops out at the start, so nothing rewinds. `SNAP`, `GONE`, `REVEAL` and `LAND` are its times. `PINCH` is how his thumb and fingers press together. `LONG` keeps his arm at its own length; everywhere else `ARM` in `src/voyage.js` is the most it can grow, and he moves closer instead (`BY` in `src/headset.js`, `CLOSER` in `src/work.js`)
- `src/things.js`: what he has in his hands: a megaphone, a clipboard or an agenda with a pencil, a phone, the CV or his headset (the models are in `../manguibot/3d/glb`). `POSES` says how each one is held: the shape of the arm, how far the fingers are closed, and where the thing is. The arms are always one of his own, in `src/arms.js`, so they keep their length; never stretch one to reach a thing, move the thing to his hand. `src/sheets.js` draws what is on the paper and on the screens.
- `src/crew.js`: the little green manguitos (`../manguibot/source/crew`) he calls on the manguito-code-agency card. `ORDERS` has the times; how many come depends on the room there is.
- `src/switch.js`: the pull cord, how Manguibot works it and what a touch on it does. The page appears in the frame it clicks

While his desk leaves the window he is already at the next part. The two are drawn one after the other, each from its own place and with its own light (`apart` and `glows` in `src/app.js`), so nothing jumps when the desk is gone.

When a computer cannot keep up with its screen, `../manguibot/source/morph/stage.js` draws him a little less sharp instead of missing frames, and never sharper again until the page is loaded anew.

When someone shares the page, WhatsApp and LinkedIn show `assets/share-en.jpg`. `node share.mjs` draws it again, and `share-es.jpg` for the posts in Spanish. For them to show it, `site` in `src/content.js` has to hold the address of the page.

He works at the desk that `../manguibot/source/things` builds. Every model is in `../manguibot/3d/glb`.

The build puts it together from here, the hero in `../manguibot/source/hero`, the morph in `../manguibot/source/morph` (its `twin.js` puts the hero's own D in his scene, so there is one D and not two) and the handle in `../manguibot/3d/glb`.
Links go straight to a page: `index.html#idea`, `#team`, `#hiring`. Add `?lang=es` or `?lang=en` before the `#` to choose the language; without it the page uses the visitor's last choice, then their browser's language. Both languages are in the page and the one on `<html lang>` shows.

## Sizes of the words

Every text has one of eight sizes, `--t1` to `--t8` at the top of `src/style.css`, where it also says what each one is for. A new text takes one of them. On a phone or in a low window the sizes themselves change, never one text alone.

## The icons at the foot of the first screen

WhatsApp, email, LinkedIn, GitHub and Contact me. Their words, the phone number and the message that is already written are in `src/content.js` (`dock`, `whatsapp`); the drawings are [Manguito icons](../brand/icons/README.md), like the ones in front of the titles, the choices and the menu on top (on a phone, the icon goes over the word). The two flags are in `icons/`. In the button for the language the big flag is the one you would go to; under the pointer the other one grows on its rim, and a click makes them trade places. On a computer they grow under the pointer like the Dock of a Mac (`src/dock.js`). Contact me turns the D into him, he snaps his fingers and you are at the form at the end of the idea page (`toForm` in `src/app.js`).

The end of each page is a conversation: he asks, the visitor picks one of three replies, and what that needs opens under it.

- `src/talk.js`: the conversation. Its words are `talk` in `src/content.js`, and the pictures of the CV are `assets/cv-en.webp` and `assets/cv-es.webp`.
  Point at an answer, or pick it, and he takes out what it needs: `HOLDS` in `src/talk.js`. With reduced motion he only changes his face.
- `src/bubble.js`: the shape of a message, one SVG path drawn to the size of its text.
- `src/write.js` and `src/voice.js`: the box for a text or a voice note, and the ways to send it.
- `src/meet.js`: the calendar. With `booking` in `src/content.js` set, it shows the free times from the server and books the one picked. `src/post.js`: the links, the server (`server`), the booking (`booking`) and the Turnstile check.

On a phone the bars of the browser come and go. Parts that fill the screen are `100lvh` tall, so the page never jumps, and `--under` in `src/style.css` (what the bars cover now) keeps what is in them above the bars. Manguibot's canvas is `100dvh` and the first screen `100svh`.

While `server` in `src/content.js` is empty, visitors don't see the voice note or "Just send it". Opened from this computer, the page shows both to try them and says that nothing was sent. Booking has its own switch, `booking` in `src/content.js`. While it is empty, or the page is opened by double click, a meeting is asked for on WhatsApp at the times in `hours`.

## Booking a call

A visitor books a 30-minute call on the page. A small Cloudflare Worker in `server/` serves the built page and two addresses under `/api`, in front of Cal.com. A Turnstile check makes sure a person is booking. It is made to run at `manguito-dev.com`.

- `server/worker.js`: the two addresses, `GET /api/times` and `POST /api/book`. Anything else is a 404.
- `server/times.js`: the free times for the next 28 days, kept for `TIMES_CACHE_SECONDS`.
- `server/book.js`: checks the form and the Turnstile token, checks that the time is still free, then books it.
- `server/fields.js`: the rules for each field the page sends.
- `server/cal.js`: the calls to Cal.com, for the free times and for a new booking.
- `server/turnstile.js`: checks the Turnstile token with Cloudflare.
- `server/outside.js`: the calls out, each with a time limit.
- `server/reply.js`: the JSON replies, and the status code of each error.
- `server/out.mjs`: copies the built page into `landing/out/`, which the Worker serves.
- `server/serve.mjs`: runs the page and the Worker on this computer, with the stand-in.
- `server/fake.js`: the stand-in for Cal.com and Turnstile.
- `server/publish.mjs`: builds, checks and publishes. The checks are in `server/checks.js`.

To run it on this computer, build the page first and then start the server:

```
pnpm -C landing build
pnpm -C landing serve
```

Open http://localhost:8787. The stand-in for Cal.com answers on http://127.0.0.1:8788, so nothing is really booked. `PORT` and `FAKE_PORT` change the two ports.

To try each problem, set the mode of the stand-in:

```
curl 'http://127.0.0.1:8788/_mode?set=taken'
```

`curl 'http://127.0.0.1:8788/_mode'` without `set` shows the current mode. The modes are:

- `ok`: everything works. Also clears the times booked so far.
- `taken`: every booking answers that the time is taken.
- `silent`: a booking gets no answer, and the Worker answers 504 after 8 seconds.
- `down`: Cal.com answers 500 to everything, and the Worker answers 502.
- `refused`: a booking is refused with 400, and the Worker answers 502.
- `busy`: Cal.com answers 429 to everything, and the Worker answers 429.

To run the tests:

```
pnpm -C landing test
```

The settings are in `server/wrangler.jsonc`:

- `assets`: serves `../out`. Only `/api/*` goes to the Worker first.
- `routes`: `manguito-dev.com`, as a custom domain of the Worker. `wrangler dev` shows the Worker that address instead of `localhost`, and local booking still works.
- `workers_dev` and `preview_urls` are off, so the only public address is the custom domain.
- `CAL_URL`: the Cal.com API. `CAL_USER`: the Cal.com user whose calendar is read. `CAL_EVENT`: the event type, a 30-minute call.
- `TURNSTILE_URL`: the Cloudflare check. `TURNSTILE_HOSTNAME`: the host name the check must match, the same as in `site`. While it is empty nothing is booked and the page offers WhatsApp instead.
- `TIMES_CACHE_SECONDS`: how long the free times are kept. `0` turns the cache off.

The Turnstile secret is not in `wrangler.jsonc`, and it never goes in the repo. It is set in Cloudflare, or for `wrangler dev` in an ignored `server/.dev.vars`. Copy `server/.dev.vars.example` to start. `serve` uses a fake secret of its own, and Cloudflare's test key in its copy of the page, because the real one only works on `manguito-dev.com`.

## Publishing

```
pnpm -C landing publish-site --dry-run
pnpm -C landing publish-site
```

Both build the page, fill `landing/out/` and check it. `--dry-run` stops there, after a practice run of `wrangler deploy`. Nothing is published if:

- `turnstileKey` in `src/content.js` is empty or one of Cloudflare's test keys;
- `TURNSTILE_HOSTNAME` is empty or is not the host of `site`;
- the built page does not have the current key and address.

The first time:

1. Create a Turnstile widget for `manguito-dev.com` and put its site key in `turnstileKey`.
2. Log in: `pnpm -C landing exec wrangler login`.
3. Publish.
4. Give Cloudflare the widget's secret: `pnpm -C landing exec wrangler secret put TURNSTILE_SECRET --config server/wrangler.jsonc`. Until then nothing is booked and the page offers WhatsApp instead.
5. In the Cloudflare dashboard, turn on SSL/TLS, Edge Certificates, "Always Use HTTPS". It sends plain `http` to `https`.

Every answer also tells the browser to stay on `https` for a year (`Strict-Transport-Security`): `server/out.mjs` sets it for the files and `server/reply.js` for `/api`.

The foot of the page: its words are `foot` in `src/content.js`, it is drawn by `bottom` in `src/pages.js`, and `SHOTS.foot` in `src/app.js` puts him behind the letters.
