import { limparBlocos, mesmoConteudo, problema } from "../treino.js";

const SEM_SINAL = 60_000; // CON-13
const HISTORICO = 10; // ENV-18
export const FIM_DO_DIA = "até o fim do dia";
const NAO_ACHOU = "Não encontramos esse treino. Atualize a página.";
const ERRO_TV = "Não encontramos essa TV. Atualize a página.";
const texto = (v) => (typeof v === "string" ? v : "");

export const estaConectada = (tv, agora) => agora - tv.vistaEm < SEM_SINAL;

// Meia-noite seguinte no fuso da academia (ENV-07).
export function fimDoDia(agora, fuso) {
  const formato = new Intl.DateTimeFormat("en-US", {
    timeZone: fuso, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  });
  const local = (d) => {
    const p = Object.fromEntries(formato.formatToParts(d).map((x) => [x.type, Number(x.value)]));
    return { p, diferenca: Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(d.getTime() / 1000) * 1000 };
  };
  const { p } = local(agora);
  const alvo = Date.UTC(p.year, p.month - 1, p.day + 1);
  // A diferença para o UTC pode mudar entre agora e a meia-noite (horário de verão).
  let fim = new Date(alvo - local(new Date(alvo)).diferenca);
  fim = new Date(alvo - local(fim).diferenca);
  return fim;
}

// O treino que a TV mostra agora. A spec 5 põe a programação entre o envio manual e o conteúdo padrão (PRO-01).
export async function conteudoDaTV(banco, tv, agora) {
  if (!(tv.manualAte > agora) || !tv.manualTreinoId) return { treinoId: null };
  const t = await banco.treino.findUnique({ where: { id: tv.manualTreinoId }, select: { id: true, envioAtualId: true } });
  return t?.envioAtualId ? { treinoId: t.id, envioId: t.envioAtualId } : { treinoId: null };
}

export const tvsMostrando = (tx, treinoId, agora) =>
  tx.tV.findMany({ where: { manualTreinoId: treinoId, manualAte: { gt: agora } }, orderBy: { nome: "asc" }, select: { id: true, nome: true, vistaEm: true } });

// Map de treino para as TVs que o mostram.
export async function ondeEsta(banco, ator, { agora = new Date() } = {}) {
  const tvs = await banco.tV.findMany({
    where: { academiaId: ator.academiaId, manualTreinoId: { not: null }, manualAte: { gt: agora } }, orderBy: { nome: "asc" },
  });
  const onde = new Map();
  for (const tv of tvs) {
    onde.set(tv.manualTreinoId, [...(onde.get(tv.manualTreinoId) ?? []), { id: tv.id, nome: tv.nome, conectada: estaConectada(tv, agora) }]);
  }
  return onde;
}

// Envio, troca, desfazer e arquivar do mesmo treino acontecem um de cada vez.
export async function travarTreino(tx, ator, id) {
  await tx.$queryRaw`SELECT id FROM "Treino" WHERE id = ${texto(id)} FOR UPDATE`;
  return tx.treino.findFirst({ where: { id: texto(id), academiaId: ator.academiaId }, include: { envioAtual: true } });
}

const ateFimDoDia = async (tx, ator, agora) => fimDoDia(agora, (await tx.academia.findUnique({ where: { id: ator.academiaId } })).fuso);

// `duasTelas`: sem valor, mantém a do envio atual (ENV-21).
// `versao`: a que a pessoa viu. `tvs`: as que passam a mostrar o treino; vazio só atualiza onde ele já está.
export async function enviarTreino(banco, ator, { id, versao, tvs = [], duasTelas }, { agora = new Date() } = {}) {
  const ids = Array.isArray(tvs) ? [...new Set(tvs.map(texto))] : [];
  return banco.$transaction(async (tx) => {
    const t = await travarTreino(tx, ator, id);
    if (!t || t.arquivadoEm) return { erro: NAO_ACHOU };
    if (t.versao !== versao) return { erro: "O treino mudou desde que você abriu. Confira de novo antes de enviar." };
    const falta = problema({ nome: t.nome, blocos: t.blocos });
    if (falta) return { erro: falta.erro };

    const escolhidas = await tx.tV.findMany({ where: { id: { in: ids }, academiaId: ator.academiaId } });
    if (escolhidas.length !== ids.length) return { erro: ERRO_TV };
    const fora = escolhidas.find((tv) => !estaConectada(tv, agora));
    if (fora) return { erro: `A TV ${fora.nome} está sem conexão. Escolha outra ou ligue essa TV.` }; // ENV-06
    if (!ids.length && !(await tvsMostrando(tx, t.id, agora)).length) return { erro: "Escolha pelo menos uma TV." };

    let envio = t.envioAtual;
    const duas = typeof duasTelas === "boolean" ? duasTelas : envio?.duasTelas ?? false;
    if (!envio || envio.duasTelas !== duas || !mesmoConteudo(t, envio)) {
      envio = await tx.envio.create({
        data: { treinoId: t.id, nome: t.nome.trim(), modalidade: t.modalidade, blocos: limparBlocos(t.blocos), duasTelas: duas, em: agora, porId: ator.id },
      });
      await tx.treino.update({ where: { id: t.id }, data: { envioAtualId: envio.id } });
      const velhos = await tx.envio.findMany({ where: { treinoId: t.id, NOT: { id: envio.id } }, orderBy: { em: "desc" }, skip: HISTORICO - 1, select: { id: true } });
      await tx.envio.deleteMany({ where: { id: { in: velhos.map((v) => v.id) } } });
    }
    if (ids.length) {
      await tx.tV.updateMany({ where: { id: { in: ids } }, data: { manualTreinoId: t.id, manualAte: await ateFimDoDia(tx, ator, agora) } });
    }
    return {
      ok: true, envio: envio.id, anterior: t.envioAtualId === envio.id ? null : t.envioAtualId,
      tvs: (await tvsMostrando(tx, t.id, agora)).map((v) => v.nome),
    };
  });
}

// ENV-13
export async function desfazerEnvio(banco, ator, { id, envio, anterior }) {
  return banco.$transaction(async (tx) => {
    const t = await travarTreino(tx, ator, id);
    if (!t) return { erro: NAO_ACHOU };
    if (t.envioAtualId !== envio) return { erro: "Outra pessoa já enviou uma versão mais nova." };
    const antes = await tx.envio.findFirst({ where: { id: texto(anterior), treinoId: t.id } });
    if (!antes) return { erro: "A versão anterior não está mais guardada." };
    await tx.treino.update({ where: { id: t.id }, data: { envioAtualId: antes.id } });
    return { ok: true };
  });
}

async function mudarManual(tx, ator, tv, data) {
  const { count } = await tx.tV.updateMany({ where: { id: texto(tv), academiaId: ator.academiaId }, data });
  return count ? { ok: true } : { erro: ERRO_TV };
}

// ENV-15 e ENV-17. Sem treino, mostra a Tela da academia.
export async function trocarConteudo(banco, ator, { tv, treino }, { agora = new Date() } = {}) {
  return banco.$transaction(async (tx) => {
    if (treino) {
      const t = await travarTreino(tx, ator, treino);
      if (!t?.envioAtualId || t.arquivadoEm) return { erro: "Escolha um treino já enviado para a TV." };
    }
    return mudarManual(tx, ator, tv, { manualTreinoId: treino || null, manualAte: await ateFimDoDia(tx, ator, agora) });
  });
}

// ENV-16
export const voltarProgramacao = (banco, ator, { tv }) => mudarManual(banco, ator, tv, { manualTreinoId: null, manualAte: null });
