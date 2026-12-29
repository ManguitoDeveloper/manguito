# The GitHub profile

`README.md`, `README.es.md` and `assets/` are the profile page of ManguitoDeveloper. GitHub shows them when they are in a public repo called `ManguitoDeveloper`. The rest of this folder makes them and stays here.

- `readme.mjs` writes both READMEs. Every word and every link comes from `../../landing/src/content.js`
- `build.mjs` draws `assets/`: each picture in English and Spanish, for light and dark, and for a phone where the words would get too small. `node build.mjs toolbox` draws only those
- `src/bots.mjs` photographs Manguibot (`bots/`), and `src/frames.mjs` films him saying hello (`work/wave/`), `src/desk.mjs` films him at his desk on the landing (`work/desk/`, `src/desk.py` puts it on a card). Run them once before `build.mjs`
- `src/pictures.mjs`: a button, a project, the private ones and the toolbox. The projects are a grid: one wide cell for Crediscore and three small ones, sized in `readme.mjs`. `src/film.py` puts the film on the first picture
- `kit.mjs`: the three worlds of the landing and the browser that takes the pictures
- `banners/`: the banners of the public repos, with their own README
- `affinity/`: draws the same pictures as artboards, into `../../affinity/`. `node affinity/boards.mjs && node affinity/push.mjs`

After a change in the words of the landing: `node readme.mjs && node build.mjs`. It takes about four minutes, and Python needs Pillow (`PYTHON=/path/to/python`). `affinity/outlines.py` also needs the packages of `../../brand/font/requirements.txt`.

People who asked their computer for less movement get a still picture. Nothing on the page comes from another website, so nothing breaks or counts visits.
