# The credit

There are two. Use the big one. The [minimal one](#the-minimal-one) is for a client who wants less on the page, or whose brand allows only its own colours.

The big credit at the foot of the sites Daniel makes: the D, and beside it three lines: "Hecho por" ("Made by") small, **Daniel Hernández** big, and three links with the Manguito icons: WhatsApp, GitHub and LinkedIn. When you point at any part of it, or reach it with the keyboard, the D turns into Manguibot. He waves, gives a thumbs up on GitHub and a high five on LinkedIn.

It takes the colour of the text around it and brings its own letters: two small files of the Manguito font with only the letters it needs. It has no packages, asks nothing from other websites and counts nobody. About 26 KB when compressed.

## Add it

| The site | Use |
|---|---|
| Plain HTML | paste `snippet.es.html` or `snippet.en.html` in the footer |
| Any framework, or a site in two languages | copy `manguito-credit.js` next to your scripts, then the two lines below |
| A site with its own components | build it with what is in `files/` |

```html
<script type="module" src="/manguito-credit.js"></script>
<manguito-credit></manguito-credit>
```

It speaks the language of the closest `lang`, and changes with the page. `lang="en"` on the tag fixes it.

- Put it once per page if you paste the snippet: two copies share the names of their colours. The tag has no such limit.
- It is 170 px wide and 53 px tall, and its box ends where its drawing ends, so it lines up with the site's own margins. In a narrower column the three lines go under the D.
- Leave 16 px free on its left for his hand, which reaches 12 px past the D. The footer space below covers the rest of him.
- Not on an orange background: neither the D nor Manguibot goes there.
- On a phone there is nothing to point with, so the D stays. With the tag, Manguibot is meant to show while a finger is on the credit. The pasted snippet has no script, so on an iPhone the D may just stay. Neither has been tried on a real phone.
- If the code of the site is open, the words "Código abierto" link to its repo, like on the Valencia site.
- With a Content-Security-Policy, the tag and the snippet need `img-src data:` and `font-src data:`. The snippet also needs `style-src 'unsafe-inline'`. A site that doesn't allow it uses `files/`.

## The minimal one

One line and one link: "Hecho por" ("Made by") small, then Manguibot's icon and **ManguitoDev**, all in the colour of the text around it. It has no picture and nothing moves. When you point at it, or reach it with the keyboard, ManguitoDev is underlined. It opens the same page as the name in the big one.

| The site | Use |
|---|---|
| Plain HTML | paste `snippet-minimal.es.html` or `snippet-minimal.en.html` in the footer |
| Any framework, or a site in two languages | the same script, with `<manguito-credit minimal></manguito-credit>` |
| A site with its own components | `files/robot.svg`, `files/manguito-mini.woff2` for the small words and `files/manguito-mini-name.woff2` for ManguitoDev |

- It is 44 px tall and 154 px wide in Spanish and 148 px in English, so it fits a 240 px column.
- About 5 KB when compressed, as a pasted snippet. The script carries both credits, about 31 KB.
- You can paste it more than once on a page.
- With a Content-Security-Policy it needs `font-src data:`, and the snippet also `style-src 'unsafe-inline'`.
- The D of "Dev" keeps its leaf. In your own component, don't add letter spacing or capitals, or the leaf can go.

## The space around it
The footer and its copyright line belong to the site, so this goes in the site's own style sheet. On a phone, centre the copyright line above the credit.

```css
footer { display: flex; justify-content: space-between; align-items: center; padding-block: 16px; gap: 8px; }

@media (max-width: 640px) {
  footer { flex-direction: column; align-items: center; text-align: center; }
}
```

With the minimal one, use `padding-block: 0` and `gap: 0`: its 44 px already hold the space. On a phone keep `padding-top: 16px` for the copyright line.

## Change the links or the words
They are in `src/words.mjs`. The name opens github.com/ManguitoDeveloper until the landing has a public address. Then: change `HOME`, run `node build.mjs`, and update the sites that already have the credit. After a change in the words, run `node fonts.mjs` first: the letters come from them. It needs the Python packages in `brand/font/requirements.txt`; set `PYTHON` to the Python that has them.

## His picture
`files/manguibot.webp` holds his three poses, cut from `manguibot/pictures/`. After new pictures there, run `node bot.mjs` (it needs Pillow, as `brand/font/requirements.txt` lists it) and then `node build.mjs`.

## See it
`previews/both-sites.png` shows it on two sites, at rest and pointed at.

`demo.html` shows the big one on five kinds of site and the minimal one on three. Open it with a double click.
