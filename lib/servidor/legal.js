// Termos de uso e privacidade (spec 26).
import { LIMITE_LEGAL as L, VERSAO } from "../legal.js";
import { daEquipe } from "./cobranca.js";
import { erroEmail, limparEmail, limparNome } from "./validacao.js";

export const FALTA_ACEITE = "Para continuar, marque que leu e aceita os termos.";
export const lerLegal = (banco) => banco.dadosLegais.findUnique({ where: { id: 1 } });
export const legalNoAr = async (banco) => { const d = await lerLegal(banco); return d?.noAr ? d : null; }; // LEG-02

// LEG-01
export async function salvarLegal(banco, ator, d) {
  if (!(await daEquipe(banco, ator))) return { erro: "Essa área é da equipe." };
  const dados = { nome: limparNome(d.nome), documento: limparNome(d.documento), email: limparEmail(d.email), cidade: limparNome(d.cidade), noAr: d.noAr === true }, n = dados.documento.replace(/\D/g, "").length;
  if (!dados.nome || dados.nome.length > L.nome) return { erro: "Informe o nome completo ou a razão social." };
  if ((n !== 11 && n !== 14) || dados.documento.length > L.documento) return { erro: "Informe o CPF, com 11 números, ou o CNPJ, com 14." };
  if (erroEmail(dados.email)) return { erro: erroEmail(dados.email) };
  if (!dados.cidade || dados.cidade.length > L.cidade) return { erro: "Informe a cidade e o estado." };
  dados.documento = `${n === 11 ? "CPF" : "CNPJ"} ${dados.documento.replace(/^(cpf|cnpj)\s*/i, "")}`;
  await banco.dadosLegais.upsert({ where: { id: 1 }, create: { id: 1, ...dados }, update: dados });
  return { ok: true };
}

// LEG-04. `quem`: { contaId } ou { alunoId }.
export const aceite = (agora) => ({ create: { versao: VERSAO, em: agora } });
export const faltaAceitar = async (banco, quem) => !!(await legalNoAr(banco)) && !(await banco.aceite.findFirst({ where: { ...quem, versao: VERSAO }, select: { id: true } }));
export async function aceitar(banco, quem, { agora = new Date() } = {}) {
  await banco.aceite.createMany({ data: [{ ...quem, versao: VERSAO, em: agora }], skipDuplicates: true });
  return { ok: true };
}

// LEG-06: o que é do aluno, sem senha nem códigos.
export async function dadosDoAluno(banco, id) {
  const { senhaHash, publico, id: _, academiaId, planoId, nota, cobraDesde, ...a } = await banco.aluno.findUnique({
    where: { id },
    include: {
      academia: { select: { nome: true } }, plano: { select: { nome: true, centavos: true } }, treinos: { orderBy: { ordem: "asc" }, select: { treino: { select: { nome: true, blocos: true } } } },
      cargas: { omit: { alunoId: true, chave: true }, orderBy: { dia: "asc" } }, feitos: { select: { dia: true, nome: true }, orderBy: { dia: "asc" } }, medidas: { omit: { alunoId: true }, orderBy: { dia: "asc" } },
      parcelas: { omit: { id: true, alunoId: true, pagamento: true }, orderBy: { venceEm: "asc" } }, aceites: { select: { versao: true, em: true } },
    },
  });
  return { ...a, treinos: a.treinos.map((t) => t.treino), unidades: "Pesos e medidas em décimos: 725 é 72,5. Valores em centavos.", temAnotacaoDaAcademia: !!nota };
}
