// Quantas vezes cada anúncio passou (REL-07 e 08). Quem conta é a TV.
import { noFuso } from "../horario.js";

const DIAS = 7, MAX_VEZES = 20_000, MAX_ANUNCIOS = 60;
const outroDia = (data, n) => new Date(Date.parse(`${data}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

// `vistos`: { lote, dias: { "2026-12-30": { [anuncioId]: vezes } } }. Sem resposta, a TV manda o mesmo lote de novo.
export async function contarVistos(banco, tv, vistos, { agora = new Date() } = {}) {
  const { lote, dias } = vistos ?? {};
  if (typeof lote !== "string" || !lote || lote.length > 40 || !dias || typeof dias !== "object") return;
  const hoje = noFuso(agora, tv.academia.fuso).data, de = outroDia(hoje, -DIAS);
  const linhas = Object.entries(dias).filter(([dia]) => /^\d{4}-\d\d-\d\d$/.test(dia) && dia >= de && dia <= hoje)
    .flatMap(([dia, l]) => Object.entries(l ?? {}).map(([id, vezes]) => ({ dia, id, vezes }))).filter((x) => Number.isInteger(x.vezes) && x.vezes > 0 && x.vezes <= MAX_VEZES).slice(0, DIAS * MAX_ANUNCIOS);
  const { academiaId } = tv;
  await banco.$transaction(async (tx) => {
    const { count } = await tx.tV.updateMany({ where: { id: tv.id, NOT: { lote } }, data: { lote } });
    if (!count || !linhas.length) return;
    const anuncios = new Map((await tx.anuncio.findMany({ where: { academiaId, id: { in: [...new Set(linhas.map((x) => x.id))] } }, select: { id: true, titulo: true, anunciante: true, segundos: true } })).map((a) => [a.id, a]));
    // Em ordem, para duas TVs não se travarem.
    for (const { dia, id, vezes } of linhas.sort((a, b) => (a.dia + a.id < b.dia + b.id ? -1 : 1))) {
      const a = anuncios.get(id);
      if (!a) continue;
      const nomes = { titulo: a.titulo, anunciante: a.anunciante }, segundos = vezes * a.segundos;
      await tx.exibicao.upsert({ where: { academiaId_dia_anuncioId: { academiaId, dia, anuncioId: id } }, create: { academiaId, dia, anuncioId: id, ...nomes, vezes, segundos }, update: { ...nomes, vezes: { increment: vezes }, segundos: { increment: segundos } } });
    }
  });
}

const chaveDe = (nome) => nome.toLowerCase();

// REL-09. `periodo`: "mes", "passado" ou um número de dias. As datas do comprovante param em hoje.
export async function lerComprovante(banco, ator, { nome, periodo }, { agora = new Date() } = {}) {
  if (ator.papel !== "GESTAO") return { erro: "Essa área é da gestão." };
  const { nome: academia, fuso } = await banco.academia.findUnique({ where: { id: ator.academiaId }, select: { nome: true, fuso: true } });
  const hoje = noFuso(agora, fuso).data, mes = `${hoje.slice(0, 7)}-01`, fimPassado = outroDia(mes, -1);
  const [de, ate] = periodo === "mes" ? [mes, hoje] : periodo === "passado" ? [`${fimPassado.slice(0, 7)}-01`, fimPassado] : [outroDia(hoje, 1 - ([7, 30, 90].includes(periodo) ? periodo : 30)), hoje];
  const g = (await lerExibicoes(banco, ator.academiaId, de, ate)).find((x) => chaveDe(x.nome) === chaveDe(String(nome ?? "")));
  return { ok: true, academia, de, ate, nome: String(nome ?? ""), vezes: 0, segundos: 0, dias: 0, anuncios: [], ...g };
}

// Por anunciante, do que mais passou para o que menos passou. `de` e `hoje` em AAAA-MM-DD.
export async function lerExibicoes(banco, academiaId, de, ate) {
  const l = await banco.exibicao.findMany({ where: { academiaId, dia: { gte: de, ...(ate && { lte: ate }) } }, orderBy: { dia: "desc" } });
  const m = new Map();
  for (const x of l) {
    const nome = x.anunciante || x.titulo, chave = chaveDe(nome);
    if (!m.has(chave)) m.set(chave, { nome, vezes: 0, segundos: 0, dias: new Set(), anuncios: new Map() });
    const g = m.get(chave), a = g.anuncios.get(x.anuncioId) ?? { titulo: x.titulo, vezes: 0 };
    g.vezes += x.vezes; g.segundos += x.segundos; g.dias.add(x.dia); a.vezes += x.vezes;
    g.anuncios.set(x.anuncioId, a);
  }
  return [...m.values()].map((g) => ({ ...g, dias: g.dias.size, anuncios: [...g.anuncios.values()].sort((a, b) => b.vezes - a.vezes) })).sort((a, b) => b.vezes - a.vezes || a.nome.localeCompare(b.nome, "pt-BR"));
}
