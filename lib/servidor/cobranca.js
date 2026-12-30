// Plano e cobrança (spec 21).
import { cartaPix, limparPix, venceEm } from "../cobranca.js";
import { noFuso } from "../horario.js";
import { contarAcessos } from "./unidades.js";
import { limparNome } from "./validacao.js";
import { desenharQR } from "./qr.js";

export const TVS_SEM_PLANO = 2; // CON-23 e COB-02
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

// COB-04. Nasce quando alguém olha, sem tarefa agendada.
async function gerarMensalidades(banco, academias, agora) {
  const novas = [];
  for (const a of academias) {
    if (!a.plano || !a.cobraDesde) continue;
    const atual = noFuso(agora, a.fuso).data.slice(0, 7);
    const umAno = `${Number(atual.slice(0, 4)) - 1}${atual.slice(4)}`; // parada há mais de um ano: não cobra o passado inteiro
    let [ano, mes] = (a.cobraDesde > umAno ? a.cobraDesde : umAno).split("-").map(Number);
    for (;;) {
      const m = `${ano}-${String(mes).padStart(2, "0")}`;
      if (m > atual) break;
      novas.push({ academiaId: a.id, mes: m, venceEm: venceEm(m, a.venceDia), plano: a.plano.nome, centavos: a.plano.centavos });
      if (++mes > 12) { mes = 1; ano++; }
    }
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
  const [a, tvs, professores, mensalidades, recebedor] = await Promise.all([
    banco.academia.findUnique({ where: { id: academiaId }, select: { fuso: true, plano: true, venceDia: true, publico: true } }),
    banco.tV.count({ where: { academiaId } }), professoresAtivos(banco, academiaId),
    banco.mensalidade.findMany({ where: { academiaId }, orderBy: { mes: "desc" }, take: 24 }),
    banco.recebedor.findUnique({ where: { id: 1 } }),
  ]);
  const hoje = noFuso(agora, a.fuso).data;
  return {
    plano: a.plano, venceDia: a.venceDia, tvs, professores, limiteTVs: a.plano?.tvs ?? TVS_SEM_PLANO, temPix: !!recebedor,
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
  const [planos, recebedor, abertas] = await Promise.all([
    banco.plano.findMany({ where: { arquivadoEm: null }, include: { _count: { select: { academias: true } } }, orderBy: [{ centavos: "asc" }, { nome: "asc" }] }),
    banco.recebedor.findUnique({ where: { id: 1 } }),
    banco.mensalidade.findMany({ where: { OR: [{ pagaEm: null }, { pagaEm: { gt: new Date(agora.getTime() - 40 * 86_400_000) } }] }, include: { academia: { select: { nome: true, fuso: true } } }, orderBy: [{ venceEm: "asc" }, { id: "asc" }], take: 300 }),
  ]);
  return { planos, recebedor, mensalidades: abertas.map((m) => ({ id: m.id, mes: m.mes, venceEm: m.venceEm, centavos: m.centavos, plano: m.plano, academia: m.academia.nome, paga: !!m.pagaEm, atrasada: !m.pagaEm && m.venceEm < noFuso(agora, m.academia.fuso).data })) };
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
export function lerReais(v) {
  const s = String(v ?? "").trim().replace(/^R\$\s*/, "");
  if (!/^(\d{1,3}(\.\d{3})+|\d{1,6})(,\d{1,2})?$/.test(s) && !/^\d{1,6}\.\d{1,2}$/.test(s)) return null;
  const n = /^\d{1,6}\.\d{1,2}$/.test(s) ? Number(s) : Number(s.replace(/\./g, "").replace(",", "."));
  return n <= 100_000 ? Math.round(n * 100) : null;
}
export const tirarPlano = (banco, ator, { id }, { agora = new Date() } = {}) => comoEquipe(banco, ator, async () => {
  if (await banco.academia.count({ where: { planoId: texto(id) } })) return { erro: "Há academia neste plano. Mude o plano dela antes." };
  await banco.plano.updateMany({ where: { id: texto(id) }, data: { arquivadoEm: agora } });
  return { ok: true };
});

// COB-02
export const escolherPlano = (banco, ator, d, { agora = new Date() } = {}) => comoEquipe(banco, ator, async () => {
  const planoId = texto(d.plano) || null, venceDia = Number(d.dia);
  if (!Number.isInteger(venceDia) || venceDia < 1 || venceDia > 28) return { erro: "O vencimento vai do dia 1 ao 28." };
  if (planoId && !(await banco.plano.findFirst({ where: { id: planoId, arquivadoEm: null } }))) return { erro: "Escolha um dos planos." };
  const a = await banco.academia.findUnique({ where: { id: texto(d.academia) } });
  if (!a) return { erro: "Não encontramos essa academia. Atualize a página." };
  await emDia(banco, { id: a.id }, agora); // os meses até aqui ficam com o plano antigo
  let { cobraDesde } = a;
  if (!planoId) cobraDesde = null;
  else if (!cobraDesde) {
    const hoje = noFuso(agora, a.fuso).data, mes = hoje.slice(0, 7);
    cobraDesde = venceEm(mes, venceDia) > hoje ? mes : new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)), 1)).toISOString().slice(0, 7);
  }
  await banco.academia.update({ where: { id: a.id }, data: { planoId, venceDia, cobraDesde } });
  return { ok: true };
});

// COB-07
export const marcarPaga = (banco, ator, { id, paga }, { agora = new Date() } = {}) => comoEquipe(banco, ator, async () => {
  const { count } = await banco.mensalidade.updateMany({ where: { id: texto(id) }, data: { pagaEm: paga === true ? agora : null } });
  return count ? { ok: true } : { erro: "Não encontramos essa mensalidade. Atualize a página." };
});

// COB-06
export const salvarRecebedor = (banco, ator, d) => comoEquipe(banco, ator, async () => {
  const { dados, erro } = limparPix(d);
  if (erro) return { erro };
  await banco.recebedor.upsert({ where: { id: 1 }, create: { id: 1, ...dados }, update: dados });
  return { ok: true };
});
