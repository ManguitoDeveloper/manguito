# Avatars

Profile pictures, 1024 x 1024. The round ones have clear corners.

| File | What it is |
|---|---|
| `d-square`, `d-circle` | The D, big and cut by the edge at the right and at the bottom, as .svg and .png |
| `bot-square`, `bot-circle` | Manguibot in the same two places |
| `bot-giggle`, `bot-wink`, `bot-love` | Three moods, round |

`avatars.mjs` says where each one stands, its pose and its background. `node build.mjs` writes them all again, and the pictures of the brandbook with them. It needs Google Chrome and `../../../manguibot/demo/package`.

They are also artboards in `../../../affinity/manguito-logo.af`, the D as curves. To draw them there again: delete those seven artboards, run `node build.mjs && node affinity.mjs` with that file open in Affinity and its MCP server on (it needs Python with Pillow).
