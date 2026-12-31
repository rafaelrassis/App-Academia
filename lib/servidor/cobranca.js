// Plano e cobrança (spec 21).
import { cartaPix, lerReais, limparPix, ESPERA_DA_TV, limparDocumento, mesesDevidos, primeiroMes, REGRA_DE_TESTE, situacaoDe, somaDias, venceEm } from "../cobranca.js";
import { EQUIPE, lerContaMP } from "./pagamento.js";
import { ehData, noFuso } from "../horario.js";
import { ENCERRAR_EM } from "../aula.js";
import { travarGestao } from "./contas.js";
import { contarAcessos } from "./unidades.js";
import { erroEmail, limparEmail, limparNome } from "./validacao.js";
import { lerTelefone } from "../aluno.js";
import { cancelarAssinatura, noCartao } from "./assinatura.js";
import { dadosDeIndicacao, GRATIS, lerIndicacao, usarIndicacoes } from "./indicacao.js";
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
export async function lerRegra(banco) {
  const r = (await banco.regraDeTeste.findUnique({ where: { id: 1 }, select: { dias: true, tolerancia: true, diasIndicada: true } })) ?? REGRA_DE_TESTE;
  return { ...r, diasIndicada: Math.max(r.dias, r.diasIndicada) }; // IND-06: nunca menos que o teste comum
}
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
  const l = await banco.academia.findMany({ where: { planoId: null, testeAte: { gte: somaDias(hoje, -30), lte: somaDias(hoje, 5) } }, select: { id: true, nome: true, planoId: true, testeAte: true, testeDias: true }, orderBy: [{ testeAte: "asc" }, { nome: "asc" }] });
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
export async function emDia(banco, onde, agora) {
  const academias = await banco.academia.findMany({ where: { planoId: { not: null }, ...onde }, select: { id: true, fuso: true, cobraDesde: true, venceDia: true, plano: true } });
  await gerarMensalidades(banco, academias, agora);
  await usarIndicacoes(banco, academias.map((a) => a.id), agora);
}

// COB-05: o que a gestão vê.
export async function lerCobranca(banco, ator, { agora = new Date() } = {}) {
  const { academiaId } = ator;
  await emDia(banco, { id: academiaId }, agora);
  const [a, tvs, professores, mensalidades, recebedor, mp, regra] = await Promise.all([
    banco.academia.findUnique({ where: { id: academiaId }, select: { id: true, fuso: true, plano: true, planoId: true, testeAte: true, testeDias: true, venceDia: true, publico: true, contato: true, razao: true, documento: true, emailNota: true, assinatura: true } }),
    banco.tV.count({ where: { academiaId } }), professoresAtivos(banco, academiaId),
    banco.mensalidade.findMany({ where: { academiaId }, orderBy: { mes: "desc" }, take: 24, include: { nota: true } }),
    banco.recebedor.findUnique({ where: { id: 1 } }),
    lerContaMP(banco, EQUIPE),
    lerRegra(banco),
  ]);
  const hoje = noFuso(agora, a.fuso).data, situacao = situacaoDe(a, hoje, regra);
  return {
    indicacao: { ...(await lerIndicacao(banco, a)), dias: regra.diasIndicada },
    hoje, folga: somaDias(hoje, -3), situacao, planos: situacao.ate ? await banco.plano.findMany({ where: { arquivadoEm: null, OR: [{ reservadoId: null }, { reservadoId: academiaId }] }, omit: { reservadoId: true }, orderBy: [{ centavos: "asc" }, { nome: "asc" }] }) : [],
    dados: { contato: a.contato, razao: a.razao, documento: a.documento, emailNota: a.emailNota },
    cartao: a.assinatura && a.assinatura.situacao !== "cancelled" ? { situacao: a.assinatura.situacao, falhou: a.assinatura.falhou, email: a.assinatura.email } : null,
    plano: a.plano, venceDia: a.venceDia, tvs, professores, limiteTVs: a.plano?.tvs ?? TVS_SEM_PLANO, temPix: !!recebedor, online: !!mp,
    mensalidades: mensalidades.map((m) => {
      const pix = !m.pagaEm && recebedor && m.centavos > 0 ? cartaPix({ ...recebedor, centavos: m.centavos, codigo: `TV${m.mes.replace("-", "")}${a.publico.slice(0, 12)}` }) : null;
      return { id: m.id, mes: m.mes, venceEm: m.venceEm, plano: m.plano, centavos: m.centavos, paga: !!m.pagaEm, gratis: m.forma === GRATIS, atrasada: !m.pagaEm && m.venceEm < hoje, ...(m.nota?.situacao === "autorizado" && !m.nota.teste && { nota: { numero: m.nota.numero, url: m.nota.url } }), ...(pix && { pix, qr: desenharQR(pix) }) };
    }),
  };
}
// COB-08: quantas estão vencidas, para o Início da gestão.
export async function contarAtrasadas(banco, ator, hoje, { agora = new Date() } = {}) {
  if (ator.papel !== "GESTAO" || !ator.academia.planoId) return 0;
  await emDia(banco, { id: ator.academiaId }, agora);
  // PAG-10: com o cartão em dia, dá tempo de a cobrança cair.
  return banco.mensalidade.count({ where: { academiaId: ator.academiaId, pagaEm: null, venceEm: { lt: (await noCartao(banco, ator.academiaId)) ? somaDias(hoje, -3) : hoje } } });
}

// COB-17: a que vence em até 3 dias, ou null.
export async function aVencer(banco, ator, hoje) {
  if (ator.papel !== "GESTAO" || !ator.academia.planoId || (await noCartao(banco, ator.academiaId))) return null;
  return banco.mensalidade.findFirst({ where: { academiaId: ator.academiaId, pagaEm: null, venceEm: { gte: hoje, lte: somaDias(hoje, 3) } }, select: { venceEm: true, centavos: true } });
}

// Daqui para baixo, só a equipe.
export const contarAVencer = async (banco, ator, hoje) => (ator.equipe ? banco.mensalidade.count({ where: { pagaEm: null, venceEm: { gte: hoje, lte: somaDias(hoje, 3) }, OR: [{ academia: { assinatura: null } }, { academia: { assinatura: { situacao: { not: "authorized" } } } }] } }) : 0);
export async function lerPlanos(banco, ator, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return null;
  await emDia(banco, {}, agora);
  const [planos, recebedor, mp, regra, academias, abertas] = await Promise.all([
    banco.plano.findMany({ where: { arquivadoEm: null }, include: { _count: { select: { academias: true } } }, orderBy: [{ centavos: "asc" }, { nome: "asc" }] }),
    banco.recebedor.findUnique({ where: { id: 1 } }),
    lerContaMP(banco, EQUIPE),
    lerRegra(banco),
    banco.academia.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    banco.mensalidade.findMany({ where: { OR: [{ pagaEm: null }, { pagaEm: { gt: new Date(agora.getTime() - 40 * 86_400_000) } }] }, include: { nota: true, academia: { select: { nome: true, fuso: true, contato: true, documento: true, assinatura: { select: { situacao: true, falhou: true } } } } }, orderBy: [{ venceEm: "asc" }, { id: "asc" }], take: 300 }),
  ]);
  return { planos, recebedor, mp, regra, academias, mensalidades: abertas.map((m) => ({ contato: m.academia.contato, semDocumento: !m.academia.documento, cartao: m.academia.assinatura?.situacao === "authorized" ? (m.academia.assinatura.falhou ? "falhou" : "ligado") : null, nota: m.nota && { situacao: m.nota.situacao, teste: m.nota.teste, numero: m.nota.numero, url: m.nota.url, erro: m.nota.erro }, id: m.id, mes: m.mes, venceEm: m.venceEm, centavos: m.centavos, plano: m.plano, academia: m.academia.nome, paga: !!m.pagaEm, forma: m.forma, gratis: m.forma === GRATIS, dobro: !!m.pagaEm && m.forma !== "online" && !!m.pagamento, atrasada: !m.pagaEm && m.venceEm < noFuso(agora, m.academia.fuso).data })) };
}

// COB-01. Com `id`, muda o plano; as mensalidades já criadas ficam como estão.
export const salvarPlano = (banco, ator, d, { agora = new Date() } = {}) => comoEquipe(banco, ator, async () => {
  const nome = limparNome(d.nome), centavos = lerReais(d.valor), tvs = Number(d.tvs), professores = String(d.professores ?? "").trim() === "" ? null : Number(d.professores);
  if (!nome || nome.length > 40) return { erro: "Dê um nome ao plano, com até 40 letras." };
  if (centavos === null) return { erro: "Informe o valor por mês, como 149,90." };
  if (!Number.isInteger(tvs) || tvs < 1 || tvs > 20) return { erro: "O limite de TVs vai de 1 a 20." };
  if (professores !== null && (!Number.isInteger(professores) || professores < 1 || professores > 999)) return { erro: "O limite de professores vai de 1 a 999. Vazio é sem limite." };
  const reservadoId = texto(d.reservado) || null; // COB-16
  if (reservadoId && !(await banco.academia.findUnique({ where: { id: reservadoId }, select: { id: true } }))) return { erro: "Escolha a academia do plano reservado." };
  if (reservadoId && d.id && (await banco.academia.count({ where: { planoId: texto(d.id), id: { not: reservadoId } } }))) return { erro: "Outra academia usa este plano. Crie um novo para reservar." };
  const data = { nome, centavos, tvs, professores, reservadoId };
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
  if (escolha === "isenta") return { data: { planoId: null, cobraDesde: null, testeAte: null, testeDias: null } };
  if (escolha === "teste") {
    const testeEm = a.testeEm ?? agora;
    let ate = d.ate;
    if (!ate) {
      const n = d.dias === undefined ? (await lerRegra(tx))[d.indicada ? "diasIndicada" : "dias"] : dias(d.dias, 1);
      if (!n) return { erro: "O teste vai de 1 a 365 dias." };
      if (!a.id || !(await tx.tV.count({ where: { academiaId: a.id } }))) return { data: { planoId: null, cobraDesde: null, testeAte: somaDias(hoje, ESPERA_DA_TV + n), testeDias: n, testeEm } }; // COB-15
      ate = somaDias(hoje, n);
    }
    if (!ehData(ate) || ate < hoje || ate > somaDias(hoje, 365)) return { erro: "O teste acaba entre hoje e daqui a um ano." };
    return { data: { planoId: null, cobraDesde: null, testeAte: ate, testeDias: null, testeEm } };
  }
  const venceDia = Number(d.dia ?? a.venceDia);
  if (!Number.isInteger(venceDia) || venceDia < 1 || venceDia > 28) return { erro: "O vencimento vai do dia 1 ao 28." };
  const plano = escolha && (await tx.plano.findFirst({ where: { id: escolha, arquivadoEm: null, OR: [{ reservadoId: null }, ...(a.id ? [{ reservadoId: a.id }] : [])] } }));
  if (!plano) return { erro: "Escolha um plano, teste ou isenta." };
  // COB-13: quem contrata durante o teste só paga depois dele.
  const fim = a.testeDias ? somaDias(hoje, a.testeDias) : a.testeAte, desde = fim > hoje ? fim : hoje;
  return { plano, data: { planoId: plano.id, venceDia, cobraDesde: a.cobraDesde ?? primeiroMes(desde, venceDia), testeAte: null, testeDias: null, contratouEm: a.contratouEm ?? agora } };
}
export const escolherPlano = (banco, ator, d, { agora = new Date() } = {}) => comoEquipe(banco, ator, async () => {
  const a = await banco.academia.findUnique({ where: { id: texto(d.academia) } });
  if (!a) return { erro: "Não encontramos essa academia. Atualize a página." };
  const { data, erro } = await dadosDaSituacao(banco, a, d, { agora });
  if (erro) return { erro };
  // PAG-11: academia sem plano nunca fica com o cartão sendo cobrado.
  if (!data.planoId) { const c = await cancelarAssinatura(banco, a.id); if (c.erro) return c; }
  else if (data.venceDia !== a.venceDia && (await noCartao(banco, a.id, { qualquer: true }))) return { erro: `O cartão automático cobra no dia ${a.venceDia}. A gestão precisa desligar antes de mudar o dia.` };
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
// COB-15: na primeira TV conectada, o teste começa de verdade.
export async function comecarTeste(tx, academiaId, agora) {
  const a = await tx.academia.findUnique({ where: { id: academiaId }, select: { testeDias: true, testeAte: true, fuso: true } });
  if (!a.testeDias) return;
  const fim = somaDias(noFuso(agora, a.fuso).data, a.testeDias);
  await tx.academia.update({ where: { id: academiaId }, data: { testeDias: null, testeAte: fim < a.testeAte ? fim : a.testeAte } });
}
// COB-18: a gestão muda os da própria academia; a equipe, os de qualquer uma.
export async function salvarDados(banco, ator, d) {
  const contato = lerTelefone(d.contato), documento = limparDocumento(d.documento), razao = limparNome(d.razao), emailNota = limparEmail(d.emailNota);
  if (contato === null) return { erro: "Confira o WhatsApp: DDD e número, como (11) 99999-8888." };
  if (documento === null) return { erro: "Confira o CPF ou CNPJ." };
  if (razao.length > 120) return { erro: "O nome pode ter até 120 letras." };
  if (documento && !razao) return { erro: "Informe o nome ou a razão social desse CPF ou CNPJ." };
  if (emailNota && erroEmail(emailNota)) return { erro: erroEmail(emailNota) };
  const grava = async (tx, id, mais = {}) => ((await tx.academia.updateMany({ where: { id }, data: { contato, documento, razao, emailNota, ...mais } })).count ? { ok: true } : { erro: "Não encontramos essa academia. Atualize a página." });
  return texto(d.academia) ? comoEquipe(banco, ator, async () => {
    const i = d.indicadaPor === undefined ? {} : await dadosDeIndicacao(banco, d.academia, d.indicadaPor); // IND-05
    return i.erro ? i : grava(banco, d.academia, i.data);
  }) : travarGestao(banco, ator, (tx) => grava(tx, ator.academiaId));
}
// COB-11
export const salvarRegra = (banco, ator, d) => comoEquipe(banco, ator, async () => {
  const vazio = String(d.tolerancia ?? "").trim() === "", data = { dias: dias(d.dias, 1), tolerancia: vazio ? null : dias(d.tolerancia, 0) };
  if (!data.dias) return { erro: "O teste vai de 1 a 365 dias." };
  if (!vazio && data.tolerancia === null) return { erro: "A pausa vai de 0 a 365 dias depois do teste. Vazio nunca pausa." };
  if (d.diasIndicada !== undefined) {
    data.diasIndicada = dias(d.diasIndicada, 1);
    if (!data.diasIndicada) return { erro: "O teste vai de 1 a 365 dias." };
    if (data.diasIndicada < data.dias) return { erro: "O teste de quem foi indicado não pode ser menor que o comum." };
  }
  await banco.regraDeTeste.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
  return { ok: true };
});

// COB-07
export const marcarPaga = (banco, ator, { id, paga }, { agora = new Date() } = {}) => comoEquipe(banco, ator, async () => {
  if (await banco.mensalidade.count({ where: { id: texto(id), forma: GRATIS } })) return { erro: "Este mês saiu grátis por indicação e não muda." };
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
