import { TREINO_NA_TELA } from "../anuncio.js";
import { CORES, LIMITE_CASA } from "../aparencia.js";
import { limparTem } from "../equipamento.js";
import { travarGestao } from "./contas.js";
import { limparNome } from "./validacao.js";

const mudar = (banco, ator, data) => travarGestao(banco, ator, async (tx) => {
  await tx.academia.update({ where: { id: ator.academiaId }, data });
  return { ok: true };
});

// APA-01, 02 e 07
export async function mudarAparencia(banco, ator, { nome: n, recado: r, cor, relogio }) {
  const nome = limparNome(n), recado = limparNome(r);
  if (!nome || nome.length > LIMITE_CASA.nome) return { erro: `Informe o nome da academia, com até ${LIMITE_CASA.nome} letras.` };
  if (recado.length > LIMITE_CASA.recado) return { erro: `O recado pode ter até ${LIMITE_CASA.recado} letras.` };
  if (!CORES.some(([v]) => v === cor) || typeof relogio !== "boolean") return { erro: "Escolha uma das cinco cores." };
  return mudar(banco, ator, { nome, recado, cor, relogio });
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
