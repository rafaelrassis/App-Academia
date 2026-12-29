import { lerEscolha, PROPAGANDA, soAds } from "../anuncio.js";
import { viva } from "../aula.js";
import { limparBlocos, mesmoConteudo, problema, soConteudo } from "../treino.js";
import { COM_AULA, estaConectada, fimDoManual, casaDa, mostrandoNaAcademia } from "./noar.js";

const HISTORICO = 10; // ENV-18
export const NAO_ACHOU = "Não encontramos esse treino. Atualize a página.";
const ERRO_TV = "Não encontramos essa TV. Atualize a página.";
const texto = (v) => (typeof v === "string" ? v : "");

// Map de treino para as TVs que o mostram agora, por envio, programação ou conteúdo padrão.
export async function ondeEsta(banco, ator, { agora = new Date() } = {}) {
  const onde = new Map();
  for (const { tv, treinoId, aula } of await mostrandoNaAcademia(banco, ator.academiaId, agora)) {
    if (treinoId) onde.set(treinoId, [...(onde.get(treinoId) ?? []), { id: tv.id, nome: tv.nome, conectada: estaConectada(tv, agora), aula: aula?.id ?? null }]);
  }
  return onde;
}
// Quem muda com um envio: a aula em andamento não muda, e a TV mostra a versão nova depois dela (ENV-03).
async function tvsDoEnvio(tx, ator, treinoId, agora) {
  const todas = await mostrandoNaAcademia(tx, ator.academiaId, agora);
  return {
    agora: todas.filter((v) => !v.aula && v.treinoId === treinoId).map((v) => v.tv.nome),
    depois: todas.filter((v) => v.aula && v.depois === treinoId).map((v) => v.tv.nome),
  };
}
// ADS-17: a TV só de propaganda não recebe treino nem aula.
export const recusa = (tv) => (soAds(tv) ? { erro: `A TV ${tv.nome} passa só propaganda. A gestão muda isso em TVs.` } : null);
const emAula = (tv, agora) => recusa(tv) ?? (viva(tv.aula, agora) ? { erro: `A TV ${tv.nome} está em aula. Espere a aula acabar.` } : null);

// Envio, troca, desfazer e arquivar do mesmo treino acontecem um de cada vez.
export async function travarTreino(tx, ator, id) {
  await tx.$queryRaw`SELECT id FROM "Treino" WHERE id = ${texto(id)} FOR UPDATE`;
  return tx.treino.findFirst({ where: { id: texto(id), academiaId: ator.academiaId }, include: { envioAtual: true } });
}

// Guarda a versão atual como enviada. Quem chama já travou o treino.
export async function gravarEnvio(tx, ator, t, { versao, duasTelas }, agora) {
  if (t.versao !== versao) return { erro: "O treino mudou desde que você abriu. Confira de novo antes de enviar." };
  const falta = problema({ nome: t.nome, blocos: t.blocos });
  if (falta) return { erro: falta.erro };
  let envio = t.envioAtual;
  const duas = typeof duasTelas === "boolean" ? duasTelas : envio?.duasTelas ?? false;
  if (!envio || envio.duasTelas !== duas || !mesmoConteudo(t, envio)) {
    envio = await tx.envio.create({
      data: { treinoId: t.id, nome: t.nome.trim(), modalidade: t.modalidade, blocos: soConteudo(limparBlocos(t.blocos)), duasTelas: duas, em: agora, porId: ator.id },
    });
    await tx.treino.update({ where: { id: t.id }, data: { envioAtualId: envio.id } });
    const velhos = await tx.envio.findMany({ where: { treinoId: t.id, NOT: { id: envio.id } }, orderBy: { em: "desc" }, skip: HISTORICO - 1, select: { id: true } });
    await tx.envio.deleteMany({ where: { id: { in: velhos.map((v) => v.id) } } });
  }
  return { envio: envio.id };
}

class SemTV extends Error {} // desfaz a transação inteira

// `duasTelas`: sem valor, mantém a do envio atual (ENV-21).
// `versao`: a que a pessoa viu. `tvs`: as que passam a mostrar o treino; vazio só atualiza onde ele já está.
export async function enviarTreino(banco, ator, { id, versao, tvs = [], duasTelas, ads }, { agora = new Date() } = {}) {
  const ids = Array.isArray(tvs) ? [...new Set(tvs.map(texto))] : [];
  return banco.$transaction(async (tx) => {
    const t = await travarTreino(tx, ator, id);
    if (!t || t.arquivadoEm) return { erro: NAO_ACHOU };
    const escolhidas = await tx.tV.findMany({ where: { id: { in: ids }, academiaId: ator.academiaId }, include: COM_AULA });
    if (escolhidas.length !== ids.length) return { erro: ERRO_TV };
    const fora = escolhidas.find((tv) => !estaConectada(tv, agora));
    if (fora) return { erro: `A TV ${fora.nome} está sem conexão. Escolha outra ou ligue essa TV.` }; // ENV-06
    const ocupada = escolhidas.map((tv) => emAula(tv, agora)).find(Boolean);
    if (ocupada) return ocupada;
    const r = await gravarEnvio(tx, ator, t, { versao, duasTelas }, agora);
    if (r.erro) return r;
    if (ids.length) {
      const fim = await fimDoManual(tx, escolhidas, agora, await casaDa(tx, ator.academiaId));
      for (const tv of escolhidas) await tx.tV.update({ where: { id: tv.id }, data: { manualTreinoId: t.id, manualPropaganda: ads === true, manualAte: fim.get(tv.id) } });
    }
    const mostram = await tvsDoEnvio(tx, ator, t.id, agora);
    if (!mostram.agora.length && !mostram.depois.length) throw new SemTV();
    return { ok: true, envio: r.envio, anterior: t.envioAtualId === r.envio ? null : t.envioAtualId, tvs: mostram.agora, depois: mostram.depois };
  }).catch((e) => {
    if (e instanceof SemTV) return { erro: "Escolha pelo menos uma TV." };
    throw e;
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

// ENV-15 e ENV-17. Sem treino, mostra a Tela da academia; "propaganda" mostra os anúncios (ADS-06), e "ads:" antes do treino alterna os dois (ADS-13).
export async function trocarConteudo(banco, ator, { tv, treino: valor }, { agora = new Date() } = {}) {
  const { treino, ads } = lerEscolha(texto(valor));
  return banco.$transaction(async (tx) => {
    const propaganda = treino === PROPAGANDA;
    if (treino && !propaganda) {
      const t = await travarTreino(tx, ator, treino);
      if (!t?.envioAtualId || t.arquivadoEm) return { erro: "Escolha um treino já enviado para a TV." };
    }
    const alvo = await tx.tV.findFirst({ where: { id: texto(tv), academiaId: ator.academiaId }, include: COM_AULA });
    if (!alvo) return { erro: ERRO_TV };
    const ocupada = emAula(alvo, agora); // ENV-17
    if (ocupada) return ocupada;
    const fim = await fimDoManual(tx, [alvo], agora, await casaDa(tx, ator.academiaId));
    return mudarManual(tx, ator, tv, { manualTreinoId: propaganda ? null : treino || null, manualPropaganda: propaganda || (ads && !!treino), manualAte: fim.get(alvo.id) });
  });
}

// ENV-16
export const voltarProgramacao = (banco, ator, { tv }) => mudarManual(banco, ator, tv, { manualTreinoId: null, manualPropaganda: false, manualAte: null });
