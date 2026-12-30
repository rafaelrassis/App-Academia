// Copia o leitor de fotos (PDF-37) de node_modules para public: são 13 MB que não vão para o git.
import { cpSync, mkdirSync } from "node:fs";

const para = new URL("../public/sistema/leitor/", import.meta.url), de = (a) => new URL(`../node_modules/${a}`, import.meta.url);
mkdirSync(para, { recursive: true });
cpSync(de("tesseract.js/dist/worker.min.js"), new URL("worker.min.js", para));
for (const t of ["", "-simd", "-relaxedsimd"]) cpSync(de(`tesseract.js-core/tesseract-core${t}-lstm.wasm.js`), new URL(`tesseract-core${t}-lstm.wasm.js`, para));
cpSync(de("@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz"), new URL("por.traineddata.gz", para));
