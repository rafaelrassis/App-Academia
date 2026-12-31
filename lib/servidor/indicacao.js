// Indicação com um mês grátis (spec 29).
import { noFuso } from "../horario.js";
import { cancelarAssinatura, conferirCartao, noCartao, proxima, umPorVez } from "./assinatura.js";
import { avisarGestao, mandar } from "./celular.js";
import { emDia } from "./cobranca.js";
import { travarGestao } from "./contas.js";
import { endereco } from "./correio.js";
import { anotar } from "./erros.js";

const texto = (v) => (typeof v === "string" ? v : "");
export const GRATIS = "indicacao"; // a `forma` da mensalidade que saiu de graça
// IND-02: ganhou quando a indicada pagou de verdade. Conta feita na hora: se o pagamento volta antes do uso, o mês também volta.
const PAGOU = { mensalidades: { some: { pagaEm: { not: null }, centavos: { gt: 0 } } } };
const GANHOU = { indicacaoUsadaEm: null, ...PAGOU };

// IND-01: quem é o dono do link, ou null.
export const quemIndicou = (banco, codigo) => (/^[0-9a-f]{16}$/.test(texto(codigo)) ? banco.academia.findUnique({ where: { publico: codigo }, select: { id: true, nome: true } }) : null);

// IND-03. Chamado por emDia. Com cartão ligado, espera: o Mercado Pago não sabe pular um mês.
export async function usarIndicacoes(banco, ids, agora) {
  if (!ids.length) return;
  for (const g of await banco.academia.findMany({ where: { ...GANHOU, indicadaPorId: { in: ids } }, select: { id: true, indicadaPorId: true }, orderBy: [{ criadaEm: "asc" }, { id: "asc" }] })) {
    const academiaId = g.indicadaPorId;
    if (await noCartao(banco, academiaId, { qualquer: true })) continue;
    await umPorVez(banco, academiaId, async (tx) => {
      if (await noCartao(tx, academiaId, { qualquer: true })) return;
      const m = await tx.mensalidade.findFirst({ where: { academiaId, pagaEm: null, centavos: { gt: 0 } }, orderBy: { mes: "asc" } });
      if (!m || !(await tx.academia.updateMany({ where: { id: g.id, indicadaPorId: academiaId, ...GANHOU }, data: { indicacaoUsadaEm: agora } })).count) return;
      // Um pagamento que chegou neste instante desfaz tudo, e o mês fica guardado.
      if (!(await tx.mensalidade.updateMany({ where: { id: m.id, pagaEm: null }, data: { pagaEm: agora, forma: GRATIS, centavos: 0 } })).count) throw new Error("A mensalidade foi paga enquanto o mês grátis era usado.");
    }).catch((e) => anotar("indicação", e, { banco }));
  }
}

// O que a gestão vê em Plano e cobrança.
export async function lerIndicacao(banco, a) {
  const [pagina, indicadas, guardados, usados] = await Promise.all([
    banco.paginaDeVenda.findUnique({ where: { id: 1 }, select: { noAr: true } }), banco.academia.count({ where: { indicadaPorId: a.id } }),
    contarGuardados(banco, a.id), banco.academia.count({ where: { indicadaPorId: a.id, indicacaoUsadaEm: { not: null } } }),
  ]);
  return { link: pagina?.noAr && (a.planoId || a.testeAte) ? `${endereco()}/planos?de=${a.publico}` : null, indicadas, guardados, usados };
}
const contarGuardados = (banco, id) => banco.academia.count({ where: { ...GANHOU, indicadaPorId: id } });
// Para o Início: o que espera ser usado, e se ganhou um mês há pouco (IND-07).
export async function novidadeDeIndicacao(banco, ator, { agora = new Date() } = {}) {
  if (ator.papel !== "GESTAO") return { guardados: 0, ganhou: false };
  const [guardados, recentes] = await Promise.all([ator.academia.planoId ? contarGuardados(banco, ator.academiaId) : 0, banco.academia.count({ where: { ...PAGOU, indicadaPorId: ator.academiaId, indicacaoAvisadaEm: { gt: new Date(agora.getTime() - 7 * 86_400_000) } } })]);
  return { guardados, ganhou: recentes > 0 };
}
// IND-07. Uma vez por indicada, uma vez por dia: um "Marcar como paga" desfeito na hora não vira aviso.
export async function avisarIndicacoes(banco, { agora = new Date(), enviar = mandar } = {}) {
  let n = 0;
  for (const g of await banco.academia.findMany({ where: { ...PAGOU, indicacaoAvisadaEm: null, indicadaPorId: { not: null } }, select: { id: true, indicadaPorId: true }, take: 200 })) {
    if (!(await banco.academia.updateMany({ where: { id: g.id, indicacaoAvisadaEm: null }, data: { indicacaoAvisadaEm: agora } })).count) continue;
    n += await avisarGestao(banco, g.indicadaPorId, { titulo: "Você ganhou um mês grátis", texto: "Uma academia que você indicou assinou. Indique outra e ganhe mais um.", url: "/sistema/plano", ttl: 43200 }, { enviar });
  }
  return n;
}

// IND-04: com o cartão ligado, a gestão desliga e usa o mês na próxima mensalidade.
export async function usarMesGratis(banco, ator, { agora = new Date() } = {}) {
  const pode = await travarGestao(banco, ator, async () => ({ ok: true })), { academiaId } = ator;
  if (pode.erro) return pode;
  if (!(await contarGuardados(banco, academiaId))) return { erro: "Não há mês grátis guardado. Atualize a página." };
  if (!(await noCartao(banco, academiaId, { qualquer: true }))) { await emDia(banco, { id: academiaId }, agora); return { ok: true }; }
  try { await conferirCartao(banco, academiaId, { agora }); } catch (e) { await anotar("indicação", e, { banco }); return { erro: "O Mercado Pago não respondeu. Tente de novo em instantes." }; }
  const a = await banco.academia.findUnique({ where: { id: academiaId }, include: { plano: true } }), hoje = noFuso(agora, a.fuso).data;
  if (!a.plano || a.plano.centavos <= 0) return { erro: "O mês grátis vale quando a academia tem um plano pago." };
  if (await banco.mensalidade.count({ where: { academiaId, pagaEm: null, venceEm: { lte: hoje } } })) return { erro: "Há uma mensalidade vencida ou sendo cobrada no cartão agora. Resolva essa antes e tente de novo." };
  const c = await cancelarAssinatura(banco, academiaId);
  if (c.erro) return c;
  // A próxima pode ainda não existir. Criada agora, ela já sai grátis, e o cartão pode voltar em seguida.
  const p = await proxima(banco, a, hoje);
  await banco.mensalidade.createMany({ data: [{ academiaId, mes: p.mes, venceEm: p.dia, plano: a.plano.nome, centavos: p.centavos }], skipDuplicates: true });
  await usarIndicacoes(banco, [academiaId], agora);
  return { ok: true };
}

// IND-05: a equipe diz quem indicou. Devolve o que gravar, ou o erro.
export async function dadosDeIndicacao(tx, id, valor) {
  const quem = texto(valor) || null;
  const a = id && (await tx.academia.findUnique({ where: { id }, select: { indicadaPorId: true, indicacaoUsadaEm: true } }));
  if (a && a.indicadaPorId === quem) return { data: {} };
  if (a?.indicacaoUsadaEm) return { erro: "O mês grátis desta indicação já foi usado, então ela não muda mais." };
  if (!quem) return { data: { indicadaPorId: null } };
  const q = quem !== id && (await tx.academia.findUnique({ where: { id: quem }, select: { indicadaPorId: true } }));
  if (!q || (id && q.indicadaPorId === id)) return { erro: "Escolha outra academia em Indicada por. Uma não pode indicar a si mesma nem quem a indicou." };
  return { data: { indicadaPorId: quem, indicacaoAvisadaEm: null } };
}
