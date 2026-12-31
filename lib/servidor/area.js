// Área do aluno (spec 23). Login separado do da equipe: outra tabela, outro cookie (ARE-04).
import { lerMedida, MEDIDAS } from "../aluno.js";
import { ehData, noFuso } from "../horario.js";
import { DURACAO_SESSAO, reservarTentativa } from "./acesso.js";
import { fichaDoAluno } from "./alunos.js";
import { cartas, endereco } from "./correio.js";
import { aceitar } from "./legal.js";
import { alunosEmDia } from "./mensalidades.js";
import { conferirSenha, gerarHash, hashCodigo, novoCodigo } from "./senha.js";
import { erroEmail, erroSenha, limparEmail, limparSenha } from "./validacao.js";

const DIA = 86_400_000, texto = (v) => (typeof v === "string" ? v : "");
const VENCEU = "Este link venceu ou já foi usado. Peça outro para o seu professor.", NAO_CONFERE = "E-mail ou senha não conferem.";
const NAO_ACHOU = { erro: "Não encontramos esse aluno. Atualize a página." };
const meu = (banco, ator, id) => banco.aluno.findFirst({ where: { id: texto(id), academiaId: ator.academiaId, arquivadoEm: null }, select: { id: true, email: true, medidasEm: true, academia: { select: { fuso: true } } } });

// ARE-01 e 02. O link novo derruba o anterior.
export async function linkDeAcesso(banco, ator, { id }, { agora = new Date() } = {}) {
  const a = await meu(banco, ator, id);
  if (!a) return NAO_ACHOU;
  const { codigo, hash } = novoCodigo();
  await banco.$transaction([banco.conviteDeAluno.deleteMany({ where: { alunoId: a.id } }), banco.conviteDeAluno.create({ data: { hash, alunoId: a.id, expiraEm: new Date(agora.getTime() + 7 * DIA) } })]);
  return { ok: true, link: `${endereco()}/aluno/acesso?codigo=${codigo}`, email: a.email };
}
export async function lerAcesso(banco, codigo, { agora = new Date() } = {}) {
  const c = await banco.conviteDeAluno.findUnique({ where: { hash: hashCodigo(texto(codigo)) }, include: { aluno: { select: { nome: true, email: true, arquivadoEm: true, academia: { select: { nome: true } } } } } });
  return !c || c.expiraEm <= agora || c.aluno.arquivadoEm ? null : { nome: c.aluno.nome.split(" ")[0], email: c.aluno.email ?? "", academia: c.aluno.academia.nome };
}
async function abrirSessao(tx, alunoId, agora) {
  const { codigo, hash } = novoCodigo();
  await tx.sessaoDeAluno.deleteMany({ where: { alunoId, expiraEm: { lte: agora } } });
  await tx.sessaoDeAluno.create({ data: { hash, alunoId, expiraEm: new Date(agora.getTime() + DURACAO_SESSAO) } });
  return codigo;
}
export async function criarAcesso(banco, d, { agora = new Date() } = {}) {
  const email = limparEmail(d.email), senha = limparSenha(d.senha), erro = erroEmail(email) ?? erroSenha(senha);
  if (erro) return { erro };
  if (!(await lerAcesso(banco, d.codigo, { agora }))) return { erro: VENCEU };
  const senhaHash = await gerarHash(senha);
  try {
    return await banco.$transaction(async (tx) => {
      const c = await tx.conviteDeAluno.findUnique({ where: { hash: hashCodigo(texto(d.codigo)) } });
      // Quem apaga o convite é quem usa: o segundo clique não acha nada.
      if (!c || !(await tx.conviteDeAluno.deleteMany({ where: { hash: c.hash, expiraEm: { gt: agora } } })).count) return { erro: VENCEU };
      if (!(await tx.aluno.updateMany({ where: { id: c.alunoId, arquivadoEm: null }, data: { email, senhaHash } })).count) return { erro: VENCEU };
      if (d.aceita) await aceitar(tx, { alunoId: c.alunoId }, { agora }); // LEG-04
      await tx.conviteDeAluno.deleteMany({ where: { alunoId: c.alunoId } });
      await tx.tentativaLogin.deleteMany({ where: { email: { in: [`aluno:${email}`, `aluno-senha:${email}`] } } });
      await tx.sessaoDeAluno.deleteMany({ where: { alunoId: c.alunoId } });
      return { ok: true, codigo: await abrirSessao(tx, c.alunoId, agora) };
    });
  } catch (e) {
    if (e.code === "P2002") return { erro: "Outro aluno desta academia já usa esse e-mail. Use outro." };
    throw e;
  }
}
// ARE-11. A resposta é sempre a mesma, para não revelar quem tem conta. O link do professor continua valendo.
export async function recuperarAcesso(banco, d, { agora = new Date(), enviar }) {
  const email = limparEmail(d.email), erro = erroEmail(email);
  if (erro) return { erro };
  if (!(await reservarTentativa(banco, `aluno-senha:${email}`, agora))) return { ok: true };
  const todos = await banco.aluno.findMany({ where: { email, senhaHash: { not: null }, arquivadoEm: null }, select: { id: true, academia: { select: { nome: true } } }, take: 5 });
  await banco.conviteDeAluno.deleteMany({ where: { expiraEm: { lte: agora } } });
  for (const a of todos) {
    const { codigo, hash } = novoCodigo();
    await banco.conviteDeAluno.create({ data: { hash, alunoId: a.id, expiraEm: new Date(agora.getTime() + 3_600_000) } });
    await enviar(cartas.acessoDoAluno(email, { codigo, academia: a.academia.nome }));
  }
  return { ok: true };
}
// ARE-03 e 05
export async function entrarAluno(banco, d, { agora = new Date() } = {}) {
  const email = limparEmail(d.email), senha = limparSenha(d.senha), marca = `aluno:${email}`;
  if (erroEmail(email) || !senha || senha.length > 200) return { erro: NAO_CONFERE };
  if (!(await reservarTentativa(banco, marca, agora))) return { erro: "Muitas tentativas. Espere 15 minutos e tente de novo." };
  const todos = await banco.aluno.findMany({ where: { email, senhaHash: { not: null }, arquivadoEm: null }, select: { id: true, senhaHash: true, academia: { select: { nome: true } } }, orderBy: { criadoEm: "asc" }, take: 5 });
  const certos = [];
  if (!todos.length) await conferirSenha(senha, null);
  for (const a of todos) if (await conferirSenha(senha, a.senhaHash)) certos.push(a);
  if (!certos.length) return { erro: NAO_CONFERE };
  await banco.tentativaLogin.deleteMany({ where: { email: marca } });
  const escolhido = certos.length === 1 ? certos[0] : certos.find((a) => a.id === d.aluno);
  if (!escolhido) return { escolha: certos.map((a) => ({ id: a.id, nome: a.academia.nome })) };
  return { ok: true, codigo: await abrirSessao(banco, escolhido.id, agora) };
}
export async function lerSessaoDeAluno(banco, codigo, { agora = new Date() } = {}) {
  const s = codigo && (await banco.sessaoDeAluno.findUnique({ where: { hash: hashCodigo(codigo) }, include: { aluno: { omit: { senhaHash: true }, include: { academia: { select: { id: true, nome: true, fuso: true, cor: true } } } } } }));
  return !s || s.expiraEm <= agora || s.aluno.arquivadoEm ? null : s.aluno; // ARE-10
}
export const sairAluno = (banco, codigo) => (codigo ? banco.sessaoDeAluno.deleteMany({ where: { hash: hashCodigo(codigo) } }) : null);

const lerMedidas = (banco, alunoId) => banco.medida.findMany({ where: { alunoId }, orderBy: { dia: "desc" }, take: 200, omit: { alunoId: true } });
// O que a área mostra: ficha, histórico, medidas e cobranças.
export async function lerArea(banco, aluno, { agora = new Date() } = {}) {
  await alunosEmDia(banco, { id: aluno.id }, agora);
  const hoje = noFuso(agora, aluno.academia.fuso).data;
  const [ficha, feitos, cargas, medidas, parcelas] = await Promise.all([
    fichaDoAluno(banco, aluno.publico, { agora }),
    banco.treinoFeito.findMany({ where: { alunoId: aluno.id }, orderBy: { dia: "desc" }, take: 200, select: { dia: true, nome: true } }),
    banco.carga.findMany({ where: { alunoId: aluno.id }, orderBy: { dia: "asc" } }),
    aluno.medidasEm ? lerMedidas(banco, aluno.id) : [],
    banco.parcela.findMany({ where: { alunoId: aluno.id, dispensadaEm: null }, orderBy: { venceEm: "desc" }, take: 36 }),
  ]);
  const evolucao = new Map();
  for (const c of cargas) { const x = evolucao.get(c.chave) ?? { nome: c.nome, pontos: [] }; x.nome = c.nome; x.pontos.push([c.dia, c.peso]); evolucao.set(c.chave, x); }
  return { ficha, feitos, evolucao: [...evolucao.values()], medidas, autorizou: !!aluno.medidasEm, parcelas: parcelas.map((p) => ({ id: p.id, titulo: p.titulo, centavos: p.centavos, venceEm: p.venceEm, paga: !!p.pagaEm, atrasada: !p.pagaEm && p.venceEm < hoje })) };
}
// ARE-08: tirar a autorização apaga tudo.
export async function autorizarMedidas(banco, aluno, { sim }, { agora = new Date() } = {}) {
  await banco.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Aluno" WHERE id = ${aluno.id} FOR UPDATE`;
    await tx.aluno.update({ where: { id: aluno.id }, data: { medidasEm: sim === true ? agora : null } });
    if (sim !== true) await tx.medida.deleteMany({ where: { alunoId: aluno.id } });
  });
  return { ok: true };
}

// ARE-09: pela equipe da academia.
export async function medidasDoAluno(banco, ator, { id }) {
  const a = await meu(banco, ator, id);
  return a ? { ok: true, temLogin: !!a.email, autorizou: !!a.medidasEm, medidas: a.medidasEm ? await lerMedidas(banco, a.id) : [] } : NAO_ACHOU;
}
export async function salvarMedida(banco, ator, d, { agora = new Date() } = {}) {
  const a = await meu(banco, ator, d.id), dados = {};
  if (!a) return NAO_ACHOU;
  const hoje = noFuso(agora, a.academia.fuso).data, dia = texto(d.dia) || hoje;
  if (!ehData(dia) || dia > hoje || dia < "2000-01-01") return { erro: "Confira a data." };
  for (const [k, m] of Object.entries(MEDIDAS)) {
    dados[k] = lerMedida(k, d[k]);
    if (dados[k] === undefined) return { erro: `Confira ${m.nome.toLowerCase()}: de ${m.min} a ${m.max} ${m.un}.` };
  }
  if (Object.values(dados).every((v) => v === null)) return { erro: "Preencha pelo menos uma medida." };
  return banco.$transaction(async (tx) => {
    const [{ medidasEm }] = await tx.$queryRaw`SELECT "medidasEm" FROM "Aluno" WHERE id = ${a.id} FOR UPDATE`;
    if (!medidasEm) return { erro: "O aluno ainda não autorizou. Ele autoriza na área dele, em Medidas." };
    await tx.medida.upsert({ where: { alunoId_dia: { alunoId: a.id, dia } }, create: { alunoId: a.id, dia, ...dados }, update: dados });
    return { ok: true };
  });
}
export async function apagarMedida(banco, ator, { id, dia }) {
  const { count } = await banco.medida.deleteMany({ where: { dia: texto(dia), aluno: { id: texto(id), academiaId: ator.academiaId } } });
  return count ? { ok: true } : { erro: "Essa medida já não está mais aqui." };
}
