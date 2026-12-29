// pnpm build: writes dist/manguito.css and dist/fonts.css, the two files a page needs, then the slide show and its PDF.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { makeBook } from "../brandbook/book.mjs";
import { CHAPTERS, slides } from "./src/slides.mjs";

const HERE = import.meta.dirname, read = (file) => readFileSync(join(HERE, file), "utf8");
const fonts = read("src/fonts.css").replace(/url\("([^"]+)"\)/g, (_, file) => `url(data:font/woff2;base64,${readFileSync(join(HERE, dirname("src/fonts.css"), file)).toString("base64")})`);
mkdirSync(join(HERE, "dist"), { recursive: true });
writeFileSync(join(HERE, "dist/fonts.css"), fonts);
writeFileSync(join(HERE, "dist/manguito.css"), `${read("src/tokens.css")}\n${read("src/parts.css")}`);
makeBook({ folder: HERE, title: "Manguito design system", pdf: "manguito-design-system.pdf", chapters: CHAPTERS, slides, styles: ["src/tokens.css", "src/parts.css", "src/slides.css"] });
