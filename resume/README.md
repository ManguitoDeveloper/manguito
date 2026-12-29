# Resume

Daniel Hernández's resume in English (`Resume/`) and Spanish (`Curriculum/`), each in two versions:

- `resume.md` → `resume.pdf`: full, 3 pages.
- `resume-compact.md` → `resume-compact.pdf`: exactly 1 page.

A content change goes into all four markdown files.

## Build the PDFs

```bash
bash build/build.sh
```

Rebuilds all four PDFs in place, prints each page count and updates the CV in `../landing`. Needs Python 3, pnpm (for `marked`) and Chrome headless shell:

```bash
npx puppeteer browsers install chrome-headless-shell
```

Set `CHROME=/path/to/chrome-headless-shell` to use another binary.

How it works: `build_html.py` fills the `@VAR` header values, `marked --gfm` renders the markdown, `wrap_html.py` wraps it with `style/resume.css` (+ `style/resume-compact.css`), and headless Chrome prints the PDF. Intermediate files go to `build/out/` (ignored).

## Look

`style/` holds the look for both languages: Manguito for titles, Nunito Sans for text and the D. The fonts and the logo are read from `../brand/font` and `../brandbook`.
