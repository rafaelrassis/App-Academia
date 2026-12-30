import { aulaParaTela, avancada, CONTAGENS, ENCERRAR_EM, viva, comModo, MODOS, modoDe } from "../aula.js";
import { descansoDe } from "../treino.js";
import { gravarEnvio, NAO_ACHOU, travarTreino } from "./envios.js";
import { COM_AULA, estaConectada } from "./noar.js";
import { quemEnvia } from "./permissao.js";
import { hojeNasTVs } from "./programacao.js";

const ACABOU = "Esta aula já acabou.";
const ERRO_TV = "Não encontramos essa TV. Atualize a página.";
const GUARDAR = 24 * 60 * 60_000;
const texto = (v) => (typeof v === "string" ? v : "");
const vivas = (ator, agora) => ({ academiaId: ator.academiaId, encerradaEm: null, toqueEm: { gt: new Date(agora.getTime() - ENCERRAR_EM) } });

class SemBloco extends Error {} // desfaz também o envio

// AUL-01 a 06
export const iniciarAula = quemEnvia(async function iniciarAula(banco, ator, { treino, versao, tvs, contagem, auto, bloco }, { agora = new Date() } = {}) {
  const ids = Array.isArray(tvs) ? [...new Set(tvs.map(texto))].sort() : [];
  if (!ids.length) return { erro: "Escolha pelo menos uma TV." };
  if (!CONTAGENS.includes(contagem)) return { erro: "Escolha a contagem." };
  return banco.$transaction(async (tx) => {
    const t = await travarTreino(tx, ator, treino);
    if (!t || t.arquivadoEm) return { erro: NAO_ACHOU };
    // As aulas antigas ficam para o relatório (REL-01), sem os blocos, que são grandes. Antes de travar as TVs.
    const velhas = new Date(agora.getTime() - GUARDAR);
    await tx.tV.updateMany({ where: { academiaId: ator.academiaId, aula: { toqueEm: { lt: velhas } } }, data: { aulaId: null } });
    await tx.$executeRaw`UPDATE "Aula" SET blocos = '[]', "encerradaEm" = COALESCE("encerradaEm", "toqueEm") WHERE "academiaId" = ${ator.academiaId} AND "toqueEm" < ${velhas} AND blocos <> '[]'`;
    // Duas pessoas na mesma TV: a segunda espera aqui e encontra a aula da primeira.
    for (const id of ids) await tx.$queryRaw`SELECT id FROM "TV" WHERE id = ${id} FOR UPDATE`;
    const escolhidas = await tx.tV.findMany({ where: { id: { in: ids }, academiaId: ator.academiaId }, orderBy: { nome: "asc" }, include: COM_AULA });
    if (escolhidas.length !== ids.length) return { erro: ERRO_TV };
    for (const tv of escolhidas) {
      if (!estaConectada(tv, agora)) return { erro: `A TV ${tv.nome} está sem conexão. Escolha outra ou ligue essa TV.` };
      if (viva(tv.aula, agora)) return { erro: `A TV ${tv.nome} já está em aula, com ${tv.aula.por.nome.split(" ")[0]}.` };
    }
    const r = await gravarEnvio(tx, ator, t, { versao }, agora); // AUL-04
    if (r.erro) return r;
    const { nome, blocos: todos } = await tx.envio.findUnique({ where: { id: r.envio } });
    const blocos = bloco ? todos.filter((b) => b.id === bloco) : todos; // AUL-36
    if (!blocos.length) throw new SemBloco();
    const comecaEm = new Date(agora.getTime() + contagem * 1000);
    const { id } = await tx.aula.create({ data: { academiaId: ator.academiaId, treinoId: t.id, porId: ator.id, nome, blocos, auto: auto === true, comecaEm, desde: comecaEm, toqueEm: agora } });
    await tx.tV.updateMany({ where: { id: { in: ids } }, data: { aulaId: id } });
    return { ok: true, id };
  }).catch((e) => { if (e instanceof SemBloco) return { erro: "Esse bloco não está mais no treino. Atualize a página." }; throw e; });
});

const zerado = (aula, agora) => ({ desde: aula.comecaEm > agora ? aula.comecaEm : agora, pausadaEm: null, descansoAte: null, exercicio: 0 });
const dentro = (n, lista) => Number.isInteger(n) && n >= 0 && n < lista.length;

// Cada comando diz onde quer chegar, e não "avance": repetir ou chegar duas vezes não estraga nada.
const COMANDOS = {
  pausar: (a, _, agora) => {
    if (a.comecaEm > agora) return { erro: "Espere a contagem acabar para pausar." };
    return a.pausadaEm ? {} : { pausadaEm: agora };
  },
  retomar: (a, _, agora) => { // AUL-08
    if (!a.pausadaEm) return {};
    const parado = agora - a.pausadaEm;
    const descansoAte = a.descansoAte > a.pausadaEm ? new Date(a.descansoAte.getTime() + parado) : null;
    return { pausadaEm: null, desde: new Date(a.desde.getTime() + parado), descansoAte };
  },
  bloco: (a, n, agora) => (n === a.bloco ? {} : dentro(n, a.blocos) ? { ...zerado(a, agora), bloco: n } : null), // AUL-09
  exercicio: (a, n) => (n === a.exercicio ? {} : dentro(n, a.blocos[a.bloco].exercicios) ? { exercicio: n, descansoAte: null } : null), // AUL-13
  modo: (a, m) => {
    if (typeof m === "boolean") m = m ? "exercicio" : "bloco"; // celular com a tela de antes do relógio grande
    return m === modoDe(a) ? {} : MODOS.some(([v]) => v === m) ? { ...comModo(m), descansoAte: null } : null;
  },
  descansar: (a, _, agora) => { // AUL-15 e 16
    if (!a.umPorVez || a.pausadaEm || a.comecaEm > agora) return { erro: "O descanso funciona em um exercício por vez, com o tempo correndo." };
    if (a.descansoAte > agora) return {};
    return { descansoAte: new Date(agora.getTime() + descansoDe(a.blocos[a.bloco].exercicios[a.exercicio].prescricao) * 1000) };
  },
  pararDescanso: () => ({ descansoAte: null }),
  auto: (a, v, agora) => { // AUL-33
    if (typeof v !== "boolean") return null;
    if (v === a.auto) return {};
    // Ligar com o tempo já esgotado começa a passagem agora, em vez de pular o que ficou para trás.
    const m = a.blocos[a.bloco].minutos, t = a.pausadaEm ?? agora;
    return { auto: v, ...(v && m && t - a.desde > m * 60_000 && { desde: new Date(t - m * 60_000) }) };
  },
  continuar: () => ({}), // AUL-22: só registra o toque
};

// AUL-20: qualquer conta da academia controla. `bloco`: em qual a pessoa estava ao mexer no exercício.
export const comandarAula = quemEnvia(async function comandarAula(banco, ator, { id, acao, valor, bloco }, { agora = new Date() } = {}) {
  return banco.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Aula" WHERE id = ${texto(id)} FOR UPDATE`;
    let a = await tx.aula.findFirst({ where: { id: texto(id), academiaId: ator.academiaId } });
    if (!viva(a, agora)) return { erro: ACABOU, acabou: true };
    if (acao === "encerrar") {
      if (a.porId !== ator.id && ator.papel !== "GESTAO") return { erro: "Só quem iniciou a aula ou a gestão pode encerrar." }; // AUL-23
      await tx.tV.updateMany({ where: { aulaId: a.id }, data: { aulaId: null } });
      await tx.aula.update({ where: { id: a.id }, data: { encerradaEm: agora } });
      return { ok: true, acabou: true };
    }
    // O que avançou sozinho até aqui vale antes do comando.
    const sozinha = avancouSozinha(a, agora);
    a = { ...a, ...sozinha };
    if (acao === "exercicio" && bloco !== a.bloco) return { erro: "A aula já está em outro bloco.", estado: aulaParaTela(a) };
    const data = Object.hasOwn(COMANDOS, acao) ? COMANDOS[acao](a, valor, agora) : null;
    if (!data) return { erro: "Comando desconhecido." };
    if (data.erro) return { ...data, estado: aulaParaTela(a) };
    const depois = await tx.aula.update({ where: { id: a.id }, data: { ...sozinha, ...data, toqueEm: agora, versao: { increment: Object.keys({ ...sozinha, ...data }).length ? 1 : 0 } } });
    return { ok: true, estado: aulaParaTela(depois) };
  });
});

function avancouSozinha(a, agora) {
  const e = avancada(aulaParaTela(a), a.blocos, agora.getTime());
  return e.bloco === a.bloco ? {} : { bloco: e.bloco, exercicio: 0, desde: new Date(e.desde), descansoAte: null };
}
const parada = (a, agora) => !!a.academia.avisoAula && agora - a.toqueEm >= a.academia.avisoAula * 60_000; // AUL-38

// Tudo o que o controle precisa, ou null quando a aula acabou.
export async function lerAula(banco, ator, id, { agora = new Date() } = {}) {
  const a = await banco.aula.findFirst({ where: { id: texto(id), academiaId: ator.academiaId }, include: { academia: { select: { aSeguir: true, avisoAula: true } }, por: { select: { nome: true } }, tvs: { orderBy: { nome: "asc" } } } });
  if (!viva(a, agora)) return null;
  return {
    id: a.id, nome: a.nome, blocos: a.blocos, aSeguir: a.academia.aSeguir, por: a.por.nome, minha: a.porId === ator.id, encerra: a.porId === ator.id || ator.papel === "GESTAO",
    parada: parada(a, agora), avisoAula: a.academia.avisoAula, estado: aulaParaTela(a),
    tvs: a.tvs.map((tv) => ({ id: tv.id, nome: tv.nome, som: tv.som, conectada: estaConectada(tv, agora) })), // CON-21
  };
}

// As da própria pessoa primeiro (INI-09).
export async function listarAulas(banco, ator, { agora = new Date() } = {}) {
  const l = await banco.aula.findMany({ where: vivas(ator, agora), include: { academia: { select: { avisoAula: true } }, por: { select: { nome: true } }, tvs: { select: { nome: true }, orderBy: { nome: "asc" } } }, orderBy: { toqueEm: "desc" } });
  return l.map((a) => ({ ...a, ...avancouSozinha(a, agora) })).map((a) => ({
    id: a.id, nome: a.nome, por: a.por.nome, minha: a.porId === ator.id, parada: parada(a, agora), avisoAula: a.academia.avisoAula, tvs: a.tvs.map((v) => v.nome),
    bloco: a.blocos[a.bloco].nome, minutos: a.blocos[a.bloco].minutos, formato: a.blocos[a.bloco].formato, forca: a.blocos[a.bloco].forca, descanso: a.blocos[a.bloco].descanso, estado: aulaParaTela(a),
  })).sort((a, b) => b.minha - a.minha);
}

// AUL-02: as que mostram o treino agora ou ainda hoje. `tvs` vem de listarTVs.
export async function tvsParaAula(banco, ator, tvs, treinoId, { agora = new Date() } = {}) {
  const hoje = new Set((await hojeNasTVs(banco, ator, { agora })).filter((h) => h.treinoId === treinoId || h.mais.includes(treinoId)).map((h) => h.tvId));
  const l = tvs.map((v) => ({ id: v.id, nome: v.nome, som: v.som, conectada: v.conectada, aula: !!v.aula, motivo: v.motivo, conteudo: v.conteudo, marcada: v.conectada && !v.aula && (v.treinoIds.includes(treinoId) || hoje.has(v.id)) }));
  const livres = l.filter((v) => v.conectada && !v.aula);
  if (livres.length === 1) livres[0].marcada = true;
  return l;
}
