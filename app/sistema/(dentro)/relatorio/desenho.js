import { emDias, naTela, vezes } from "./textos.js";

const L = 1080, A = 1350, M = 90, CABEM = 5;
const data = (d) => d.split("-").reverse().join("/");
export const periodoDe = (c) => `${data(c.de)} a ${data(c.ate)}`;
export const textoDe = (c) => [`*${c.nome}* nas TVs da ${c.academia}`, `Período: ${periodoDe(c)}`, `Passou ${vezes(c.vezes)}, ${naTela(c.segundos)} na tela, em ${emDias(c.dias)}.`, ...(c.anuncios.length > 1 ? c.anuncios.map((a) => `- ${a.titulo}: ${vezes(a.vezes)}`) : [])].join("\n");

// REL-09: a imagem pronta para mandar, em PNG.
export async function desenhar(c, cor, fontes) {
  await Promise.all([document.fonts.load(`700 90px ${fontes.titulo}`), document.fonts.load(`500 36px ${fontes.texto}`), document.fonts.load(`600 36px ${fontes.texto}`)]).catch(() => {});
  const tela = document.createElement("canvas");
  tela.width = L; tela.height = A;
  const p = tela.getContext("2d");
  const cabe = (t, larg) => { if (p.measureText(t).width <= larg) return t; while (t && p.measureText(`${t}…`).width > larg) t = t.slice(0, -1); return `${t.trim()}…`; };
  const escreve = (t, y, fonte, tinta, larg = L - 2 * M) => { p.font = fonte; p.fillStyle = tinta; p.fillText(cabe(t, larg), M, y); };
  const titulo = (px) => `700 ${px}px ${fontes.titulo}`, texto = (px, peso = 500) => `${peso} ${px}px ${fontes.texto}`;
  p.fillStyle = "#0c0d10"; p.fillRect(0, 0, L, A);
  p.fillStyle = cor; p.fillRect(0, 0, L, 18);
  escreve(c.academia, 130, texto(38, 600), "#f5f6f7");
  escreve("Comprovante de propaganda nas TVs", 184, texto(32), "#a3a8b0");
  let px = 100;
  for (p.font = titulo(px); px > 56 && p.measureText(c.nome).width > L - 2 * M; px -= 4) p.font = titulo(px - 4);
  escreve(c.nome, 340, titulo(px), "#f5f6f7");
  escreve(periodoDe(c), 400, texto(36), "#a3a8b0");
  let y = 610;
  escreve(vezes(c.vezes), y, titulo(150), cor);
  escreve(`${naTela(c.segundos)} na tela, em ${emDias(c.dias)}`, y + 74, texto(44, 600), "#f5f6f7");
  y += 170;
  const l = c.anuncios.length > CABEM ? [...c.anuncios.slice(0, CABEM - 1), { titulo: `Outros ${c.anuncios.length - CABEM + 1} anúncios`, vezes: c.anuncios.slice(CABEM - 1).reduce((s, a) => s + a.vezes, 0) }] : c.anuncios;
  for (const a of l) {
    p.fillStyle = "#2b2e35"; p.fillRect(M, y - 52, L - 2 * M, 2);
    p.textAlign = "right"; p.font = texto(36, 600); p.fillStyle = "#f5f6f7"; p.fillText(vezes(a.vezes), L - M, y);
    const usado = p.measureText(vezes(a.vezes)).width;
    p.textAlign = "left";
    escreve(a.titulo, y, texto(36), "#f5f6f7", L - 2 * M - usado - 40);
    y += 82;
  }
  escreve("Contagem feita pelas próprias TVs, a cada vez que o anúncio entra na tela.", A - 70, texto(25), "#a3a8b0");
  const blob = await new Promise((ok) => tela.toBlob(ok, "image/png"));
  return new File([blob], `comprovante-${c.nome.normalize("NFD").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "anunciante"}-${c.de}.png`, { type: "image/png" });
}
