// Treinos por dia (spec 14).
import { bate, dataCurta, diaDaData, ehData, faixa, noFuso } from "../horario.js";
import { NAO_ACHOU, travarTreino } from "./envios.js";
import { fusoDa } from "./noar.js";

const texto = (v) => (typeof v === "string" ? v : "");
const mais = (data, n) => new Date(Date.parse(`${data}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const GESTAO_MUDA = "Este treino está na programação das TVs nesse dia. Peça para a gestão mudar.";

async function mudar(banco, ator, agora, fazer) {
  return banco.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Academia" WHERE id = ${ator.academiaId} FOR UPDATE`;
    const gestao = (await tx.conta.findUnique({ where: { id: ator.id } }))?.papel === "GESTAO";
    return fazer(tx, { gestao, hoje: noFuso(agora, await fusoDa(tx, ator.academiaId)).data });
  });
}
const erroData = (data, hoje) => (!ehData(data) ? "Escolha a data." : data < hoje ? "Essa data já passou." : data > mais(hoje, 730) ? "Escolha uma data de até 2 anos à frente." : null);

// `mes`: AAAA-MM. Semanas inteiras, de segunda a domingo.
export async function lerMes(banco, ator, mes) {
  const primeiro = `${mes}-01`, ultimo = mais(`${mais(primeiro, 31).slice(0, 7)}-01`, -1);
  const de = mais(primeiro, -diaDaData(primeiro)), ate = mais(ultimo, 6 - diaDaData(ultimo));
  const treino = { academiaId: ator.academiaId, arquivadoEm: null };
  const [dias, horarios] = await Promise.all([
    banco.diaDeTreino.findMany({ where: { data: { gte: de, lte: ate }, treino }, include: { treino: { select: { nome: true, pdfResumo: true } } } }),
    banco.horario.findMany({ where: { data: { gte: de, lte: ate }, treinoId: { not: null }, tv: { academiaId: ator.academiaId } }, include: { tv: { select: { nome: true } } }, orderBy: { ini: "asc" } }),
  ]);
  const l = [];
  for (let data = de; data <= ate; data = mais(data, 1)) {
    l.push({ data, fora: data.slice(0, 7) !== mes, treinos: dias.filter((d) => d.data === data).map((d) => ({
      id: d.treinoId, nome: d.treino.nome.trim() || "Sem nome", conferir: !!d.treino.pdfResumo,
      tvs: horarios.filter((h) => h.data === data && h.treinoId === d.treinoId).map((h) => `${h.tv.nome}, ${faixa(h)}`),
    })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")) });
  }
  return l;
}

// CAL-07
export function nomeNaData(nome, de, para) {
  const curta = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;
  if (nome === dataCurta(de)) return dataCurta(para);
  return nome.endsWith(` · ${curta(de)}`) ? nome.slice(0, -5) + curta(para) : nome;
}
async function renomear(tx, ator, id, de, para) {
  const t = await travarTreino(tx, ator, id);
  const nome = nomeNaData(t.nome, de, para);
  if (nome !== t.nome) await tx.treino.update({ where: { id }, data: { nome, versao: { increment: 1 } } });
  // A TV mostra a versão enviada: a nova é igual, só com a outra data.
  const e = t.envioAtual, naTV = e && nomeNaData(e.nome, de, para);
  if (!e || naTV === e.nome) return;
  const novo = await tx.envio.create({ data: { treinoId: id, nome: naTV, modalidade: e.modalidade, blocos: e.blocos, duasTelas: e.duasTelas, em: e.em, porId: e.porId } });
  await tx.treino.update({ where: { id }, data: { envioAtualId: novo.id } });
}

// CAL-02 a 05. Com o outro dia ocupado, devolve `ocupado` até vir `modo`: "trocar" ou "juntar".
export function moverDia(banco, ator, { treino, de, para, modo }, { agora = new Date() } = {}) {
  return mudar(banco, ator, agora, async (tx, { gestao, hoje }) => {
    const erro = erroData(para, hoje);
    if (erro) return { erro };
    if (!ehData(de) || de < hoje) return { erro: "Um dia que já passou não muda." };
    if (de === para) return { erro: "O treino já está nesse dia." };
    const nosDias = await tx.diaDeTreino.findMany({ where: { data: { in: [de, para] }, treino: { academiaId: ator.academiaId, arquivadoEm: null } }, include: { treino: { select: { nome: true } } } });
    const este = nosDias.find((d) => d.data === de && d.treinoId === texto(treino));
    if (!este) return { erro: "Este treino não está mais nesse dia. Atualize a página." };
    const la = nosDias.filter((d) => d.data === para);
    if (la.some((d) => d.treinoId === este.treinoId)) return { erro: "Este treino já está nesse dia também." };
    if (la.length && !["trocar", "juntar"].includes(modo)) return { ocupado: la.map((d) => d.treino.nome) };
    const volta = modo === "trocar" ? la : [];
    if (volta.some((v) => nosDias.some((d) => d.data === de && d.treinoId === v.treinoId))) return { erro: "O treino do outro dia também está neste. Mude um de cada vez." };
    const horarios = await tx.horario.findMany({ where: { data: { in: [de, para] }, tv: { academiaId: ator.academiaId } }, include: { tv: { select: { nome: true } } } });
    const vai = horarios.filter((h) => h.data === de && h.treinoId === este.treinoId), vem = horarios.filter((h) => h.data === para && volta.some((v) => v.treinoId === h.treinoId));
    if (!gestao && vai.length + vem.length) return { erro: GESTAO_MUDA };
    const muda = new Set([...vai, ...vem].map((h) => h.id));
    const depois = horarios.map((h) => (muda.has(h.id) ? { ...h, data: h.data === de ? para : de } : h));
    for (const h of depois.filter((x) => muda.has(x.id))) {
      const o = depois.find((x) => x.id !== h.id && x.tvId === h.tvId && x.data === h.data && bate(x, h));
      if (o) return { erro: `A TV ${h.tv.nome} já tem um horário das ${faixa(o)} em ${dataCurta(h.data)}. Mude em Programação antes.` };
    }
    for (const [lista, a, b] of [[[este], de, para], [volta, para, de]]) for (const d of lista) {
      await tx.diaDeTreino.update({ where: { treinoId_data: { treinoId: d.treinoId, data: a } }, data: { data: b } });
      await renomear(tx, ator, d.treinoId, a, b);
    }
    for (const [l, data] of [[vai, para], [vem, de]]) await tx.horario.updateMany({ where: { id: { in: l.map((h) => h.id) } }, data: { data } });
    return { ok: true, nome: nomeNaData(este.treino.nome, de, para), data: para, trocou: volta.map((v) => nomeNaData(v.treino.nome, para, de)) };
  });
}

// CAL-06
export function porNoDia(banco, ator, { treino, data }, { agora = new Date() } = {}) {
  return mudar(banco, ator, agora, async (tx, { hoje }) => {
    const erro = erroData(data, hoje);
    if (erro) return { erro };
    const t = await travarTreino(tx, ator, treino);
    if (!t || t.arquivadoEm) return { erro: texto(treino) ? NAO_ACHOU : "Escolha o treino." };
    const { count } = await tx.diaDeTreino.createMany({ data: [{ treinoId: t.id, data }], skipDuplicates: true });
    return count ? { ok: true, nome: t.nome, data } : { erro: "O treino já está nesse dia." };
  });
}
export function tirarDoDia(banco, ator, { treino, data }, { agora = new Date() } = {}) {
  return mudar(banco, ator, agora, async (tx, { gestao, hoje }) => {
    if (texto(data) < hoje) return { erro: "Um dia que já passou não muda." };
    const d = await tx.diaDeTreino.findFirst({ where: { treinoId: texto(treino), data: texto(data), treino: { academiaId: ator.academiaId } }, include: { treino: { select: { nome: true } } } });
    if (!d) return { erro: "Este treino não está mais nesse dia. Atualize a página." };
    const horarios = { treinoId: d.treinoId, data: d.data };
    if (!gestao && await tx.horario.count({ where: horarios })) return { erro: GESTAO_MUDA };
    await tx.horario.deleteMany({ where: horarios });
    await tx.diaDeTreino.delete({ where: { treinoId_data: horarios } });
    return { ok: true, nome: d.treino.nome, data: d.data, tirou: true };
  });
}
