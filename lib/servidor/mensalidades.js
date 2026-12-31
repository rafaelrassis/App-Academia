// Matrícula e mensalidade do aluno (spec 22). Só a gestão (MEN-01).
import { cartaPix, FORMAS, lerReais, limparPix, mesesDevidos, nomeDoMes, primeiroMes, somaDias, venceEm } from "../cobranca.js";
import { noFuso } from "../horario.js";
import { travarGestao } from "./contas.js";
import { endereco } from "./correio.js";
import { lerContaMP, temCofre } from "./pagamento.js";
import { desenharQR } from "./qr.js";
import { limparNome } from "./validacao.js";

const texto = (v) => (typeof v === "string" ? v : "");
const SUMIU = { erro: "Não encontramos essa cobrança. Atualize a página." };
const hojeDa = async (tx, academiaId, agora) => noFuso(agora, (await tx.academia.findUnique({ where: { id: academiaId }, select: { fuso: true } })).fuso).data;
export const linkDaCobranca = (id) => `${endereco()}/m/${id}`;

// MEN-04. Nasce quando alguém olha, sem tarefa agendada.
export async function alunosEmDia(banco, onde, agora) {
  const alunos = await banco.aluno.findMany({ where: { ...onde, arquivadoEm: null, planoId: { not: null }, cobraDesde: { not: null } }, select: { id: true, venceDia: true, cobraDesde: true, plano: true, academia: { select: { fuso: true } } } });
  const novas = alunos.flatMap((a) => mesesDevidos(a.cobraDesde, noFuso(agora, a.academia.fuso).data.slice(0, 7)).map((mes) => ({ alunoId: a.id, mes, titulo: `Mensalidade de ${nomeDoMes(mes).toLowerCase()}`, venceEm: venceEm(mes, a.venceDia), centavos: a.plano.centavos })));
  if (novas.length) await banco.parcela.createMany({ data: novas, skipDuplicates: true });
}
const situacao = (p, hoje) => (p.dispensadaEm ? "dispensada" : p.pagaEm ? "paga" : p.venceEm < hoje ? "atrasada" : "aberta");

export async function lerMensalidades(banco, ator, { agora = new Date() } = {}) {
  if (ator.papel !== "GESTAO") return null;
  const { academiaId } = ator, desde = new Date(agora.getTime() - 60 * 86_400_000);
  await alunosEmDia(banco, { academiaId }, agora);
  const [hoje, planos, alunos, parcelas, pix, mp] = await Promise.all([
    hojeDa(banco, academiaId, agora),
    banco.planoDeAluno.findMany({ where: { academiaId, arquivadoEm: null }, include: { _count: { select: { alunos: true } } }, orderBy: [{ centavos: "asc" }, { nome: "asc" }] }),
    banco.aluno.findMany({ where: { academiaId, arquivadoEm: null }, select: { id: true, nome: true, planoId: true, venceDia: true } }),
    banco.parcela.findMany({ where: { aluno: { academiaId }, dispensadaEm: null, OR: [{ pagaEm: null }, { pagaEm: { gt: desde } }] }, include: { aluno: { select: { nome: true, telefone: true } } }, orderBy: [{ venceEm: "asc" }, { id: "asc" }], take: 3000 }),
    banco.pixDaAcademia.findUnique({ where: { academiaId } }), lerContaMP(banco, academiaId),
  ]);
  const fuso = ator.academia.fuso, mes = hoje.slice(0, 7);
  const cobrancas = parcelas.map((p) => ({ id: p.id, aluno: p.aluno.nome, telefone: p.aluno.telefone, titulo: p.titulo, venceEm: p.venceEm, centavos: p.centavos, forma: p.forma, dobro: !!p.pagaEm && p.forma !== "online" && !!p.pagamento, situacao: situacao(p, hoje), pagaNo: p.pagaEm && noFuso(p.pagaEm, fuso).data, link: linkDaCobranca(p.id) }));
  const soma = (l) => l.reduce((s, c) => s + c.centavos, 0);
  return {
    planos: planos.map((p) => ({ id: p.id, nome: p.nome, centavos: p.centavos, alunos: p._count.alunos })), alunos: alunos.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")), cobrancas,
    recebido: soma(cobrancas.filter((c) => c.pagaNo?.startsWith(mes))), atrasado: soma(cobrancas.filter((c) => c.situacao === "atrasada")), aberto: soma(cobrancas.filter((c) => c.situacao === "aberta")),
    pix: pix && { chave: pix.chave, nome: pix.nome, cidade: pix.cidade }, mp, cofre: temCofre(),
  };
}
// MEN-08
export async function contarAlunosAtrasados(banco, ator, hoje, { agora = new Date() } = {}) {
  if (ator.papel !== "GESTAO") return 0;
  await alunosEmDia(banco, { academiaId: ator.academiaId }, agora);
  return (await banco.parcela.findMany({ where: { aluno: { academiaId: ator.academiaId, arquivadoEm: null }, pagaEm: null, dispensadaEm: null, venceEm: { lt: hoje } }, distinct: ["alunoId"], select: { alunoId: true } })).length;
}

// MEN-10: alunos com mensalidade para vencer em até 3 dias.
export const contarAlunosAVencer = async (banco, ator, hoje) => (ator.papel !== "GESTAO" ? 0
  : (await banco.parcela.findMany({ where: { aluno: { academiaId: ator.academiaId, arquivadoEm: null }, pagaEm: null, dispensadaEm: null, venceEm: { gte: hoje, lte: somaDias(hoje, 3) } }, distinct: ["alunoId"], select: { alunoId: true } })).length);

// MEN-02
export async function salvarPlanoDeAluno(banco, ator, d, { agora = new Date() } = {}) {
  const nome = limparNome(d.nome), centavos = lerReais(d.valor), { academiaId } = ator, id = texto(d.id);
  if (!nome || nome.length > 40) return { erro: "Dê um nome ao plano, com até 40 letras." };
  if (!centavos) return { erro: "Informe o valor por mês, como 99,90." };
  return travarGestao(banco, ator, async (tx) => {
    if (!id) {
      if ((await tx.planoDeAluno.count({ where: { academiaId, arquivadoEm: null } })) >= 30) return { erro: "São até 30 planos. Tire um que não usa mais." };
      await tx.planoDeAluno.create({ data: { academiaId, nome, centavos } });
      return { ok: true };
    }
    await alunosEmDia(tx, { academiaId, planoId: id }, agora); // os meses até aqui ficam com o valor antigo
    return (await tx.planoDeAluno.updateMany({ where: { id, academiaId, arquivadoEm: null }, data: { nome, centavos } })).count ? { ok: true } : { erro: "Não encontramos esse plano. Atualize a página." };
  });
}
export const tirarPlanoDeAluno = (banco, ator, { id }, { agora = new Date() } = {}) => travarGestao(banco, ator, async (tx) => {
  if (await tx.aluno.count({ where: { planoId: texto(id), academiaId: ator.academiaId } })) return { erro: "Há aluno neste plano, talvez arquivado. Mude o plano dele antes." };
  await tx.planoDeAluno.updateMany({ where: { id: texto(id), academiaId: ator.academiaId }, data: { arquivadoEm: agora } });
  return { ok: true };
});

// MEN-03. Sem plano, para as próximas cobranças.
export async function matricular(banco, ator, d, { agora = new Date() } = {}) {
  const { academiaId } = ator, planoId = texto(d.plano) || null, venceDia = Number(d.dia ?? 10), taxa = texto(d.taxa).trim() ? lerReais(d.taxa) : 0;
  if (!Number.isInteger(venceDia) || venceDia < 1 || venceDia > 28) return { erro: "O vencimento vai do dia 1 ao 28." };
  if (taxa === null) return { erro: "Confira a taxa de matrícula, como 50,00." };
  return travarGestao(banco, ator, async (tx) => {
    const a = await tx.aluno.findFirst({ where: { id: texto(d.aluno), academiaId, arquivadoEm: null } });
    if (!a) return { erro: "Não encontramos esse aluno. Atualize a página." };
    if (planoId && !(await tx.planoDeAluno.findFirst({ where: { id: planoId, academiaId, arquivadoEm: null } }))) return { erro: "Escolha um dos planos." };
    await alunosEmDia(tx, { id: a.id }, agora); // os meses até aqui ficam com o plano antigo
    const hoje = await hojeDa(tx, academiaId, agora);
    await tx.aluno.update({ where: { id: a.id }, data: { planoId, venceDia, cobraDesde: planoId ? a.cobraDesde ?? primeiroMes(hoje, venceDia) : null } });
    if (planoId && taxa) await tx.parcela.create({ data: { alunoId: a.id, titulo: "Taxa de matrícula", venceEm: hoje, centavos: taxa } });
    return { ok: true };
  });
}

// MEN-05
export const marcarCobranca = (banco, ator, { id, forma, acao }, { agora = new Date() } = {}) => travarGestao(banco, ator, async (tx) => {
  const onde = { id: texto(id), aluno: { academiaId: ator.academiaId } };
  const como = acao === "pagar" ? (Object.hasOwn(FORMAS, forma) && forma !== "online" ? [{ pagaEm: null, dispensadaEm: null }, { pagaEm: agora, forma }] : null)
    : acao === "desfazer" ? [{}, { pagaEm: null, forma: null, pagamento: null }]
      : acao === "dispensar" ? [{ pagaEm: null }, { dispensadaEm: agora }] : null;
  if (!como) return { erro: "Escolha como foi pago." };
  return (await tx.parcela.updateMany({ where: { ...onde, ...como[0] }, data: como[1] })).count ? { ok: true } : SUMIU;
});

// MEN-07
export async function salvarPix(banco, ator, d) {
  const { dados, erro } = limparPix(d);
  if (erro) return { erro };
  return travarGestao(banco, ator, async (tx) => {
    await tx.pixDaAcademia.upsert({ where: { academiaId: ator.academiaId }, create: { academiaId: ator.academiaId, ...dados }, update: dados });
    return { ok: true };
  });
}

// MEN-06: o que a página da cobrança mostra. Nunca o sobrenome nem o telefone.
export async function abrirCobranca(banco, id, { agora = new Date() } = {}) {
  if (!/^[0-9a-f-]{36}$/.test(texto(id))) return null;
  const p = await banco.parcela.findUnique({ where: { id }, include: { aluno: { select: { nome: true, academia: { select: { id: true, nome: true, cor: true, fuso: true, pix: true } } } } } });
  if (!p) return null;
  const { academia } = p.aluno, s = situacao(p, noFuso(agora, academia.fuso).data), deve = s === "aberta" || s === "atrasada";
  const pix = deve && academia.pix ? cartaPix({ chave: academia.pix.chave, nome: academia.pix.nome, cidade: academia.pix.cidade, centavos: p.centavos, codigo: `M${id.replaceAll("-", "").slice(0, 24)}` }) : null;
  return { id, titulo: p.titulo, centavos: p.centavos, venceEm: p.venceEm, situacao: s, nome: p.aluno.nome.split(" ")[0], academia: academia.nome, cor: academia.cor, pix, qr: pix && desenharQR(pix), online: deve && !!(await lerContaMP(banco, academia.id)) };
}
