import { TREINO_NA_TELA } from "../anuncio.js";
import { ARRANJOS, CORES, FUNDOS, LIMITE_CASA, TITULOS } from "../aparencia.js";
import { limparTem } from "../equipamento.js";
import { travarGestao } from "./contas.js";
import { limparNome } from "./validacao.js";

const mudar = (banco, ator, data) => travarGestao(banco, ator, async (tx) => {
  await tx.academia.update({ where: { id: ator.academiaId }, data });
  return { ok: true };
});

const tem = (lista, v) => v === undefined || lista.some(([x]) => x === v);

// APA-01, 02 e 07 a 10. O que não veio fica como está.
export async function mudarAparencia(banco, ator, { nome: n, recado: r, cor, relogio, fundo, arranjo, titulo }) {
  const nome = limparNome(n), recado = limparNome(r);
  if (!nome || nome.length > LIMITE_CASA.nome) return { erro: `Informe o nome da academia, com até ${LIMITE_CASA.nome} letras.` };
  if (recado.length > LIMITE_CASA.recado) return { erro: `O recado pode ter até ${LIMITE_CASA.recado} letras.` };
  if (!CORES.some(([v]) => v === cor) || typeof relogio !== "boolean") return { erro: "Escolha uma das cinco cores." };
  if (!tem(FUNDOS, fundo) || !tem(ARRANJOS, arranjo) || !tem(TITULOS, titulo)) return { erro: "Escolha uma das opções de layout." };
  return mudar(banco, ator, { nome, recado, cor, relogio, fundo, arranjo, titulo });
}

// ADS-13
export async function mudarTempoDoTreino(banco, ator, valor) {
  const { min, max } = TREINO_NA_TELA, treinoNaTela = valor === "" ? NaN : Number(valor);
  return Number.isInteger(treinoNaTela) && treinoNaTela >= min && treinoNaTela <= max ? mudar(banco, ator, { treinoNaTela }) : { erro: `O tempo do treino vai de ${min} a ${max} segundos.` };
}

// EQP-12
export async function mudarEquipamentos(banco, ator, dados) {
  const equipamentos = limparTem(dados);
  return equipamentos ? mudar(banco, ator, { equipamentos }) : { erro: "Use só números, de 0 a 999." };
}
