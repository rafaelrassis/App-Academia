import { RODIZIO, TREINO_NA_TELA } from "../anuncio.js";
import { A_SEGUIR, ARRANJOS, CORES, FUNDOS, LIMITE_CASA, POR_BLOCO, LIMITE_LOGO, TITULOS } from "../aparencia.js";
import { limparTem } from "../equipamento.js";
import { lerImagem } from "./imagem.js";
import { travarGestao } from "./contas.js";
import { limparNome } from "./validacao.js";

const mudar = (banco, ator, data) => travarGestao(banco, ator, async (tx) => {
  await tx.academia.update({ where: { id: ator.academiaId }, data });
  return { ok: true };
});

const tem = (lista, v) => v === undefined || lista.some(([x]) => x === v);

// APA-01, 02 e 07 a 10. O que não veio fica como está.
export async function mudarAparencia(banco, ator, { nome: n, recado: r, cor, relogio, fundo, arranjo, titulo, logoPlaca, qrTreino, porBloco, aSeguir }) {
  const nome = limparNome(n), recado = limparNome(r);
  if (!nome || nome.length > LIMITE_CASA.nome) return { erro: `Informe o nome da academia, com até ${LIMITE_CASA.nome} letras.` };
  if (recado.length > LIMITE_CASA.recado) return { erro: `O recado pode ter até ${LIMITE_CASA.recado} letras.` };
  if (!CORES.some(([v]) => v === cor) || typeof relogio !== "boolean" || !["boolean", "undefined"].includes(typeof logoPlaca) || !["boolean", "undefined"].includes(typeof qrTreino)) return { erro: "Escolha uma das cinco cores." };
  if (!tem(FUNDOS, fundo) || !tem(ARRANJOS, arranjo) || !tem(TITULOS, titulo)) return { erro: "Escolha uma das opções de layout." };
  if ((porBloco !== undefined && !POR_BLOCO.includes(porBloco)) || (aSeguir !== undefined && !A_SEGUIR.includes(aSeguir))) return { erro: "Escolha um dos tempos da lista." };
  return mudar(banco, ator, { nome, recado, cor, relogio, fundo, arranjo, titulo, logoPlaca, qrTreino, porBloco, aSeguir });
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
