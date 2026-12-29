import { makeBook } from "./book.mjs";
import { CHAPTERS, slides } from "./src/slides.mjs";

makeBook({ folder: import.meta.dirname, title: "Manguito brandbook", pdf: "manguito-brandbook.pdf", chapters: CHAPTERS, slides, styles: ["src/applied.css", "src/motion.css"] });
