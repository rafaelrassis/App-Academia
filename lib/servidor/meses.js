// Importar o treino de vários dias de uma vez (spec 10, PDF-11 a 19).
import { randomUUID } from "node:crypto";
import { bate, DIAS, ehData, minutos, noFuso } from "../horario.js";
import { LIMITE, limparBlocos, problema, soConteudo } from "../treino.js";
import { SO_GESTAO } from "./contas.js";
import { acertarModalidade } from "./treinos.js";
import { acessoNa } from "./unidades.js";
import { fusoDa } from "./noar.js";
import { limparNome } from "./validacao.js";
import { viva } from "../aula.js";
import { LIMITE_MESES as L } from "../meses.js";

const FORMATO = { erro: "Não deu para importar: algo está fora do formato." };
const texto = (v) => (typeof v === "string" ? v : "");
const travar = (banco, ator, fazer) => banco.$transaction(async (tx) => {
  await tx.$queryRaw`SELECT id FROM "Academia" WHERE id = ${ator.academiaId} FOR UPDATE`;
  return fazer(tx, (await acessoNa(tx, ator.id, ator.academiaId))?.papel === "GESTAO");
}, { timeout: 20_000 });

// itens: [{ nome, texto, blocos, datas }]. Com `tvs`, só a gestão: envia e programa cada data das `ini` às `fim` (PDF-18).
export async function importarMeses(banco, ator, { arquivo, modalidade, itens, tvs, umBloco, ini: de, fim: ate }, { agora = new Date() } = {}) {
  if (!Array.isArray(itens) || !itens.length) return { erro: "Escolha pelo menos um treino." };
  if (itens.length > L.treinos) return { erro: `São ${itens.length} treinos. Importe até ${L.treinos} por vez.` };
  const hoje = noFuso(agora, await fusoDa(banco, ator.academiaId));
  const prontos = [];
  for (const i of itens) {
    const nome = limparNome(i?.nome), blocos = limparBlocos(i?.blocos);
    if (!blocos || nome.length > LIMITE.nome || !Array.isArray(i.datas) || !i.datas.every(ehData)) return FORMATO;
    const falta = problema({ nome, blocos });
    if (falta) return falta;
    if (!i.datas.length && i.semDia !== true) return { erro: `Escolha a data de ${nome}.` };
    if (i.datas.some((d) => d < hoje.data)) return { erro: `A data de ${nome} já passou.` };
    const n = blocos.reduce((s, b) => s + b.exercicios.length, 0);
    prontos.push({ id: randomUUID(), nome, blocos: soConteudo(blocos), datas: [...new Set(i.datas)], dias: i.datas.length || !Array.isArray(i.era) ? [...new Set(i.datas)] : i.era.filter(ehData).slice(0, 1), conferido: i.conferido === true, texto: texto(i.texto).slice(0, LIMITE.textoPdf), n });
  }
  if (prontos.reduce((s, p) => s + p.datas.length, 0) > L.datas) return { erro: `Passou de ${L.datas} dias. Diminua o período.` };
  const ids = Array.isArray(tvs) ? [...new Set(tvs.map(texto))] : [];
  const ini = minutos(de), fim = minutos(ate, true);
  if (ids.length && (ini === null || fim === null || fim <= ini)) return { erro: "O horário nas TVs precisa de início e fim, com o fim depois do início." };
  return travar(banco, ator, async (tx, gestao) => {
    if (ids.length && !gestao) return { erro: SO_GESTAO };
    const escolhidas = await tx.tV.findMany({ where: { id: { in: ids }, academiaId: ator.academiaId } });
    if (escolhidas.length !== ids.length) return { erro: "Não encontramos essa TV. Atualize a página." };
    const mod = await acertarModalidade(tx, ator, modalidade), pdf = limparNome(arquivo).slice(0, 120) || "um PDF";
    const { id } = await tx.importacao.create({ data: { academiaId: ator.academiaId, arquivo: pdf, porId: ator.id, em: agora } });
    await tx.treino.createMany({ data: prontos.map((p) => ({
      id: p.id, academiaId: ator.academiaId, nome: p.nome, modalidade: mod, blocos: p.blocos, mudadoEm: agora, mudadoPorId: ator.id, importacaoId: id, diasNoArquivo: p.dias,
      ...(!p.conferido && { pdfResumo: `${p.blocos.length} ${p.blocos.length === 1 ? "bloco" : "blocos"} e ${p.n} ${p.n === 1 ? "exercício lido" : "exercícios lidos"} de ${pdf}`, pdfTexto: p.texto }),
    })) });
    const dias = prontos.flatMap((p) => p.datas.map((data) => ({ treinoId: p.id, data })));
    await tx.diaDeTreino.createMany({ data: dias });
    const ocupados = [];
    if (ids.length) {
      const envios = prontos.map((p) => ({ id: randomUUID(), treinoId: p.id, nome: p.nome, modalidade: mod, blocos: p.blocos, umBloco: umBloco === true && p.blocos.length > 1, em: agora, porId: ator.id }));
      await tx.envio.createMany({ data: envios });
      await tx.$executeRaw`UPDATE "Treino" t SET "envioAtualId" = e.id FROM "Envio" e WHERE e."treinoId" = t.id AND t."importacaoId" = ${id}`;
      // Horário que já existe nessa data fica como está (PRO-14).
      const datas = [...new Set(dias.map((d) => d.data))];
      const antes = await tx.horario.findMany({ where: { tvId: { in: ids }, data: { in: datas } } });
      const novos = [];
      for (const tv of escolhidas) for (const { treinoId, data } of dias) {
        const h = { tvId: tv.id, data, ini, fim, treinoId };
        if ([...antes, ...novos].some((o) => o.tvId === tv.id && o.data === data && bate(o, h))) ocupados.push({ tv: tv.nome, data }); else novos.push(h);
      }
      await tx.horario.createMany({ data: novos });
    }
    return { ok: true, id, treinos: prontos.length, dias: dias.length, ocupados };
  });
}

export async function listarImportacoes(banco, ator) {
  const l = await banco.importacao.findMany({ where: { academiaId: ator.academiaId, desfeitaEm: null }, orderBy: { em: "desc" }, take: 10, include: { por: { select: { nome: true } }, _count: { select: { treinos: { where: { arquivadoEm: null } } } } } });
  return l.map((i) => ({ id: i.id, arquivo: i.arquivo, em: i.em, por: i.por.nome, treinos: i._count.treinos, pode: ator.papel === "GESTAO" || i.porId === ator.id }));
}

// PDF-33: os treinos de uma importação como estão hoje, com as datas que vieram no arquivo.
const NO_NOME = new RegExp(`^(?:(?:${DIAS.join("|")}), |(.*) · )(\\d\\d)/(\\d\\d)$`);
export async function lerParaRepetir(banco, ator, id) {
  const i = await banco.importacao.findFirst({ where: { id: texto(id), academiaId: ator.academiaId, desfeitaEm: null }, include: { treinos: { where: { arquivadoEm: null }, include: { dias: true } } } });
  if (!i) return null;
  const treinos = i.treinos.map((t) => {
    const n = t.nome.match(NO_NOME);
    // Importação de antes desta função: vale o dia marcado ou a data que está no nome.
    const doNome = () => { const ano = i.em.getUTCFullYear(); return [ano - 1, ano, ano + 1].map((a) => `${a}-${n[3]}-${n[2]}`).filter(ehData).sort((a, b) => Math.abs(Date.parse(a) - i.em) - Math.abs(Date.parse(b) - i.em)).slice(0, 1); };
    const datas = t.diasNoArquivo.length ? t.diasNoArquivo : t.dias.length ? t.dias.map((d) => d.data) : n ? doNome() : [];
    return { titulo: n ? n[1] ?? "" : t.nome, datas: datas.sort(), blocos: soConteudo(t.blocos), texto: t.pdfTexto ?? "", conferido: !t.pdfResumo, modalidade: t.modalidade };
  });
  const comData = treinos.filter((t) => t.datas.length).sort((a, b) => a.datas[0].localeCompare(b.datas[0]));
  const conta = {};
  for (const t of comData) conta[t.modalidade] = (conta[t.modalidade] ?? 0) + 1;
  return comData.length ? { arquivo: i.arquivo, modalidade: Object.keys(conta).sort((a, b) => conta[b] - conta[a])[0], vazios: treinos.length - comData.length, treinos: comData } : null;
}

// PDF-34: o que falta conferir, do próximo dia em diante; no fim, os que já passaram ou não têm dia.
export async function filaDeConferir(banco, ator, hoje) {
  const l = await banco.treino.findMany({ where: { academiaId: ator.academiaId, arquivadoEm: null, pdfResumo: { not: null } }, select: { id: true, nome: true, blocos: true, pdfTexto: true, dias: { select: { data: true }, orderBy: { data: "asc" } } } });
  const chave = (t) => t.data ?? "9999";
  return l.map(({ dias, ...t }) => ({ ...t, nome: t.nome.trim() || "Sem nome", data: dias.find((d) => d.data >= hoje)?.data ?? null }))
    .sort((a, b) => chave(a).localeCompare(chave(b)) || a.nome.localeCompare(b.nome, "pt-BR") || a.id.localeCompare(b.id));
}
export const contarParaConferir = (banco, ator) => banco.treino.count({ where: { academiaId: ator.academiaId, arquivadoEm: null, pdfResumo: { not: null } } });

// PDF-19: arquiva os treinos e tira das TVs. Dá para recuperar um por um em Arquivados.
export async function desfazerImportacao(banco, ator, { id }, { agora = new Date() } = {}) {
  return travar(banco, ator, async (tx, gestao) => {
    const i = await tx.importacao.findFirst({ where: { id: texto(id), academiaId: ator.academiaId, desfeitaEm: null } });
    if (!i) return { erro: "Esta importação já foi desfeita. Atualize a página." };
    if (!gestao && i.porId !== ator.id) return { erro: "Só quem importou ou a gestão pode desfazer." };
    const ids = (await tx.treino.findMany({ where: { importacaoId: i.id }, select: { id: true } })).map((t) => t.id);
    const aulas = await tx.aula.findMany({ where: { academiaId: ator.academiaId, treinoId: { in: ids }, encerradaEm: null }, omit: { blocos: true } });
    if (aulas.some((a) => viva(a, agora))) return { erro: "Um destes treinos está em aula. Espere a aula acabar." };
    if (!gestao && await tx.horario.count({ where: { treinoId: { in: ids } } })) return { erro: "Estes treinos estão na programação das TVs. Peça para a gestão desfazer." };
    await tx.horario.deleteMany({ where: { treinoId: { in: ids } } });
    await tx.tV.updateMany({ where: { manualTreinoId: { in: ids } }, data: { manualTreinoId: null, manualPropaganda: false, manualAte: null } });
    await tx.tV.updateMany({ where: { padraoTreinoId: { in: ids } }, data: { padraoTreinoId: null } });
    await tx.diaDeTreino.deleteMany({ where: { treinoId: { in: ids } } });
    const { count } = await tx.treino.updateMany({ where: { id: { in: ids }, arquivadoEm: null }, data: { arquivadoEm: agora } });
    await tx.importacao.update({ where: { id: i.id }, data: { desfeitaEm: agora } });
    return { ok: true, treinos: count };
  });
}

// Os treinos marcados para as datas a partir de hoje, para avisar de dia repetido.
export async function diasOcupados(banco, ator, hoje) {
  const l = await banco.diaDeTreino.findMany({ where: { data: { gte: hoje }, treino: { academiaId: ator.academiaId, arquivadoEm: null } }, include: { treino: { select: { nome: true } } } });
  return Object.fromEntries(l.map((d) => [d.data, d.treino.nome]));
}

// PDF-17
export const treinosDoDia = (banco, ator, data) => banco.treino.findMany({
  where: { academiaId: ator.academiaId, arquivadoEm: null, dias: { some: { data } } }, select: { id: true, nome: true, pdfResumo: true }, orderBy: { nome: "asc" },
});

// O próximo dia com treino marcado depois de `data`, para conferir na véspera.
export async function proximoDia(banco, ator, data) {
  const p = await banco.diaDeTreino.findFirst({ where: { data: { gt: data }, treino: { academiaId: ator.academiaId, arquivadoEm: null } }, orderBy: { data: "asc" }, select: { data: true } });
  return p && { data: p.data, treinos: await treinosDoDia(banco, ator, p.data) };
}
