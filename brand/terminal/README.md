# In the terminal

The brand drawn with text. Each drawing comes from its real picture, dot by dot.

| Drawing | What it is | When to use it | Size in letters |
|---|---|---|---|
| `logo` | the D with its stem and leaf | when space is small | 17 x 12 |
| `manguibot` | Manguibot | to say welcome | 21 x 14 |
| `team` | Manguibot with three green manguitos in front | the banner of a tool, such as manguito-code-agency | 28 x 16 |

![The D](png/logo.png) ![Manguibot](png/manguibot.png) ![Manguibot with three green manguitos](png/team.png)

Each one comes in four files:

| Folder | What is in it |
|---|---|
| `ansi/` | `.ans`, with its colours. Try `cat brand/terminal/ansi/team.ans` |
| `txt/` | `.txt`, without colours |
| `ascii/` | `.ascii.txt`, only plain signs, for old consoles |
| `png/` | a picture of it, to look at it here |

`art.json` has the three together, with the colour of each letter, for a program that prints them.

- His screen is left empty, so it takes the colour of the terminal. It works on dark and on white.
- The team needs a window of 72 letters or more when there are words next to it. In a narrower one the words go under the drawing.

To draw them again: `python3 brand/terminal/build.py` (it needs Pillow). The green manguito is drawn by hand, in `GREEN`, because he is too small to come out of a picture.
