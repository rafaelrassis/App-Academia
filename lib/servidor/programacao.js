import { escolha, lerEscolha, PROPAGANDA, soAds } from "../anuncio.js";
import { juntar } from "../treino.js";
import { bate, dataCurta, DIAS, diaDaData, doDia, ehData, faixa, minutos, noFuso, valendo } from "../horario.js";
import { travarGestao } from "./contas.js";
import { gravarEnvio, lerMais, NAO_ACHOU, travarTreino } from "./envios.js";
import { fusoDa, gradeDeHoje } from "./noar.js";

const ERRO_TV = "Não encontramos essa TV. Atualize a página.";
const ERRO_HORARIO = "Este horário não existe mais. Atualize a página.";
const texto = (v) => (typeof v === "string" ? v : "");
const acharTV = (tx, ator, id) => tx.tV.findFirst({ where: { id: texto(id), academiaId: ator.academiaId } });
const ehDia = (v) => Number.isInteger(v) && v >= 0 && v <= 6;

// Vazio é a Tela da academia. Só treino já enviado entra na programação (PRO-04).
async function lerTreino(tx, ator, valor) {
  const { treino: id, ads, mais: outros } = lerEscolha(valor);
  if (!id || id === PROPAGANDA) return { treinoId: null, mais: [], propaganda: !!id };
  const t = await travarTreino(tx, ator, id), { mais, erro } = await lerMais(tx, ator, outros, id);
  if (erro) return { erro };
  return t?.envioAtualId && !t.arquivadoEm ? { treinoId: t.id, mais, propaganda: ads } : { erro: "Escolha um treino já enviado para a TV." };
}

// O valor da escolha na tela: veja `escolha` em lib/anuncio.js.
export const conteudoDe = (h) => (h.treinoId ? escolha(h.treinoId, h.propaganda, h.mais) : h.propaganda ? PROPAGANDA : "");

// PRO-06. Horário da semana só disputa com a semana, e o de uma data com os da mesma data (PRO-14).
async function conflito(tx, tv, novo) {
  if (novo.ini === null || novo.fim === null) return "Preencha o início e o fim.";
  if (novo.fim <= novo.ini) return "O fim precisa ser depois do início.";
  const outros = await tx.horario.findMany({ where: { tvId: tv.id, dia: novo.dia, data: novo.data, NOT: { id: novo.id } } });
  const o = outros.find((h) => bate(h, novo));
  return o ? `A TV ${tv.nome} já tem um horário das ${faixa(o)}${novo.data ? " nessa data" : ` em ${DIAS[novo.dia].toLowerCase()}`}.` : null;
}

// Grade da TV para a tela: a semana inteira e as datas de hoje em diante.
export async function lerGrade(banco, ator, tvId, { agora = new Date() } = {}) {
  const [tv, fuso] = await Promise.all([acharTV(banco, ator, tvId), fusoDa(banco, ator.academiaId)]);
  if (!tv) return null;
  const hoje = noFuso(agora, fuso);
  const horarios = await banco.horario.findMany({ where: { tvId: tv.id, OR: [{ data: null }, { data: { gte: hoje.data } }] }, orderBy: [{ data: "asc" }, { ini: "asc" }] });
  const agoraVale = valendo(doDia(horarios, hoje), hoje.min);
  return { tv, hoje, semana: horarios.filter((h) => !h.data), datas: horarios.filter((h) => h.data), valendo: agoraVale?.id ?? null };
}

export async function mudarHorario(banco, ator, { id, ini, fim, treino }) {
  return travarGestao(banco, ator, async (tx) => {
    const h = await tx.horario.findFirst({ where: { id: texto(id), tv: { academiaId: ator.academiaId } }, include: { tv: true } });
    if (!h) return { erro: ERRO_HORARIO };
    const novo = { id: h.id, dia: h.dia, data: h.data, ini: minutos(ini), fim: minutos(fim, true) };
    const erro = await conflito(tx, h.tv, novo);
    if (erro) return { erro };
    // O treino que já estava ali pode ficar, mesmo sem conferir de novo.
    const t = treino === conteudoDe(h) ? { treinoId: h.treinoId, mais: h.mais, propaganda: h.propaganda } : await lerTreino(tx, ator, texto(treino));
    if (t.erro) return t;
    await tx.horario.update({ where: { id: h.id }, data: { ini: novo.ini, fim: novo.fim, treinoId: t.treinoId, mais: t.mais, propaganda: t.propaganda } });
    return { ok: true };
  });
}

// PRO-07
export async function adicionarHorario(banco, ator, { tv: tvId, dia }) {
  return travarGestao(banco, ator, async (tx) => {
    const tv = await acharTV(tx, ator, tvId);
    if (!tv || !ehDia(dia)) return { erro: ERRO_TV };
    const ultimo = await tx.horario.findFirst({ where: { tvId: tv.id, dia, data: null }, orderBy: { fim: "desc" } });
    const ini = ultimo ? ultimo.fim : 6 * 60;
    if (ini >= 1440) return { erro: "O último horário já vai até a meia-noite. Diminua ele antes de adicionar outro." };
    await tx.horario.create({ data: { tvId: tv.id, dia, ini, fim: Math.min(ini + 60, 1440) } });
    return { ok: true };
  });
}

export async function removerHorario(banco, ator, { id }) {
  return travarGestao(banco, ator, async (tx) => {
    const { count } = await tx.horario.deleteMany({ where: { id: texto(id), tv: { academiaId: ator.academiaId } } });
    return count ? { ok: true } : { erro: ERRO_HORARIO };
  });
}

// PRO-08
export async function copiarDia(banco, ator, { tv: tvId, dia }) {
  return travarGestao(banco, ator, async (tx) => {
    const tv = await acharTV(tx, ator, tvId);
    if (!tv || !ehDia(dia)) return { erro: ERRO_TV };
    const base = await tx.horario.findMany({ where: { tvId: tv.id, dia, data: null } });
    if (!base.length) return { erro: "Este dia não tem horários para copiar." };
    const destinos = [0, 1, 2, 3, 4].filter((d) => d !== dia);
    await tx.horario.deleteMany({ where: { tvId: tv.id, data: null, dia: { in: destinos } } });
    await tx.horario.createMany({ data: destinos.flatMap((d) => base.map((h) => ({ tvId: tv.id, dia: d, ini: h.ini, fim: h.fim, treinoId: h.treinoId, mais: h.mais, propaganda: h.propaganda }))) });
    return { ok: true };
  });
}

// PRO-19: a semana, o conteúdo padrão e o que a TV passa. As datas marcadas da outra TV ficam.
export async function copiarParaTV(banco, ator, { tv: deId, para: paraId }) {
  return travarGestao(banco, ator, async (tx) => {
    const [de, para] = [await acharTV(tx, ator, deId), await acharTV(tx, ator, paraId)];
    if (!de || !para || de.id === para.id) return { erro: ERRO_TV };
    const base = await tx.horario.findMany({ where: { tvId: de.id, data: null } });
    if (!base.length) return { erro: "Esta TV não tem horários para copiar." };
    await tx.horario.deleteMany({ where: { tvId: para.id, data: null } });
    await tx.horario.createMany({ data: base.map(({ dia, ini, fim, treinoId, mais, propaganda }) => ({ tvId: para.id, dia, ini, fim, treinoId, mais, propaganda })) });
    await tx.tV.update({ where: { id: para.id }, data: { uso: de.uso, padraoTreinoId: de.padraoTreinoId, padraoMais: de.padraoMais, padraoPropaganda: de.padraoPropaganda } });
    return { ok: true };
  });
}

// PRO-10
export async function mudarPadrao(banco, ator, { tv: tvId, treino }) {
  return travarGestao(banco, ator, async (tx) => {
    const tv = await acharTV(tx, ator, tvId);
    if (!tv) return { erro: ERRO_TV };
    const t = await lerTreino(tx, ator, texto(treino));
    if (t.erro) return t;
    await tx.tV.update({ where: { id: tv.id }, data: { padraoTreinoId: t.treinoId, padraoMais: t.mais, padraoPropaganda: t.propaganda } });
    return { ok: true };
  });
}

// ENV-08: envia a versão atual e marca o horário, na semana ou em uma data. TV sem conexão pode.
export async function agendarTreino(banco, ator, { id, versao, tvs, duasTelas, umBloco, ads, mais: outros, quando, dia, data, ini, fim }, { agora = new Date() } = {}) {
  const ids = Array.isArray(tvs) ? [...new Set(tvs.map(texto))] : [];
  if (!ids.length) return { erro: "Escolha pelo menos uma TV." };
  return travarGestao(banco, ator, async (tx) => {
    const t = await travarTreino(tx, ator, id);
    if (!t || t.arquivadoEm) return { erro: NAO_ACHOU };
    const escolhidas = await tx.tV.findMany({ where: { id: { in: ids }, academiaId: ator.academiaId }, orderBy: { nome: "asc" } });
    if (escolhidas.length !== ids.length) return { erro: ERRO_TV };
    const novo = { dia: null, data: null, ini: minutos(ini), fim: minutos(fim, true) };
    const hoje = noFuso(agora, await fusoDa(tx, ator.academiaId));
    if (quando === "semana") {
      if (!ehDia(dia)) return { erro: "Escolha o dia da semana." };
      novo.dia = dia;
    } else {
      if (!ehData(data)) return { erro: "Escolha a data." };
      if (data < hoje.data || (data === hoje.data && novo.fim !== null && novo.fim <= hoje.min)) return { erro: "Esse horário já passou." };
      novo.data = data;
    }
    for (const tv of escolhidas) {
      const erro = await conflito(tx, tv, novo);
      if (erro) return { erro };
    }
    // Avisa o que da semana fica de fora nessa data (PRO-14).
    const cobertos = novo.data ? await tx.horario.findMany({ where: { tvId: { in: ids }, dia: diaDaData(novo.data), data: null } }) : [];
    const substitui = escolhidas.filter((tv) => cobertos.some((h) => h.tvId === tv.id && bate(h, novo))).map((tv) => tv.nome);
    const { mais, erro: ruim } = await lerMais(tx, ator, outros, t.id);
    if (ruim) return { erro: ruim };
    const r = await gravarEnvio(tx, ator, t, { versao, duasTelas, umBloco }, agora);
    if (r.erro) return r;
    await tx.horario.deleteMany({ where: { tv: { academiaId: ator.academiaId }, data: { lt: hoje.data } } });
    await tx.horario.createMany({ data: escolhidas.map((tv) => ({ tvId: tv.id, ...novo, treinoId: t.id, mais, propaganda: ads === true })) });
    // ADS-17: com um treino marcado, a TV só de propaganda volta à programação, e os anúncios ficam no resto do tempo.
    const voltam = escolhidas.filter(soAds);
    await tx.tV.updateMany({ where: { id: { in: voltam.map((tv) => tv.id) } }, data: { uso: "tudo", padraoTreinoId: null, padraoMais: [], padraoPropaganda: true } });
    if (novo.data) await tx.diaDeTreino.createMany({ data: [{ treinoId: t.id, data: novo.data }], skipDuplicates: true }); // CAL-08
    const quandoTexto = novo.data ? dataCurta(novo.data) : `Toda ${DIAS[novo.dia].toLowerCase()}`.replace(/^Toda (sábado|domingo)$/, "Todo $1");
    return { ok: true, tvs: escolhidas.map((tv) => tv.nome), quando: `${quandoTexto}, ${faixa(novo)}`, substitui, voltam: voltam.map((tv) => tv.nome) };
  });
}

// INI-02: treinos programados de hoje que ainda não terminaram, por horário.
export async function hojeNasTVs(banco, ator, { agora = new Date() } = {}) {
  const [tvs, fuso] = await Promise.all([banco.tV.findMany({ where: { academiaId: ator.academiaId } }), fusoDa(banco, ator.academiaId)]);
  const { hoje, de } = await gradeDeHoje(banco, tvs, agora, fuso);
  const itens = tvs.filter((tv) => !soAds(tv)).flatMap((tv) => de(tv).filter((h) => h.treinoId && h.fim > hoje.min).map((h) => ({ ...h, tv: tv.nome, tvId: tv.id })));
  const treinos = await banco.treino.findMany({ where: { id: { in: itens.flatMap((h) => [h.treinoId, ...h.mais]) } }, select: { id: true, envioAtual: { select: { nome: true } } } });
  const nomes = new Map(treinos.map((t) => [t.id, t.envioAtual?.nome]));
  return itens.filter((h) => nomes.get(h.treinoId)).sort((a, b) => a.ini - b.ini || a.tv.localeCompare(b.tv))
    .map((h) => ({ tv: h.tv, tvId: h.tvId, treinoId: h.treinoId, mais: h.mais, nome: juntar([h.treinoId, ...h.mais].map((id) => nomes.get(id)).filter(Boolean)), ini: h.ini, fim: h.fim, agora: h.ini <= hoje.min }));
}
