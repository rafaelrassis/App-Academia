import { aplicarTravas, blocosIniciais, chaveModalidade, contarBlocos, copiarBlocos, juntar, LIMITE, limparBlocos, mesmoDocumento, soConteudo } from "../treino.js";
import { limparNome } from "./validacao.js";
import { noFuso } from "../horario.js";
import { ondeEsta, travarTreino } from "./envios.js";
import { fusoDa } from "./noar.js";

const NAO_ACHOU = "Não encontramos esse treino. Atualize a página.";
const texto = (v) => (typeof v === "string" ? v : "");
const COM_AUTOR = { mudadoPor: { select: { id: true, nome: true, papel: true, soEdita: true } }, envioAtual: true };

export async function listarModalidades(banco, ator, { menos } = {}) {
  const l = await banco.treino.findMany({
    where: { academiaId: ator.academiaId, NOT: { id: menos } }, distinct: ["modalidade"], select: { modalidade: true },
  });
  return l.map((t) => t.modalidade).filter((m) => m !== "Geral").sort((a, b) => a.localeCompare(b, "pt-BR"));
}

// TRE-03 e TRE-22
export async function acertarModalidade(banco, ator, digitada, menos) {
  const m = limparNome(digitada).slice(0, LIMITE.modalidade) || "Geral";
  const chave = chaveModalidade(m);
  return ["Geral", ...(await listarModalidades(banco, ator, { menos }))].find((x) => chaveModalidade(x) === chave) ?? m;
}

export function listarTreinos(banco, ator, { arquivados = false } = {}) {
  return banco.treino.findMany({
    where: { academiaId: ator.academiaId, arquivadoEm: arquivados ? { not: null } : null },
    include: { ...COM_AUTOR, dias: { select: { data: true }, orderBy: { data: "asc" } } },
    orderBy: [{ mudadoEm: "desc" }, { id: "asc" }],
  });
}

export const lerTreino = (banco, ator, id) =>
  banco.treino.findFirst({ where: { id: texto(id), academiaId: ator.academiaId }, include: COM_AUTOR });

export async function criarTreino(banco, ator, dados, { agora = new Date() } = {}) {
  const nome = limparNome(dados.nome);
  if (!nome || nome.length > LIMITE.nome) return { erro: "Dê um nome ao treino, com até 80 letras." };
  let blocos = blocosIniciais();
  if (dados.copiaDe) {
    const origem = await lerTreino(banco, ator, dados.copiaDe);
    if (!origem || origem.arquivadoEm) return { erro: "Escolha o treino que quer copiar." };
    blocos = copiarBlocos(limparBlocos(origem.blocos));
  }
  let pdf = {};
  if (dados.pdf) {
    blocos = limparBlocos(dados.pdf.blocos);
    if (!blocos?.length || typeof dados.pdf.texto !== "string") return { erro: "Não deu para importar: algo está fora do formato." };
    blocos = soConteudo(blocos);
    const n = blocos.reduce((s, b) => s + b.exercicios.length, 0);
    pdf = {
      pdfResumo: `${contarBlocos(blocos.length)} e ${n} ${n === 1 ? "exercício lido" : "exercícios lidos"} de ${limparNome(dados.pdf.arquivo).slice(0, 120) || "um PDF"}`,
      pdfTexto: dados.pdf.texto.slice(0, LIMITE.textoPdf),
    };
  }
  const { id } = await banco.treino.create({
    data: {
      ...pdf,
      academiaId: ator.academiaId, nome, blocos, mudadoEm: agora, mudadoPorId: ator.id,
      modalidade: await acertarModalidade(banco, ator, dados.modalidade),
    },
  });
  return { id };
}

// PDF-07. Não mexe em versão nem em quem mudou.
export async function conferirPdf(banco, ator, { id }) {
  await banco.treino.updateMany({ where: { id: texto(id), academiaId: ator.academiaId }, data: { pdfResumo: null, pdfTexto: null } });
  return { ok: true };
}

// Grava só se `versao` ainda for a atual (TRE-18). O nome pode ficar vazio enquanto a pessoa digita.
export async function salvarTreino(banco, ator, dados, { agora = new Date() } = {}) {
  const id = texto(dados?.id);
  const blocos = limparBlocos(dados?.blocos);
  if (!blocos || typeof dados.nome !== "string" || dados.nome.length > LIMITE.nome || !Number.isInteger(dados.versao)) {
    return { erro: "Não deu para salvar: algo está fora do formato." };
  }
  const atual = await lerTreino(banco, ator, id);
  if (!atual) return { erro: NAO_ACHOU };
  if (atual.arquivadoEm) return { erro: "Este treino foi arquivado. Recupere em Arquivados para continuar." };
  const novo = {
    nome: dados.nome, modalidade: await acertarModalidade(banco, ator, dados.modalidade, id),
    blocos: ator.papel === "GESTAO" ? blocos : aplicarTravas(limparBlocos(atual.blocos), blocos), // BLO-08 e BLO-11
  };
  if (novo.blocos.length > LIMITE.blocos) return { erro: `O treino passou de ${LIMITE.blocos} blocos. Remova algum para salvar.` };
  // `blocos` só volta quando a trava mudou o que a pessoa mandou.
  const salvo = (versao, modalidade) => ({ versao, modalidade, ...(!mesmoDocumento(novo, { ...novo, blocos }) && { blocos: novo.blocos }) });
  if (atual.versao === dados.versao) {
    const { count } = await banco.treino.updateMany({
      where: { id, academiaId: ator.academiaId, versao: dados.versao, arquivadoEm: null },
      data: { ...novo, versao: { increment: 1 }, mudadoEm: agora, mudadoPorId: ator.id },
    });
    return count ? salvo(dados.versao + 1, novo.modalidade) : salvarTreino(banco, ator, dados, { agora }); // alguém gravou no meio
  }
  // Repetição de uma gravação que já tinha dado certo.
  if (mesmoDocumento(atual, novo)) return salvo(atual.versao, atual.modalidade);
  return {
    conflito: {
      por: atual.mudadoPor.nome, eu: atual.mudadoPor.id === ator.id,
      versao: atual.versao, nome: atual.nome, modalidade: atual.modalidade, blocos: atual.blocos,
    },
  };
}

// TRE-06 e TRE-20: não mexe em versão nem em quem mudou, para voltar igual.
export function arquivarTreino(banco, ator, { id }, { agora = new Date() } = {}) {
  return banco.$transaction(async (tx) => {
    const t = await travarTreino(tx, ator, id);
    if (!t || t.arquivadoEm) return { erro: NAO_ACHOU };
    // TRE-21
    const tvs = (await ondeEsta(tx, ator, { agora })).get(t.id);
    if (tvs) return { erro: `Este treino está na TV ${juntar(tvs.map((v) => v.nome))}. Troque o conteúdo antes de arquivar.` };
    const { data } = noFuso(agora, await fusoDa(tx, ator.academiaId));
    const presas = await tx.tV.findMany({
      where: { OR: [{ padraoTreinoId: t.id }, { padraoMais: { has: t.id } }, { horarios: { some: { AND: [{ OR: [{ treinoId: t.id }, { mais: { has: t.id } }] }, { OR: [{ data: null }, { data: { gte: data } }] }] } } }] }, orderBy: { nome: "asc" },
    });
    if (presas.length) return { erro: `Este treino está na programação da TV ${juntar(presas.map((v) => v.nome))}. A gestão precisa tirar de lá antes de arquivar.` };
    await tx.treino.update({ where: { id: t.id }, data: { arquivadoEm: agora } });
    return { ok: true };
  });
}

export async function recuperarTreino(banco, ator, { id }) {
  const { count } = await banco.treino.updateMany({
    where: { id: texto(id), academiaId: ator.academiaId, arquivadoEm: { not: null } }, data: { arquivadoEm: null },
  });
  return count ? { ok: true } : { erro: NAO_ACHOU };
}
