// APA-02: todas boas em tela escura, com texto escuro por cima.
export const CORES = [["laranja", "Laranja", "#ff5c1a"], ["limao", "Limão", "#e8ff3a"], ["azul", "Azul", "#38bdf8"], ["rosa", "Rosa", "#ff5a7a"], ["verde", "Verde", "#3ddc97"]];
export const LIMITE_CASA = { nome: 60, recado: 80 }; // APA-07
// APA-08. [id, nome, tela, cartão, linha]
export const FUNDOS = [["preto", "Preto", "#08090b", "#15171c", "#2b2e35"], ["grafite", "Grafite", "#1b1e24", "#2a2e37", "#424753"], ["azul", "Azul-noite", "#0a1628", "#15253f", "#2d4062"], ["verde", "Verde-escuro", "#07180f", "#122b1d", "#28493a"], ["vinho", "Vinho", "#1c0a10", "#301620", "#502a37"], ["claro", "Claro", "#eef0f3", "#ffffff", "#d0d4da"]];
export const ARRANJOS = [["auto", "Automático"], ["colunas", "Lado a lado"], ["faixas", "Um embaixo do outro"]]; // APA-09
export const POR_BLOCO = [10, 15, 20, 30, 45, 60]; // ENV-23
export const A_SEGUIR = [0, 5, 10, 15, 20, 30]; // AUL-34
export const TITULOS = [["esquerda", "À esquerda"], ["centro", "No centro"]]; // APA-10
export const fundoDe = (fundo) => (ehHex(fundo) ? derivado(fundo) : (FUNDOS.find(([v]) => v === fundo) ?? FUNDOS[0]).slice(2));
export const DURACOES = [["15", "15 minutos", 15], ["60", "1 hora", 60], ["dia", "Até o fim do dia", 0]]; // REC-02
export const LIMITE_LOGO = 400_000; // APA-11
export const hexDa = (cor) => (ehHex(cor) ? cor : (CORES.find(([v]) => v === cor) ?? CORES[0])[2]);

// APA-15 e 16: cor exata. As letras saem das cores escolhidas, sempre com contraste.
export function ehHex(v) { return typeof v === "string" && /^#[0-9a-f]{6}$/.test(v); }
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const luz = (h) => rgb(h).map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mistura = (a, b, p) => { const alvo = rgb(b); return `#${rgb(a).map((v, i) => Math.round(v + (alvo[i] - v) * p).toString(16).padStart(2, "0")).join("")}`; };
const PRETO = "#000000", BRANCO = "#ffffff";
const comLetraClara = (fundo) => contraste(fundo, BRANCO) >= contraste(fundo, PRETO);
function derivado(fundo) {
  // O cartão se afasta do fundo sem chegar perto da cor da letra; em fundo quase preto dá para clarear.
  const alvo = comLetraClara(fundo) ? (luz(fundo) < 0.03 ? BRANCO : PRETO) : BRANCO;
  return [fundo, mistura(fundo, alvo, alvo === BRANCO && comLetraClara(fundo) ? 0.08 : 0.3), mistura(fundo, comLetraClara(fundo) ? BRANCO : PRETO, 0.2)];
}
// null quando as cores são das listas escuras: a TV já nasce pintada para elas.
export function tintaDe(cor, fundo) {
  if (!ehHex(cor) && !ehHex(fundo) && fundo !== "claro") return null;
  const acento = hexDa(cor), [tela, cartao] = fundoDe(fundo), clara = comLetraClara(tela), legivel = (c, min) => contraste(c, tela) >= min && contraste(c, cartao) >= min;
  const suave = clara ? "#f5f6f7" : "#14161a", texto = legivel(suave, 4.5) ? suave : clara ? BRANCO : PRETO;
  let mudo = mistura(texto, tela, 0.35), letra = acento;
  if (!legivel(mudo, 4.5)) mudo = texto;
  for (let p = 0.1; p < 1 && !legivel(letra, 3.5); p += 0.1) letra = mistura(acento, texto, p);
  if (!legivel(letra, 3.5)) letra = texto;
  return { texto, mudo, letra, sobre: contraste(acento, "#0c0d10") >= contraste(acento, BRANCO) ? "#0c0d10" : BRANCO, clara };
}
// O que a TV precisa para se pintar. A prévia da Aparência monta igual.
export function caraVisual({ cor, fundo, relogio, arranjo, titulo, imagemId, veu, partes }) {
  const tinta = tintaDe(cor, fundo);
  return { cor: hexDa(cor), relogio, fundo: fundoDe(fundo), arranjo: arranjo ?? "auto", titulo: titulo ?? "esquerda", ...(tinta && { tinta }), ...(imagemId && { foto: imagemId, veu: veu ?? 70 }), ...(partes && { partes }) };
}
export const VEU = { min: 50, max: 95 }; // APA-17
export const LIMITE_FUNDO = { bytes: 700_000, quantos: 6 };
export const LIMITE_LAYOUTS = 12; // APA-20
// APA-19: [esquerda, alto, largura, altura], em porcentagem da tela.
export const PARTES = [["marca", "Logo ou nome", [2, 3, 50, 8]], ["relogio", "Relógio", [72, 3, 14, 8]], ["titulo", "Nome do treino", [2, 11, 84, 11]], ["blocos", "Blocos", [2, 24, 96, 67]], ["recado", "Recado", [0, 92.5, 100, 7.5]], ["qr", "QR code", [88, 2, 10, 20]]];
export const partesIniciais = () => Object.fromEntries(PARTES.map(([id, , caixa]) => [id, [...caixa]]));
// Duas partes visíveis que se cobrem: a tela avisa, sem impedir.
export function cobertas(partes, aparecem) {
  const l = PARTES.filter(([id]) => aparecem[id]).map(([id, nome]) => [nome, partes[id]]);
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) {
    const [[x, y, w, h], [a, b, c, d]] = [l[i][1], l[k][1]];
    if (Math.min(x + w, a + c) - Math.max(x, a) > 0.5 && Math.min(y + h, b + d) - Math.max(y, b) > 0.5) return [l[i][0], l[k][0]];
  }
  return null;
}
const MENOR = 4;
export function limparPartes(v) {
  const r = {};
  for (const [id] of PARTES) {
    const c = v?.[id];
    if (!Array.isArray(c) || c.length !== 4 || !c.every((n) => Number.isFinite(n))) return null;
    const uma = (n) => Math.round(n * 10) / 10, l = Math.min(100, Math.max(MENOR, c[2])), a = Math.min(100, Math.max(MENOR, c[3]));
    r[id] = [uma(Math.min(100 - l, Math.max(0, c[0]))), uma(Math.min(100 - a, Math.max(0, c[1]))), uma(l), uma(a)];
  }
  return r;
}
