// Treinos por dia (spec 14).
import { bate, dataCurta, diaDaData, ehData, faixa, noFuso } from "../horario.js";
import { feriadosEntre } from "../feriados.js";
import { SO_GESTAO } from "./contas.js";
import { NAO_ACHOU, travarTreino } from "./envios.js";
import { acessoNa } from "./unidades.js";
import { fusoDa } from "./noar.js";

const texto = (v) => (typeof v === "string" ? v : "");
const mais = (data, n) => new Date(Date.parse(`${data}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const GESTAO_MUDA = "Este treino está na programação das TVs nesse dia. Peça para a gestão mudar.";

async function mudar(banco, ator, agora, fazer, opcoes) {
  return banco.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Academia" WHERE id = ${ator.academiaId} FOR UPDATE`;
    const gestao = (await acessoNa(tx, ator.id, ator.academiaId))?.papel === "GESTAO";
    return fazer(tx, { gestao, hoje: noFuso(agora, await fusoDa(tx, ator.academiaId)).data });
  }, opcoes);
}
const erroData = (data, hoje) => (!ehData(data) ? "Escolha a data." : data < hoje ? "Essa data já passou." : data > mais(hoje, 730) ? "Escolha uma data de até 2 anos à frente." : null);

// `mes`: AAAA-MM. Semanas inteiras, de segunda a domingo.
export async function lerMes(banco, ator, mes) {
  const primeiro = `${mes}-01`, ultimo = mais(`${mais(primeiro, 31).slice(0, 7)}-01`, -1);
  const de = mais(primeiro, -diaDaData(primeiro)), ate = mais(ultimo, 6 - diaDaData(ultimo));
  const treino = { academiaId: ator.academiaId, arquivadoEm: null };
  const [dias, horarios, feriados] = await Promise.all([
    banco.diaDeTreino.findMany({ where: { data: { gte: de, lte: ate }, treino }, include: { treino: { select: { nome: true, pdfResumo: true } } } }),
    banco.horario.findMany({ where: { data: { gte: de, lte: ate }, treinoId: { not: null }, tv: { academiaId: ator.academiaId } }, include: { tv: { select: { nome: true } } }, orderBy: { ini: "asc" } }),
    banco.feriado.findMany({ where: { academiaId: ator.academiaId, data: { gte: de, lte: ate } }, select: { data: true, mudancas: true } }),
  ]);
  const livre = new Map(feriados.map((f) => [f.data, f.mudancas.length]));
  const nacionais = new Map(feriadosEntre(de, ate).map((f) => [f.data, f])); // CAL-12
  const l = [];
  for (let data = de; data <= ate; data = mais(data, 1)) {
    l.push({ data, fora: data.slice(0, 7) !== mes, feriado: livre.has(data), nacional: nacionais.get(data) ?? null, mudou: livre.get(data) ?? 0, treinos: dias.filter((d) => d.data === data).map((d) => ({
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
  const novo = await tx.envio.create({ data: { treinoId: id, nome: naTV, modalidade: e.modalidade, blocos: e.blocos, duasTelas: e.duasTelas, umBloco: e.umBloco, em: e.em, porId: e.porId } });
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

// ---- Feriado (CAL-09 a 12) ----
export const feriadosMarcados = async (banco, ator, de) => (await banco.feriado.findMany({ where: { academiaId: ator.academiaId, data: { gte: de } }, select: { data: true }, orderBy: { data: "asc" } })).map((f) => f.data);

// `mudancas`: [{ treino, de, para }]. Todas de uma vez: no meio do caminho, dois treinos dividem o dia.
async function mudarVarios(tx, ator, mudancas, nomes) {
  const chave = (t, d) => `${t}|${d}`, destino = new Map(mudancas.map((m) => [chave(m.treino, m.de), m.para]));
  const datas = [...new Set(mudancas.flatMap((m) => [m.de, m.para]))];
  const horarios = await tx.horario.findMany({ where: { data: { in: datas }, tv: { academiaId: ator.academiaId } }, include: { tv: { select: { nome: true } } } });
  const depois = horarios.map((h) => { const para = destino.get(chave(h.treinoId, h.data)); return { ...h, vai: !!para, data: para ?? h.data }; });
  for (const h of depois.filter((x) => x.vai)) {
    const o = depois.find((x) => x.id !== h.id && x.tvId === h.tvId && x.data === h.data && bate(x, h));
    if (o) return { erro: `A TV ${h.tv.nome} já tem um horário das ${faixa(o)} em ${dataCurta(h.data)}. Mude em Programação antes.` };
  }
  return { fazer: async () => {
    await tx.diaDeTreino.deleteMany({ where: { OR: mudancas.map((m) => ({ treinoId: m.treino, data: m.de })) } });
    await tx.diaDeTreino.createMany({ data: mudancas.map((m) => ({ treinoId: m.treino, data: m.para })) });
    for (const data of datas) {
      const ids = depois.filter((h) => h.vai && h.data === data).map((h) => h.id);
      if (ids.length) await tx.horario.updateMany({ where: { id: { in: ids } }, data: { data } });
    }
    // Um treino em vários dias muda de nome uma vez só.
    const feitos = new Set();
    for (const m of mudancas) {
      const nome = nomes.get(m.treino);
      if (!feitos.has(m.treino) && nomeNaData(nome, m.de, m.para) !== nome) { feitos.add(m.treino); await renomear(tx, ator, m.treino, m.de, m.para); }
    }
  } };
}
const DEMORA = { timeout: 30_000 };
const diasCom = (tx, ator, de) => tx.diaDeTreino.findMany({ where: { data: { gte: de }, treino: { academiaId: ator.academiaId, arquivadoEm: null } }, include: { treino: { select: { nome: true } } }, orderBy: { data: "asc" } });
const nomesDe = (dias) => new Map(dias.map((d) => [d.treinoId, d.treino.nome]));

// Cada treino vai para o próximo dia de treino, até achar um dia vazio. Sem `certo`, só conta o que vai mudar.
export function marcarFeriado(banco, ator, { data, certo }, { agora = new Date() } = {}) {
  return mudar(banco, ator, agora, async (tx, { gestao, hoje }) => {
    if (!gestao) return { erro: SO_GESTAO };
    const erro = erroData(data, hoje);
    if (erro) return { erro };
    const livres = new Set((await tx.feriado.findMany({ where: { academiaId: ator.academiaId } })).map((f) => f.data));
    if (livres.has(data)) return { erro: "Esse dia já está marcado como feriado." };
    const dias = await diasCom(tx, ator, mais(data, -28)), ocupadas = new Set(dias.map((d) => d.data)), passos = new Map();
    if (ocupadas.has(data)) {
      // Dia de treino é o dia da semana que se repete: um sábado especial não conta.
      const vezes = Array(7).fill(0);
      for (const d of ocupadas) vezes[diaDaData(d)]++;
      const max = Math.max(...vezes), treina = vezes.map((n, i) => (i > 4 ? n * 2 > max : n * 3 >= max));
      for (let de = data, para; ; de = para) {
        for (para = mais(de, 1); !treina[diaDaData(para)] || livres.has(para);) para = mais(para, 1);
        passos.set(de, para);
        if (!ocupadas.has(para)) break;
      }
    }
    const mudancas = dias.filter((d) => passos.has(d.data)).map((d) => ({ treino: d.treinoId, de: d.data, para: passos.get(d.data) }));
    const r = mudancas.length ? await mudarVarios(tx, ator, mudancas, nomesDe(dias)) : { fazer: async () => {} };
    if (r.erro) return r;
    const resumo = { treinos: mudancas.length, volta: passos.get(data) ?? null, ate: [...passos.values()].at(-1) ?? null };
    if (certo !== true) return { previsto: resumo };
    await r.fazer();
    await tx.feriado.create({ data: { academiaId: ator.academiaId, data, mudancas } });
    return { ok: true, feriado: data, ...resumo };
  }, DEMORA);
}

export function desmarcarFeriado(banco, ator, { data, trazer }, { agora = new Date() } = {}) {
  return mudar(banco, ator, agora, async (tx, { gestao, hoje }) => {
    if (!gestao) return { erro: SO_GESTAO };
    if (texto(data) < hoje) return { erro: "Um dia que já passou não muda." };
    const onde = { academiaId_data: { academiaId: ator.academiaId, data } }, f = await tx.feriado.findUnique({ where: onde });
    if (!f) return { erro: "Esse dia não está mais como feriado. Atualize a página." };
    const mudancas = trazer === true ? f.mudancas.map((m) => ({ treino: m.treino, de: m.para, para: m.de })) : [];
    if (mudancas.length) {
      const dias = await diasCom(tx, ator, data), tem = new Set(dias.map((d) => `${d.treinoId}|${d.data}`)), saem = new Set(mudancas.map((m) => `${m.treino}|${m.de}`));
      const mudou = (m) => { const volta = `${m.treino}|${m.para}`; return !tem.has(`${m.treino}|${m.de}`) || (tem.has(volta) && !saem.has(volta)); };
      if (mudancas.some(mudou)) return { erro: "O calendário mudou depois desse feriado, e os treinos não voltam sozinhos. Use Só desmarcar e mude os dias à mão." };
      const r = await mudarVarios(tx, ator, mudancas, nomesDe(dias));
      if (r.erro) return r;
      await r.fazer();
    }
    await tx.feriado.delete({ where: onde });
    return { ok: true, desmarcou: data, treinos: mudancas.length };
  }, DEMORA);
}

// CAL-13: o próximo feriado nacional em até 7 dias que a gestão ainda não resolveu.
export async function feriadoPerto(banco, ator, hoje) {
  const l = feriadosEntre(hoje, mais(hoje, 7));
  if (!l.length || ator.papel !== "GESTAO") return null;
  const [marcados, { abreEm }] = await Promise.all([feriadosMarcados(banco, ator, hoje), banco.academia.findUnique({ where: { id: ator.academiaId }, select: { abreEm: true } })]);
  return l.find((f) => !marcados.includes(f.data) && !abreEm.includes(f.data)) ?? null;
}
export function abrirNoFeriado(banco, ator, { data }, { agora = new Date() } = {}) {
  return mudar(banco, ator, agora, async (tx, { gestao, hoje }) => {
    if (!gestao) return { erro: SO_GESTAO };
    const erro = erroData(data, hoje);
    if (erro) return { erro };
    if (!feriadosEntre(data, data).length) return { erro: "Esse dia não é feriado nacional." };
    const { abreEm } = await tx.academia.findUnique({ where: { id: ator.academiaId }, select: { abreEm: true } });
    await tx.academia.update({ where: { id: ator.academiaId }, data: { abreEm: [...new Set([...abreEm.filter((d) => d >= hoje), data])] } });
    return { ok: true, abre: data };
  });
}
