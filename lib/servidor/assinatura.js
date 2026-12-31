// Cartão automático da academia (PAG-08 a 11), pela API de assinaturas do Mercado Pago.
// O número do cartão fica só lá. Aqui, o que vale é sempre a consulta, nunca um aviso.
import { noFuso } from "../horario.js";
import { primeiroMes, somaDias, venceEm } from "../cobranca.js";
import { emDia } from "./cobranca.js";
import { travarGestao } from "./contas.js";
import { endereco } from "./correio.js";
import { anotar } from "./erros.js";
import { chamar, chaveDe, EQUIPE, urlDoMP, VOLTOU } from "./pagamento.js";
import { erroEmail, limparEmail } from "./validacao.js";

const FORA = { erro: "O Mercado Pago não respondeu. Tente de novo em instantes." };
const SEM_CONTA = { erro: "O cartão automático está desligado agora. Fale com a equipe do Treino na TV." };
const emCentavos = (v) => Math.round(Number(v) * 100);
const depoisDe = (mes) => somaDias(`${mes}-28`, 7).slice(0, 7);
// Ligado e sem falha. Com `qualquer`, conta também o que falhou, pausou ou espera a pessoa terminar.
export const noCartao = async (banco, academiaId, { qualquer = false } = {}) => !!(await banco.assinatura.count({ where: { academiaId, ...(qualquer ? { situacao: { not: "cancelled" } } : { situacao: "authorized", falhou: false }) } }));

// Um pedido por academia de cada vez: dois cliques não podem criar dois cartões.
export const umPorVez = (banco, academiaId, fazer) => banco.$transaction(async (tx) => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(21, hashtext(${academiaId}))`;
  return fazer(tx);
}, { timeout: 60_000, maxWait: 10_000 });

// A primeira cobrança que ainda não foi paga, a partir de amanhã.
export async function proxima(tx, a, hoje) {
  let mes = primeiroMes(hoje, a.venceDia);
  if (a.cobraDesde > mes) mes = a.cobraDesde;
  for (;;) {
    const m = await tx.mensalidade.findUnique({ where: { academiaId_mes: { academiaId: a.id, mes } } });
    if (!m?.pagaEm) return { mes, dia: venceEm(mes, a.venceDia), centavos: m?.centavos ?? a.plano.centavos };
    mes = depoisDe(mes);
  }
}

// PAG-08: devolve a página do Mercado Pago, onde a pessoa põe o cartão.
export async function assinar(banco, ator, d, { agora = new Date() } = {}) {
  const pode = await travarGestao(banco, ator, async () => ({ ok: true })), email = limparEmail(d.email), erro = erroEmail(email);
  if (pode.erro || erro) return { erro: pode.erro ?? erro };
  const chave = await chaveDe(banco, EQUIPE);
  if (!chave) return SEM_CONTA;
  try {
    return await umPorVez(banco, ator.academiaId, async (tx) => {
      const a = await tx.academia.findUnique({ where: { id: ator.academiaId }, include: { plano: true, assinatura: true } });
      if (!a.plano || a.plano.centavos <= 0) return { erro: "Escolha um plano antes de ligar o cartão." };
      const p = await proxima(tx, a, noFuso(agora, a.fuso).data), s = a.assinatura;
      if (s && s.situacao !== "cancelled") {
        const v = await chamar(chave, `/preapproval/${s.mpId}`);
        if (v && v.status !== "cancelled") {
          if (v.status !== "pending") { await tx.assinatura.update({ where: { academiaId: a.id }, data: { situacao: v.status } }); return { erro: "O cartão automático já está ligado. Atualize a página." }; }
          if (s.email === email && s.centavos === p.centavos && new Date(v.auto_recurring?.start_date) > agora) return { ok: true, url: s.url };
          await chamar(chave, `/preapproval/${s.mpId}`, { status: "cancelled" }, "PUT"); // o link velho não pode virar um segundo cartão
        }
      }
      const base = endereco();
      const r = await chamar(chave, "/preapproval", {
        reason: `Treino na TV, plano ${a.plano.nome}`.slice(0, 60), external_reference: `a-${a.id}`, payer_email: email, status: "pending",
        back_url: `${base.startsWith("https://") ? base : "https://www.mercadopago.com.br"}/sistema/plano?cartao=1`,
        auto_recurring: { frequency: 1, frequency_type: "months", start_date: `${p.dia}T12:00:00.000Z`, transaction_amount: p.centavos / 100, currency_id: "BRL" },
      });
      const url = urlDoMP(r?.init_point);
      if (!url || !r.id) return FORA;
      const dados = { mpId: String(r.id), email, situacao: "pending", centavos: p.centavos, falhou: false, url, criadaEm: agora };
      await tx.assinatura.upsert({ where: { academiaId: a.id }, create: { academiaId: a.id, ...dados }, update: dados });
      return { ok: true, url };
    });
  } catch (e) {
    await anotar("cartão automático", e, { banco });
    return e.status === 400 ? { erro: "O Mercado Pago não aceitou. Confira o e-mail da sua conta de lá." } : FORA;
  }
}

// PAG-11. Só responde ok quando o Mercado Pago confirma.
export async function cancelarAssinatura(banco, academiaId) {
  if (!(await noCartao(banco, academiaId, { qualquer: true }))) return { ok: true };
  const chave = await chaveDe(banco, EQUIPE);
  if (!chave) return { erro: "A conta do Mercado Pago está desligada, e o cartão não pôde ser cancelado. Cancele direto no Mercado Pago ou ligue a conta de novo." };
  try {
    return await umPorVez(banco, academiaId, async (tx) => {
      const s = await tx.assinatura.findUnique({ where: { academiaId } });
      const v = await chamar(chave, `/preapproval/${s.mpId}`);
      if (v && v.status !== "cancelled" && (await chamar(chave, `/preapproval/${s.mpId}`, { status: "cancelled" }, "PUT"))?.status !== "cancelled") return FORA;
      await tx.assinatura.update({ where: { academiaId }, data: { situacao: "cancelled", falhou: false } });
      return { ok: true };
    });
  } catch (e) { await anotar("cartão automático", e, { banco }); return FORA; }
}
export async function desligarCartao(banco, ator) {
  const pode = await travarGestao(banco, ator, async () => ({ ok: true }));
  return pode.erro ? pode : cancelarAssinatura(banco, ator.academiaId);
}

async function lerCobrancasDoCartao(chave, mpId) {
  const pagina = (offset) => chamar(chave, `/authorized_payments/search?${new URLSearchParams({ preapproval_id: mpId, limit: "15", offset: String(offset) })}`);
  const um = await pagina(0), total = um?.paging?.total ?? 0, l = [...(um?.results ?? []), ...(total > 15 ? (await pagina(total - 15))?.results ?? [] : [])];
  return [...new Map(l.filter((c) => c.preapproval_id === mpId).map((c) => [String(c.id), c])).values()].sort((a, b) => new Date(a.debit_date) - new Date(b.debit_date));
}
async function aplicar(tx, chave, a, c, agora) {
  const id = String(c.payment?.id ?? "");
  if (!/^\d{1,20}$/.test(id)) return;
  const ja = await tx.mensalidade.findFirst({ where: { academiaId: a.id, pagamento: id } });
  if (ja) {
    if (VOLTOU.includes(c.payment.status)) await tx.mensalidade.update({ where: { id: ja.id }, data: { pagamento: null, ...(ja.forma === "online" && { pagaEm: null, forma: null }) } });
    return;
  }
  if (c.payment.status !== "approved") return;
  const p = await chamar(chave, `/v1/payments/${id}`);
  if (p?.status !== "approved" || p.currency_id !== "BRL") return;
  const doMes = await tx.mensalidade.findUnique({ where: { academiaId_mes: { academiaId: a.id, mes: noFuso(new Date(c.debit_date), a.fuso).data.slice(0, 7) } } });
  // Paga por fora no mesmo mês: guarda o número, e a tela da equipe avisa que pagou duas vezes.
  if (doMes?.pagaEm && !doMes.pagamento) { await tx.mensalidade.update({ where: { id: doMes.id }, data: { pagamento: id } }); return; }
  const m = doMes && !doMes.pagaEm ? doMes : await tx.mensalidade.findFirst({ where: { academiaId: a.id, pagaEm: null }, orderBy: { mes: "asc" } });
  if (!m || emCentavos(Number(p.transaction_amount) - Number(p.transaction_amount_refunded ?? 0)) < m.centavos) { await anotar("cartão automático", "Pagamento sem mensalidade do mesmo valor. Confira no Mercado Pago.", { banco: tx }); return; }
  await tx.mensalidade.update({ where: { id: m.id }, data: { pagaEm: agora, forma: "online", pagamento: id } });
}
// PAG-09 e 10. Falha de rede sobe como erro.
export async function conferirCartao(banco, academiaId, { agora = new Date() } = {}) {
  const chave = await chaveDe(banco, EQUIPE);
  if (!chave || !(await noCartao(banco, academiaId, { qualquer: true }))) return { ok: true };
  await emDia(banco, { id: academiaId }, agora);
  return umPorVez(banco, academiaId, async (tx) => {
    const a = await tx.academia.findUnique({ where: { id: academiaId }, include: { plano: true, assinatura: true } }), s = a.assinatura;
    const v = await chamar(chave, `/preapproval/${s.mpId}`);
    if (v && v.external_reference !== `a-${academiaId}`) throw new Error("O Mercado Pago devolveu outra assinatura.");
    const l = v ? await lerCobrancasDoCartao(chave, s.mpId) : [];
    for (const c of l) await aplicar(tx, chave, a, c, agora);
    const data = { situacao: v?.status ?? "cancelled", falhou: v?.status === "authorized" && ["rejected", "cancelled"].includes(l.filter((c) => c.payment?.id).at(-1)?.payment.status) };
    if (data.situacao === "authorized" && a.plano) {
      const { centavos } = await proxima(tx, a, noFuso(agora, a.fuso).data);
      if (centavos > 0 && emCentavos(v.auto_recurring?.transaction_amount) !== centavos) await chamar(chave, `/preapproval/${s.mpId}`, { auto_recurring: { transaction_amount: centavos / 100, currency_id: "BRL" } }, "PUT");
      data.centavos = centavos;
    }
    await tx.assinatura.update({ where: { academiaId }, data });
    return { ok: true };
  });
}
// Todo dia, pela rotina.
export async function conferirCartoes(banco, { agora = new Date() } = {}) {
  for (const { academiaId } of await banco.assinatura.findMany({ where: { situacao: { not: "cancelled" } }, select: { academiaId: true } })) {
    try { await conferirCartao(banco, academiaId, { agora }); } catch (e) { await anotar("cartão automático", e, { banco }); }
  }
}
