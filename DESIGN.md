# Design

How Manguito looks. Each section lists the rules that are easy to break, with the exact numbers, and links to the full guide.

The typeface and Manguibot's look are final. Only new states or poses of Manguibot are added.

## Logo

- The logo is the word Dev. Its D is a mango, so it always wears its leaf. Leave one leaf of empty space on every side.
- Smallest sizes: the full logo is 64 px wide on screen (18 mm in print), the D is 20 px wide on screen (6 mm in print). Any smaller and the stem is too thin to see.
- Use the colour logo on Paper, Lime and Screen (on Screen the "ev" turns white), the white one on Mango, and the black one for one-colour print.
- Don't stretch, tilt, recolour or retype it, and don't take the leaf off. Treat the logo files as final.

Full guide: [brandbook](brandbook/README.md).

## Colours and grounds

| Colour | Hex | Use |
|---|---|---|
| Mango | #F56F0B | The main colour |
| Lime | #8EDB5C | Big friendly backgrounds |
| Screen | #1A1B26 | Dark pages |
| Paper | #FBFBF9 | Light pages |

Extras: Sun #FFE22E, Amber #FFA216, Ember #DD5207, Leaf #7CCB30, Stem #4F9A1B, Forest #053A26, Palm #0B6B45, Cream #FFFBE8, Blue #7AA2F7, Moon #C0CAF5, Ink #18181B, Grey #555555, Bark #1D0B00.

- Text pairs: Ink on Paper, Forest on Lime or Cream, Bark on Mango, Moon on Screen.
- Normal text needs a contrast of 4.5 to 1, and big text 3 to 1. Small orange things disappear on Mango, and Manguibot gets lost there.
- Good, bad, careful and info always come with their icon and words, not colour alone.
- Gradients only appear in the logo and on Manguibot. Cards and buttons stay flat.
- Landing: the idea page uses Lime, Forest and Palm. The tech page uses Screen, with Blue and Moon.
- For print, give the printer the four-ink numbers in [`brandbook/src/print.json`](brandbook/src/print.json). There are no Pantone numbers yet.

Full guide: [design system](design-system/README.md).

## Type

- Manguito is for titles, buttons and labels, in eight weights from 200 to 900. Nunito Sans is for reading text, 16 px and up. Maple Mono is for code.
- Use these sizes. Three sizes on one screen is plenty.

| Size | Computer | Phone | Line height |
|---|---|---|---|
| Display | 68 px | 37 px | 1.05 |
| Title | 48 px | 30 px | 1.06 |
| Subtitle | 32 px | 24 px | 1.2 |
| Choice | 24 px | 20 px | 1.1 |
| Lead | 20 px | 17 px | 1.5 |
| Text | 18 px | 17 px | 1.5 |
| Note | 16 px | 16 px | 1.4 |
| Label | 14 px | 14 px | 1.3 |

- Reading text: line height 1.5, 50 to 75 characters per line, left edge straight.
- Keep letter-spacing at normal on Manguito text, or the leaf of the D in Dev disappears. Only the D of Dev grows its leaf.
- One handwritten word per big title, or a short greeting on a card. Never in small text, the logo, or papers like quotes and invoices. Set it at `font-size: .9em` with a line height of 1.16.

Full guide: [brand font](brand/font/README.md).

## Spacing

- Ten steps, in px: 4, 8, 12, 16, 24, 32, 48, 64, 80 and 120.
- 4 to 12 inside one thing, 16 to 32 between things, 48 to 64 between groups, 64 to 120 between sections.
- A section's space is 14% of the screen's height, never under 64 px or over 120 px.
- Space above a title is at least 1.5 times the space below it.
- Buttons are 44 px or more, with 8 px between two. Measure the gaps in the browser before you show a page.

Full guide: [design system](design-system/README.md).

## Icons

- The 252 Manguito icons are solid shapes on 24 by 24, and take the colour of the text next to them.
- Every person has the same oval body. Every smile is one true circle arc.
- Only `robot` has leaves, because it is Manguibot.
- Related icons share one shape: mail and mail-open, show and hide.
- Don't copy another icon pack. `whatsapp`, `linkedin` and `github` are our drawings of those marks, for linking to profiles only.

Full guide: [icons](brand/icons/README.md).

## Manguibot

- A mango robot with a screen for a face. No mouth: only his eyes speak, drawn in dots.
- His hands are mitts: one thumb and one solid piece. Never fingers or finger lines.
- He always floats, even when idle. He never hops, runs, stands or lands. No thrusters, fire or glow.
- Thumbs point toward the body, except in the palms-up poses. In flat drawings his stem floats just above his head, and the leaf doesn't touch the stem.
- One job per screen: greet, wait, celebrate or explain. Put him on Paper, Lime or Screen, never on Mango.
- Don't use a sad or angry face to push people. Only avatars cut his hands. Cards show just his face.

Full guide: [manguibot](manguibot/README.md).

## The green manguitos

Manguibot's crew: little green helpers with two leaves. Each one has one job, one hat and one tool.

- Pick the one who does the job you show, with their own hat and tool.
- Put them on Paper or Screen. Mango hides their orange tools, and Lime hides them.
- Let them float, and keep them smaller than Manguibot. Show them at 320, 200 or 120 px. Under 120 px, use an icon.
- Never the logo, the avatar or the face of the brand. Never paint Manguibot green, cut their leaves, or give them a mouth or fingers.

Pictures: [`brandbook/assets/crew/`](brandbook/assets/crew/). Full guide: [design system](design-system/README.md).

## Patterns

The patterns are eyes, crowd, words and icons. They repeat without a seam. An AI picture tool can garble small patterns, so place the real pattern on top afterwards. Files: [`brand/patterns/`](brand/patterns/).

## The credit on other sites

- At the foot of every site: the D on the left and three lines beside it, "Hecho por" or "Made by" at 11 px, the maker's name at 16 px in Black, and three links, WhatsApp, GitHub and LinkedIn, spread evenly under the name.
- Pointing at any part of it turns the D into Manguibot, with a pose for each link.
- It is 170 by 53 px, the height of the D, with 16 px free on its left for his hand. In a narrower column the three lines go under the D.
- A footer gives it 16 px above and below. On a phone the site's copyright line is centred above it, 8 px apart.
- Never on Mango or any other orange. Once per page when you paste the snippet.
- On a phone the D stays. With the tag, Manguibot is meant to show while a finger is on the credit.
- For a client who wants less, or a brand that allows only its own colours, there is a minimal one: "Hecho por" or "Made by" at 11 px, the robot icon 15.5 px and "ManguitoDev" at 14 px in Black, in one line and one colour, 44 px tall. Nothing moves; ManguitoDev is underlined when pointed at.

Full guide: [site credit](online/site-credit/README.md).

## Voice

Warm, playful and steady: someone you'd like to work with. They listen first, say it simply, smile easily and do what they said. Read [how ManguitoDev sounds](brand/voice/VOICE.md) before you write any words.
