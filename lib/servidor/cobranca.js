// Plano e cobrança (spec 21).
import { cartaPix, lerReais, limparPix, mesesDevidos, primeiroMes, REGRA_DE_TESTE, situacaoDe, somaDias, venceEm } from "../cobranca.js";
import { EQUIPE, lerContaMP } from "./pagamento.js";
import { ehData, noFuso } from "../horario.js";
import { ENCERRAR_EM } from "../aula.js";
import { travarGestao } from "./contas.js";
import { contarAcessos } from "./unidades.js";
import { limparNome } from "./validacao.js";
import { desenharQR } from "./qr.js";

export const TVS_SEM_PLANO = 2; // CON-23 e COB-09: isenta ou em teste
const SO_EQUIPE = "Essa área é da equipe.";
const texto = (v) => (typeof v === "string" ? v : "");
// Confere no banco, não na sessão.
export const daEquipe = async (banco, ator) => !!(await banco.conta.findFirst({ where: { id: ator.id, equipe: true, situacao: "ATIVA" }, select: { id: true } }));
const comoEquipe = async (banco, ator, fazer) => ((await daEquipe(banco, ator)) ? fazer() : { erro: SO_EQUIPE });

const planoDa = async (tx, academiaId) => (await tx.academia.findUnique({ where: { id: academiaId }, select: { plano: true } })).plano;
export const limiteDeTVs = async (tx, academiaId) => (await planoDa(tx, academiaId))?.tvs ?? TVS_SEM_PLANO;
const professoresAtivos = (tx, academiaId) => contarAcessos(tx, academiaId, { situacao: "ATIVA", papel: "PROFESSOR" });

// COB-03: o texto do erro, ou null se cabe mais um professor.
export async function vagaDeProfessor(tx, academiaId) {
  const p = await planoDa(tx, academiaId);
  if (p?.professores == null || (await professoresAtivos(tx, academiaId)) < p.professores) return null;
  return `O plano ${p.nome} vai até ${p.professores} ${p.professores === 1 ? "professor" : "professores"}. A gestão pode desativar uma conta ou mudar de plano.`;
}

// COB-11
export const lerRegra = async (banco) => (await banco.regraDeTeste.findUnique({ where: { id: 1 }, select: { dias: true, tolerancia: true } })) ?? REGRA_DE_TESTE;
// COB-14. Quase sempre responde sem ir ao banco. Aula em andamento adia a pausa.
export async function estaPausada(banco, a, { agora = new Date() } = {}) {
  if (a.planoId || !a.testeAte) return false;
  const hoje = noFuso(agora, a.fuso).data;
  if (a.testeAte >= hoje || situacaoDe(a, hoje, await lerRegra(banco)).tipo !== "pausada") return false;
  return !(await banco.aula.count({ where: { academiaId: a.id, encerradaEm: null, toqueEm: { gt: new Date(agora.getTime() - ENCERRAR_EM) } } }));
}
// COB-12: o aviso do Início da gestão, ou null.
export async function avisoDeTeste(banco, ator, hoje) {
  if (ator.papel !== "GESTAO" || ator.academia.planoId || !ator.academia.testeAte) return null;
  const s = situacaoDe(ator.academia, hoje, await lerRegra(banco));
  return s.tipo !== "teste" || s.faltam <= 5 ? s : null;
}
// COB-12: o que a equipe acompanha.
export async function testesNoFim(banco, ator, { agora = new Date() } = {}) {
  if (!ator.equipe) return [];
  const hoje = noFuso(agora, ator.academia.fuso).data, regra = await lerRegra(banco);
  const l = await banco.academia.findMany({ where: { planoId: null, testeAte: { gte: somaDias(hoje, -30), lte: somaDias(hoje, 5) } }, select: { id: true, nome: true, planoId: true, testeAte: true }, orderBy: [{ testeAte: "asc" }, { nome: "asc" }] });
  return l.map((a) => ({ id: a.id, nome: a.nome, ...situacaoDe(a, hoje, regra) }));
}

// COB-04. Nasce quando alguém olha, sem tarefa agendada.
async function gerarMensalidades(banco, academias, agora) {
  const novas = [];
  for (const a of academias) {
    if (!a.plano || !a.cobraDesde) continue;
    for (const mes of mesesDevidos(a.cobraDesde, noFuso(agora, a.fuso).data.slice(0, 7))) novas.push({ academiaId: a.id, mes, venceEm: venceEm(mes, a.venceDia), plano: a.plano.nome, centavos: a.plano.centavos });
  }
  if (novas.length) await banco.mensalidade.createMany({ data: novas, skipDuplicates: true });
}
// Só cria o que falta depois da última: um mês já criado não muda de valor nem volta.
async function emDia(banco, onde, agora) {
  const academias = await banco.academia.findMany({ where: { planoId: { not: null }, ...onde }, select: { id: true, fuso: true, cobraDesde: true, venceDia: true, plano: true } });
  await gerarMensalidades(banco, academias, agora);
}

// COB-05: o que a gestão vê.
export async function lerCobranca(banco, ator, { agora = new Date() } = {}) {
  const { academiaId } = ator;
  await emDia(banco, { id: academiaId }, agora);
  const [a, tvs, professores, mensalidades, recebedor, mp, regra] = await Promise.all([
    banco.academia.findUnique({ where: { id: academiaId }, select: { fuso: true, plano: true, planoId: true, testeAte: true, venceDia: true, publico: true } }),
    banco.tV.count({ where: { academiaId } }), professoresAtivos(banco, academiaId),
    banco.mensalidade.findMany({ where: { academiaId }, orderBy: { mes: "desc" }, take: 24 }),
    banco.recebedor.findUnique({ where: { id: 1 } }),
    lerContaMP(banco, EQUIPE),
    lerRegra(banco),
  ]);
  const hoje = noFuso(agora, a.fuso).data, situacao = situacaoDe(a, hoje, regra);
  return {
    situacao, planos: situacao.ate ? await banco.plano.findMany({ where: { arquivadoEm: null }, orderBy: [{ centavos: "asc" }, { nome: "asc" }] }) : [],
    plano: a.plano, venceDia: a.venceDia, tvs, professores, limiteTVs: a.plano?.tvs ?? TVS_SEM_PLANO, temPix: !!recebedor, online: !!mp,
    mensalidades: mensalidades.map((m) => {
      const pix = !m.pagaEm && recebedor && m.centavos > 0 ? cartaPix({ ...recebedor, centavos: m.centavos, codigo: `TV${m.mes.replace("-", "")}${a.publico.slice(0, 12)}` }) : null;
      return { id: m.id, mes: m.mes, venceEm: m.venceEm, plano: m.plano, centavos: m.centavos, paga: !!m.pagaEm, atrasada: !m.pagaEm && m.venceEm < hoje, ...(pix && { pix, qr: desenharQR(pix) }) };
    }),
  };
}
// COB-08: quantas estão vencidas, para o Início da gestão.
export async function contarAtrasadas(banco, ator, hoje, { agora = new Date() } = {}) {
  if (ator.papel !== "GESTAO" || !ator.academia.planoId) return 0;
  await emDia(banco, { id: ator.academiaId }, agora);
  return banco.mensalidade.count({ where: { academiaId: ator.academiaId, pagaEm: null, venceEm: { lt: hoje } } });
}

// Daqui para baixo, só a equipe.
export async function lerPlanos(banco, ator, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return null;
  await emDia(banco, {}, agora);
  const [planos, recebedor, mp, regra, abertas] = await Promise.all([
    banco.plano.findMany({ where: { arquivadoEm: null }, include: { _count: { select: { academias: true } } }, orderBy: [{ centavos: "asc" }, { nome: "asc" }] }),
    banco.recebedor.findUnique({ where: { id: 1 } }),
    lerContaMP(banco, EQUIPE),
    lerRegra(banco),
    banco.mensalidade.findMany({ where: { OR: [{ pagaEm: null }, { pagaEm: { gt: new Date(agora.getTime() - 40 * 86_400_000) } }] }, include: { academia: { select: { nome: true, fuso: true } } }, orderBy: [{ venceEm: "asc" }, { id: "asc" }], take: 300 }),
  ]);
  return { planos, recebedor, mp, regra, mensalidades: abertas.map((m) => ({ id: m.id, mes: m.mes, venceEm: m.venceEm, centavos: m.centavos, plano: m.plano, academia: m.academia.nome, paga: !!m.pagaEm, forma: m.forma, dobro: !!m.pagaEm && m.forma !== "online" && !!m.pagamento, atrasada: !m.pagaEm && m.venceEm < noFuso(agora, m.academia.fuso).data })) };
}

// COB-01. Com `id`, muda o plano; as mensalidades já criadas ficam como estão.
export const salvarPlano = (banco, ator, d, { agora = new Date() } = {}) => comoEquipe(banco, ator, async () => {
  const nome = limparNome(d.nome), centavos = lerReais(d.valor), tvs = Number(d.tvs), professores = String(d.professores ?? "").trim() === "" ? null : Number(d.professores);
  if (!nome || nome.length > 40) return { erro: "Dê um nome ao plano, com até 40 letras." };
  if (centavos === null) return { erro: "Informe o valor por mês, como 149,90." };
  if (!Number.isInteger(tvs) || tvs < 1 || tvs > 20) return { erro: "O limite de TVs vai de 1 a 20." };
  if (professores !== null && (!Number.isInteger(professores) || professores < 1 || professores > 999)) return { erro: "O limite de professores vai de 1 a 999. Vazio é sem limite." };
  const data = { nome, centavos, tvs, professores };
  if (!d.id) { await banco.plano.create({ data }); return { ok: true }; }
  await emDia(banco, { planoId: texto(d.id) }, agora); // os meses até aqui ficam com o valor antigo
  const { count } = await banco.plano.updateMany({ where: { id: texto(d.id), arquivadoEm: null }, data });
  return count ? { ok: true } : { erro: "Não encontramos esse plano. Atualize a página." };
});
export const tirarPlano = (banco, ator, { id }, { agora = new Date() } = {}) => comoEquipe(banco, ator, async () => {
  if (await banco.academia.count({ where: { planoId: texto(id) } })) return { erro: "Há academia neste plano. Mude o plano dela antes." };
  await banco.plano.updateMany({ where: { id: texto(id) }, data: { arquivadoEm: agora } });
  return { ok: true };
});

const dias = (v, min) => { const n = String(v ?? "").trim() === "" ? NaN : Number(v); return Number.isInteger(n) && n >= min && n <= 365 ? n : null; };
// COB-02, 09 e 10. `plano`: o id de um plano, "teste" ou "isenta". Devolve o que gravar na academia.
export async function dadosDaSituacao(tx, a, d, { agora }) {
  const hoje = noFuso(agora, a.fuso).data, escolha = texto(d.plano);
  if (escolha === "isenta") return { data: { planoId: null, cobraDesde: null, testeAte: null } };
  if (escolha === "teste") {
    let ate = d.ate;
    if (!ate) {
      const n = d.dias === undefined ? (await lerRegra(tx)).dias : dias(d.dias, 1);
      if (!n) return { erro: "O teste vai de 1 a 365 dias." };
      ate = somaDias(hoje, n);
    }
    if (!ehData(ate) || ate < hoje || ate > somaDias(hoje, 365)) return { erro: "O teste acaba entre hoje e daqui a um ano." };
    return { data: { planoId: null, cobraDesde: null, testeAte: ate } };
  }
  const venceDia = Number(d.dia ?? a.venceDia);
  if (!Number.isInteger(venceDia) || venceDia < 1 || venceDia > 28) return { erro: "O vencimento vai do dia 1 ao 28." };
  const plano = escolha && (await tx.plano.findFirst({ where: { id: escolha, arquivadoEm: null } }));
  if (!plano) return { erro: "Escolha um plano, teste ou isenta." };
  // COB-13: quem contrata durante o teste só paga depois dele.
  const desde = a.testeAte > hoje ? a.testeAte : hoje;
  return { plano, data: { planoId: plano.id, venceDia, cobraDesde: a.cobraDesde ?? primeiroMes(desde, venceDia), testeAte: null } };
}
export const escolherPlano = (banco, ator, d, { agora = new Date() } = {}) => comoEquipe(banco, ator, async () => {
  const a = await banco.academia.findUnique({ where: { id: texto(d.academia) } });
  if (!a) return { erro: "Não encontramos essa academia. Atualize a página." };
  const { data, erro } = await dadosDaSituacao(banco, a, d, { agora });
  if (erro) return { erro };
  await emDia(banco, { id: a.id }, agora); // os meses até aqui ficam com o plano antigo
  await banco.academia.update({ where: { id: a.id }, data });
  return { ok: true };
});
// COB-13: a gestão contrata, em teste ou depois dele. Trocar de plano segue com a equipe.
export const contratar = (banco, ator, d, { agora = new Date() } = {}) => travarGestao(banco, ator, async (tx) => {
  const a = await tx.academia.findUnique({ where: { id: ator.academiaId } });
  if (a.planoId || !a.testeAte) return { erro: "Para mudar de plano, fale com a equipe do Treino na TV." };
  const { plano, data, erro } = await dadosDaSituacao(tx, a, { plano: d.plano, dia: d.dia }, { agora });
  if (erro || !plano) return { erro: erro ?? "Escolha um plano." };
  const [tvs, professores] = [await tx.tV.count({ where: { academiaId: a.id } }), await professoresAtivos(tx, a.id)];
  if (tvs > plano.tvs || (plano.professores != null && professores > plano.professores)) return { erro: `O plano ${plano.nome} é menor do que o seu uso: ${tvs} ${tvs === 1 ? "TV" : "TVs"} e ${professores} ${professores === 1 ? "professor" : "professores"}.` };
  await tx.academia.update({ where: { id: a.id }, data });
  return { ok: true };
});
// COB-11
export const salvarRegra = (banco, ator, d) => comoEquipe(banco, ator, async () => {
  const vazio = String(d.tolerancia ?? "").trim() === "", data = { dias: dias(d.dias, 1), tolerancia: vazio ? null : dias(d.tolerancia, 0) };
  if (!data.dias) return { erro: "O teste vai de 1 a 365 dias." };
  if (!vazio && data.tolerancia === null) return { erro: "A pausa vai de 0 a 365 dias depois do teste. Vazio nunca pausa." };
  await banco.regraDeTeste.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
  return { ok: true };
});

// COB-07
export const marcarPaga = (banco, ator, { id, paga }, { agora = new Date() } = {}) => comoEquipe(banco, ator, async () => {
  const { count } = await banco.mensalidade.updateMany({ where: { id: texto(id) }, data: { pagaEm: paga === true ? agora : null, forma: null, pagamento: null } });
  return count ? { ok: true } : { erro: "Não encontramos essa mensalidade. Atualize a página." };
});

// COB-06
export const salvarRecebedor = (banco, ator, d) => comoEquipe(banco, ator, async () => {
  const { dados, erro } = limparPix(d);
  if (erro) return { erro };
  await banco.recebedor.upsert({ where: { id: 1 }, create: { id: 1, ...dados }, update: dados });
  return { ok: true };
});
