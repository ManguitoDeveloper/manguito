# Tools

Scripts that more than one folder uses.

## Affinity

The scripts in `affinity/` draw inside [Affinity](https://www.affinity.studio). Open the app and turn on its MCP server first. The scripts talk to it on this computer only, on port 6767.

| Script | What it does |
|---|---|
| `client.mjs` | The connection, used by every script that draws in Affinity |
| `draw.mjs` | Makes artboards and fills them with curves and pictures |
| `list.mjs` | Prints the open documents: `node tools/affinity/list.mjs` |
| `shut.mjs` | Closes a saved document by its title: `node tools/affinity/shut.mjs "title"` |

The scripts that draw something are next to what they draw, for example `brandbook/affinity/` and `brand/icons/affinity.mjs`. Many of them empty a file and draw it again, so changes made in it by hand are lost. The .af files are in [`affinity/`](../affinity/README.md).

## Python

`python.mjs` picks the Python the scripts run: the one in `PYTHON`, or else the one in `brand/font/.venv`, or else `python3`.

## Chrome

`chrome.mjs` starts the hidden Chrome that takes the pictures, and closes it if something fails. It uses Chrome where macOS puts it: anywhere else, set `CHROME` to yours.

## Lighter PDFs

`slim-pdf.py` makes a PDF lighter by saving its big pictures as JPEG. Text, shapes and links stay as they are. The brandbook and design system builds run it. It needs `pikepdf` and Pillow, which come with `brand/font/requirements.txt`.
