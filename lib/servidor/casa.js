import { Prisma } from "@prisma/client";
import { AVISOS } from "../aula.js";
import { RODIZIO, TREINO_NA_TELA } from "../anuncio.js";
import { A_SEGUIR, ARRANJOS, CORES, ehHex, FUNDOS, LIMITE_CASA, LIMITE_FUNDO, LIMITE_LAYOUTS, limparPartes, POR_BLOCO, LIMITE_LOGO, TITULOS, VEU } from "../aparencia.js";
import { limparTem } from "../equipamento.js";
import { lerImagem } from "./imagem.js";
import { travarGestao } from "./contas.js";
import { limparNome } from "./validacao.js";

const mudar = (banco, ator, data) => travarGestao(banco, ator, async (tx) => {
  await tx.academia.update({ where: { id: ator.academiaId }, data });
  return { ok: true };
});

const tem = (lista, v) => v === undefined || lista.some(([x]) => x === v);

// O que pode ser de uma TV só (APA-18) e o que um layout guarda (APA-20).
const VISUAIS = ["cor", "fundo", "imagemId", "veu", "arranjo", "titulo", "relogio", "partes"];
export const visualDe = (v) => Object.fromEntries(VISUAIS.map((k) => [k, v[k] ?? null]));
function lerVisual(d) {
  const { cor, fundo, imagemId, veu, arranjo, titulo, relogio, partes } = d;
  if (!(CORES.some(([v]) => v === cor) || ehHex(cor)) || typeof relogio !== "boolean") return { erro: "Escolha uma das cinco cores ou uma cor exata." };
  if (!(tem(FUNDOS, fundo) || ehHex(fundo)) || !tem(ARRANJOS, arranjo) || !tem(TITULOS, titulo)) return { erro: "Escolha uma das opções de layout." };
  if (veu !== undefined && !(Number.isInteger(veu) && veu >= VEU.min && veu <= VEU.max)) return { erro: `O escurecimento vai de ${VEU.min} a ${VEU.max}%.` };
  if (imagemId != null && typeof imagemId !== "string") return { erro: ERRO_IMAGEM };
  const limpas = partes == null ? partes : limparPartes(partes);
  if (partes != null && !limpas) return { erro: "Não deu para guardar as posições. Volte ao automático e tente de novo." };
  return { visual: { cor, fundo, imagemId, veu, arranjo, titulo, relogio, partes: limpas } };
}
const ERRO_IMAGEM = "Essa imagem não está mais na lista. Escolha outra.";
const imagemVale = async (tx, academiaId, id) => id == null || !!(await tx.fundo.findFirst({ where: { id, academiaId }, select: { id: true } }));
const comPartes = (v) => ({ ...v, ...(v.partes === null && { partes: Prisma.DbNull }) });

// APA-18. Sem `visual`, a TV volta a seguir a academia.
export function mudarCaraDaTV(banco, ator, { tv, visual: dado }) {
  const { visual, erro } = dado ? lerVisual(dado) : { visual: null };
  if (erro) return { erro };
  return travarGestao(banco, ator, async (tx) => {
    if (visual && !(await imagemVale(tx, ator.academiaId, visual.imagemId))) return { erro: ERRO_IMAGEM };
    const { count } = await tx.tV.updateMany({ where: { id: String(tv ?? ""), academiaId: ator.academiaId }, data: { cara: visual ? JSON.parse(JSON.stringify(visualDe(visual))) : Prisma.DbNull } });
    return count ? { ok: true } : { erro: "Não encontramos essa TV. Atualize a página." };
  });
}

// APA-17
export const listarFundos = async (banco, ator) => (await banco.fundo.findMany({ where: { academiaId: ator.academiaId }, select: { id: true }, orderBy: { criadoEm: "asc" } })).map((f) => f.id);
export function salvarFundo(banco, ator, v) {
  const imagem = lerImagem(v, { foto: LIMITE_FUNDO.bytes });
  if (!imagem) return { erro: "Não deu para usar essa imagem. Escolha outra." };
  return travarGestao(banco, ator, async (tx) => {
    const { academiaId } = ator;
    if ((await tx.fundo.count({ where: { academiaId } })) >= LIMITE_FUNDO.quantos) return { erro: `Dá para guardar até ${LIMITE_FUNDO.quantos} imagens. Apague uma para pôr outra.` };
    const { id } = await tx.fundo.create({ data: { academiaId, dados: imagem.dados }, select: { id: true } });
    return { ok: true, id };
  });
}
export function apagarFundo(banco, ator, valor) {
  const id = String(valor ?? ""), { academiaId } = ator;
  return travarGestao(banco, ator, async (tx) => {
    await tx.fundo.deleteMany({ where: { id, academiaId } });
    await tx.academia.updateMany({ where: { id: academiaId, imagemId: id }, data: { imagemId: null } });
    await tx.site.updateMany({ where: { academiaId, capaId: id }, data: { capaId: null } });
    for (const tv of await tx.tV.findMany({ where: { academiaId }, select: { id: true, cara: true } })) {
      if (tv.cara?.imagemId === id) await tx.tV.update({ where: { id: tv.id }, data: { cara: { ...tv.cara, imagemId: null } } });
    }
    return { ok: true };
  });
}
export const fundoPorId = (banco, id) => banco.fundo.findUnique({ where: { id: String(id) }, select: { dados: true } });

// APA-20. O mesmo nome troca o que estava guardado.
export const listarLayouts = (banco, ator) => banco.layout.findMany({ where: { academiaId: ator.academiaId }, select: { id: true, nome: true, dados: true }, orderBy: { nome: "asc" } });
export function salvarLayout(banco, ator, { nome: n, visual: dado }) {
  const nome = limparNome(n), { academiaId } = ator, { visual, erro } = lerVisual(dado ?? {});
  if (!nome || nome.length > 40) return { erro: "Dê um nome ao layout, com até 40 letras." };
  if (erro) return { erro };
  return travarGestao(banco, ator, async (tx) => {
    const igual = await tx.layout.findFirst({ where: { academiaId, nome: { equals: nome, mode: "insensitive" } }, select: { id: true } });
    if (!igual && (await tx.layout.count({ where: { academiaId } })) >= LIMITE_LAYOUTS) return { erro: `Dá para guardar até ${LIMITE_LAYOUTS} layouts. Apague um para guardar outro.` };
    const dados = JSON.parse(JSON.stringify(visualDe(visual)));
    if (igual) await tx.layout.update({ where: { id: igual.id }, data: { nome, dados } });
    else await tx.layout.create({ data: { academiaId, nome, dados } });
    return { ok: true, trocou: !!igual };
  });
}
export const apagarLayout = (banco, ator, id) => travarGestao(banco, ator, async (tx) => { await tx.layout.deleteMany({ where: { id: String(id ?? ""), academiaId: ator.academiaId } }); return { ok: true }; });

// APA-01, 02 e 07 a 10. O que não veio fica como está.
export async function mudarAparencia(banco, ator, { nome: n, recado: r, logoPlaca, qrTreino, porBloco, aSeguir, ...resto }) {
  const nome = limparNome(n), recado = limparNome(r);
  if (!nome || nome.length > LIMITE_CASA.nome) return { erro: `Informe o nome da academia, com até ${LIMITE_CASA.nome} letras.` };
  if (recado.length > LIMITE_CASA.recado) return { erro: `O recado pode ter até ${LIMITE_CASA.recado} letras.` };
  const { visual, erro } = lerVisual(resto);
  if (erro) return { erro };
  if (![logoPlaca, qrTreino].every((v) => ["boolean", "undefined"].includes(typeof v))) return { erro: "Escolha uma das opções de layout." };
  if ((porBloco !== undefined && !POR_BLOCO.includes(porBloco)) || (aSeguir !== undefined && !A_SEGUIR.includes(aSeguir))) return { erro: "Escolha um dos tempos da lista." };
  return travarGestao(banco, ator, async (tx) => {
    if (!(await imagemVale(tx, ator.academiaId, visual.imagemId))) return { erro: ERRO_IMAGEM };
    await tx.academia.update({ where: { id: ator.academiaId }, data: { nome, recado, ...comPartes(visual), logoPlaca, qrTreino, porBloco, aSeguir } });
    return { ok: true };
  });
}

// APA-11. Trocar cria outro id, porque a TV guarda cada endereço para sempre. null tira.
export function salvarLogo(banco, ator, v) {
  const imagem = v === null ? null : lerImagem(v, { foto: LIMITE_LOGO, png: LIMITE_LOGO });
  if (v !== null && !imagem) return { erro: "Não deu para usar esse logo. Escolha outra imagem." };
  return travarGestao(banco, ator, async (tx) => {
    const { academiaId } = ator;
    await tx.logo.deleteMany({ where: { academiaId } });
    const id = imagem && (await tx.logo.create({ data: { academiaId, ...imagem }, select: { id: true } })).id;
    await tx.academia.update({ where: { id: academiaId }, data: { logoId: id } });
    return { ok: true, id };
  });
}
export const logoPorId = (banco, id) => banco.logo.findUnique({ where: { id: String(id) }, select: { dados: true, tipo: true } });

// ADS-13
export async function mudarTempoDoTreino(banco, ator, valor) {
  const { min, max } = TREINO_NA_TELA, treinoNaTela = valor === "" ? NaN : Number(valor);
  return Number.isInteger(treinoNaTela) && treinoNaTela >= min && treinoNaTela <= max ? mudar(banco, ator, { treinoNaTela }) : { erro: `O tempo do treino vai de ${min} a ${max} segundos.` };
}
// PRO-21
export async function mudarRodizio(banco, ator, valor) {
  const { min, max } = RODIZIO, rodizio = valor === "" ? NaN : Number(valor);
  return Number.isInteger(rodizio) && rodizio >= min && rodizio <= max ? mudar(banco, ator, { rodizio }) : { erro: `O tempo de cada treino vai de ${min} a ${max} segundos.` };
}

// EQP-12
export async function mudarEquipamentos(banco, ator, dados) {
  const equipamentos = limparTem(dados);
  return equipamentos ? mudar(banco, ator, { equipamentos }) : { erro: "Use só números, de 0 a 999." };
}

// AUL-38
export const mudarAvisoDaAula = (banco, ator, minutos) => (AVISOS.includes(minutos) ? mudar(banco, ator, { avisoAula: minutos }) : { erro: "Escolha um dos tempos da lista." });
