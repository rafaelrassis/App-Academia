// Página de venda, pedidos de teste e painel da equipe (spec 27).
import { lerTelefone } from "../aluno.js";
import { situacaoDe, somaDias } from "../cobranca.js";
import { noFuso } from "../horario.js";
import { daEquipe, emDia, lerRegra } from "./cobranca.js";
import { abrirAcademia } from "./equipe.js";
import { quemIndicou } from "./indicacao.js";
import { legalNoAr } from "./legal.js";
import { limparNome } from "./validacao.js";

const DIA = 86_400_000, POR_DIA = 50, PARADA = 14;
const SO_EQUIPE = { erro: "Essa área é da equipe." }, texto = (v) => (typeof v === "string" ? v : "");
export const lerPagina = async (banco) => (await banco.paginaDeVenda.findUnique({ where: { id: 1 }, select: { noAr: true, whatsapp: true } })) ?? { noAr: false, whatsapp: "" };

// VEN-01 e 02: null quando não pode ver.
export async function abrirPagina(banco, conta, de) {
  const p = await lerPagina(banco);
  if (!p.noAr && !(conta && (await daEquipe(banco, conta)))) return null;
  const [planos, regra, legal] = await Promise.all([banco.plano.findMany({ where: { arquivadoEm: null, reservadoId: null }, select: { id: true, nome: true, centavos: true, tvs: true, professores: true }, orderBy: [{ centavos: "asc" }, { nome: "asc" }] }), lerRegra(banco), legalNoAr(banco)]);
  const indicadaPor = (await quemIndicou(banco, de))?.nome ?? null;
  return { ...p, indicadaPor, planos, dias: indicadaPor ? regra.diasIndicada : regra.dias, politica: !!legal };
}
export async function salvarPagina(banco, ator, d) {
  if (!(await daEquipe(banco, ator))) return SO_EQUIPE;
  const whatsapp = lerTelefone(d.whatsapp), noAr = d.noAr === true;
  if (whatsapp === null) return { erro: "Confira o WhatsApp: DDD e número, como (11) 99999-8888." };
  if (noAr && !(await banco.plano.count({ where: { arquivadoEm: null, reservadoId: null } }))) return { erro: "Crie um plano aberto a todas antes de colocar a página no ar." };
  await banco.paginaDeVenda.upsert({ where: { id: 1 }, create: { id: 1, noAr, whatsapp }, update: { noAr, whatsapp } });
  return { ok: true };
}
// VEN-03. Aberto a todos. `apelido` é o campo escondido, que só robô preenche.
export async function pedirTeste(banco, d, { agora = new Date() } = {}) {
  if (!(await lerPagina(banco)).noAr) return { erro: "Este formulário não está mais disponível." };
  if (texto(d?.apelido)) return { ok: true };
  const academia = limparNome(d?.academia), nome = limparNome(d?.nome), telefone = lerTelefone(d?.telefone);
  if (!academia || academia.length > 60) return { erro: "Escreva o nome da academia, com até 60 letras." };
  if (!nome || nome.length > 80) return { erro: "Escreva o seu nome." };
  if (!telefone) return { erro: "Confira o WhatsApp: DDD e número, como (11) 99999-8888." };
  const indicadaPorId = (await quemIndicou(banco, d?.de))?.id ?? null; // IND-01
  return banco.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(27)`;
    const ja = await tx.pedidoDeTeste.findFirst({ where: { telefone, respondidoEm: null } });
    if (ja) { if (indicadaPorId && !ja.indicadaPorId) await tx.pedidoDeTeste.update({ where: { id: ja.id }, data: { indicadaPorId } }); return { ok: true }; }
    if ((await tx.pedidoDeTeste.count({ where: { criadoEm: { gt: new Date(agora.getTime() - DIA) } } })) >= POR_DIA) return { erro: "Recebemos pedidos demais hoje. Tente amanhã." };
    await tx.pedidoDeTeste.create({ data: { academia, nome, telefone, indicadaPorId, criadoEm: agora } });
    return { ok: true, novo: academia };
  });
}
export const contarPedidosDeTeste = (banco, ator) => (ator.equipe ? banco.pedidoDeTeste.count({ where: { respondidoEm: null } }) : 0);
export async function lerVendas(banco, ator) {
  if (!(await daEquipe(banco, ator))) return null;
  return { pagina: await lerPagina(banco), pedidos: await banco.pedidoDeTeste.findMany({ include: { indicadaPor: { select: { nome: true } } }, orderBy: { criadoEm: "desc" }, take: 200 }) };
}
// VEN-04
export async function mudarPedido(banco, ator, { id, acao }, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return SO_EQUIPE;
  const p = await banco.pedidoDeTeste.findUnique({ where: { id: texto(id) } });
  if (!p) return { erro: "Este pedido não está mais na lista. Atualize a página." };
  if (acao === "apagar") { await banco.pedidoDeTeste.deleteMany({ where: { id: p.id } }); return { ok: true }; }
  if (acao === "abrir" && p.respondidoEm) return { erro: "Este pedido já foi respondido." };
  const r = acao === "abrir" ? await abrirAcademia(banco, ator, { nome: p.academia, contato: `+${p.telefone}`, indicadaPor: p.indicadaPorId ?? undefined }, { agora }) : { ok: true };
  if (!r.erro) await banco.pedidoDeTeste.updateMany({ where: { id: p.id }, data: { respondidoEm: acao === "voltar" ? null : agora } });
  return r;
}

// VEN-05 e 06
export async function lerPainel(banco, ator, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return null;
  await emDia(banco, {}, agora);
  const hoje = noFuso(agora, "America/Sao_Paulo").data, mes = hoje.slice(0, 7), regra = await lerRegra(banco);
  const [academias, mensalidades, atrasado] = await Promise.all([
    banco.academia.findMany({ select: { id: true, nome: true, contato: true, criadaEm: true, planoId: true, testeAte: true, testeDias: true, testeEm: true, contratouEm: true, plano: { select: { centavos: true } }, tvs: { select: { vistaEm: true }, orderBy: { vistaEm: "desc" }, take: 1 }, aulas: { select: { comecaEm: true }, orderBy: { comecaEm: "desc" }, take: 1 }, treinos: { select: { mudadoEm: true }, orderBy: { mudadoEm: "desc" }, take: 1 } }, orderBy: { nome: "asc" } }),
    banco.mensalidade.findMany({ where: { OR: [{ mes }, { pagaEm: { gte: new Date(`${mes}-01T03:00:00Z`) } }] }, select: { mes: true, centavos: true, pagaEm: true } }),
    banco.mensalidade.aggregate({ where: { pagaEm: null, venceEm: { lt: hoje } }, _sum: { centavos: true }, _count: true }),
  ]);
  const l = academias.map((a) => ({ ...a, situacao: situacaoDe(a, hoje, regra).tipo, espera: !a.planoId && !!a.testeDias, uso: Math.max(...[a.tvs[0]?.vistaEm, a.aulas[0]?.comecaEm, a.treinos[0]?.mudadoEm, a.criadaEm].map((d) => d?.getTime() ?? 0)) }));
  const conta = (f) => l.filter(f).length, pagantes = l.filter((a) => a.situacao === "plano");
  // Teste encerrado: virou plano ou passou da data.
  const testados = l.filter((a) => a.testeEm), viraram = testados.filter((a) => a.contratouEm >= a.testeEm && a.contratouEm).length;
  return {
    porMes: pagantes.reduce((s, a) => s + a.plano.centavos, 0), pagantes: pagantes.length,
    recebido: mensalidades.filter((m) => m.pagaEm && noFuso(m.pagaEm, "America/Sao_Paulo").data.startsWith(mes)).reduce((s, m) => s + m.centavos, 0),
    atrasado: { centavos: atrasado._sum.centavos ?? 0, quantas: atrasado._count },
    testes: conta((a) => a.situacao === "teste" && !a.espera), esperando: conta((a) => a.situacao === "teste" && a.espera), acabaram: conta((a) => a.situacao === "acabou"), pausadas: conta((a) => a.situacao === "pausada"), isentas: conta((a) => a.situacao === "isenta"),
    viraram, encerrados: viraram + testados.filter((a) => !a.contratouEm && ["acabou", "pausada"].includes(a.situacao)).length,
    paradas: l.filter((a) => a.situacao !== "pausada" && a.uso < agora.getTime() - PARADA * DIA).sort((a, b) => a.uso - b.uso).map((a) => ({ id: a.id, nome: a.nome, contato: a.contato, situacao: a.situacao, dias: Math.floor((agora.getTime() - a.uso) / DIA) })),
  };
}
export const limparPedidos = (banco, agora) => banco.pedidoDeTeste.deleteMany({ where: { respondidoEm: { lt: new Date(agora.getTime() - 180 * DIA) } } });
