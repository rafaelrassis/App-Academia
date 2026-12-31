// O que só a equipe do Treino na TV faz com as academias (UNI-09, 11 e 12).
import { link } from "./correio.js";
import { novoCodigo } from "./senha.js";
import { novoLinkDeSenha, VALE } from "./contas.js";
import { contarAcessos } from "./unidades.js";
import { dadosDaSituacao, daEquipe, lerRegra } from "./cobranca.js";
import { noFuso } from "../horario.js";
import { lerTelefone } from "../aluno.js";
import { situacaoDe } from "../cobranca.js";
import { dadosDeIndicacao } from "./indicacao.js";
import { limparEmail, limparNome } from "./validacao.js";

const comoEquipe = async (banco, ator, fazer) => ((await daEquipe(banco, ator)) ? banco.$transaction(fazer) : { erro: "Essa área é da equipe." });
const texto = (v) => (typeof v === "string" ? v : "");

// UNI-12: números, sem treino, anúncio nem conta por dentro.
export async function listarAcademias(banco, ator, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return null;
  const l = await banco.academia.findMany({ select: { id: true, nome: true, planoId: true, testeAte: true, testeDias: true, contato: true, razao: true, documento: true, emailNota: true, indicadaPorId: true, fuso: true, venceDia: true, criadaEm: true, _count: { select: { tvs: true } }, aulas: { select: { comecaEm: true }, orderBy: { comecaEm: "desc" }, take: 1 } }, orderBy: [{ nome: "asc" }, { id: "asc" }] });
  const regra = await lerRegra(banco);
  return Promise.all(l.map(async (a) => ({ id: a.id, nome: a.nome, planoId: a.planoId ?? "", situacao: situacaoDe(a, noFuso(agora, a.fuso).data, regra), venceDia: a.venceDia, dados: { contato: a.contato, razao: a.razao, documento: a.documento, emailNota: a.emailNota }, indicadaPor: a.indicadaPorId ?? "", tvs: a._count.tvs, contas: await contarAcessos(banco, a.id, { situacao: "ATIVA" }), gestao: (await contarAcessos(banco, a.id, { situacao: "ATIVA", papel: "GESTAO" })) > 0, ultimaAula: a.aulas[0]?.comecaEm ?? null })));
}

async function conviteDeGestao(tx, academiaId, agora) {
  await tx.convite.deleteMany({ where: { academiaId, papel: "GESTAO" } }); // só o último link vale
  const { codigo, hash } = novoCodigo();
  await tx.convite.create({ data: { hash, academiaId, papel: "GESTAO", criadoEm: agora, expiraEm: new Date(agora.getTime() + VALE.convite) } });
  return { ok: true, link: link("convite", codigo) };
}
// UNI-11
export const abrirAcademia = (banco, ator, { nome: n, plano = "teste", dias, contato: c = "", indicadaPor }, { agora = new Date() } = {}) => comoEquipe(banco, ator, async (tx) => {
  const nome = limparNome(n);
  if (!nome || nome.length > 60) return { erro: "Informe o nome da academia, com até 60 letras." };
  const contato = lerTelefone(c);
  if (contato === null) return { erro: "Confira o WhatsApp: DDD e número, como (11) 99999-8888." };
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(1)`; // dois cliques criam uma só
  if (await tx.academia.findFirst({ where: { nome: { equals: nome, mode: "insensitive" } }, select: { id: true } })) return { erro: "Já existe uma academia com esse nome. Se for outra unidade, ponha o bairro." };
  const s = await dadosDaSituacao(tx, { fuso: "America/Sao_Paulo", venceDia: 10 }, { plano, dias, indicada: !!indicadaPor }, { agora }); // COB-10
  if (s.erro) return s;
  const i = await dadosDeIndicacao(tx, null, indicadaPor); // IND-05
  if (i.erro) return i;
  const { id } = await tx.academia.create({ data: { nome, contato, criadaEm: agora, ...s.data, ...i.data } });
  return conviteDeGestao(tx, id, agora);
});
export const linkDeGestao = (banco, ator, { id }, { agora = new Date() } = {}) => comoEquipe(banco, ator, async (tx) => (
  (await tx.academia.findUnique({ where: { id: texto(id) }, select: { id: true } })) ? conviteDeGestao(tx, texto(id), agora) : { erro: "Não encontramos essa academia. Atualize a página." }
));
// UNI-09
export const linkDeSenhaPelaEquipe = (banco, ator, { email }, { agora = new Date() } = {}) => comoEquipe(banco, ator, async (tx) => {
  const c = await tx.conta.findUnique({ where: { email: limparEmail(email) }, select: { id: true, equipe: true } });
  if (!c || c.equipe) return { erro: "Não dá para gerar link para esse e-mail. Confira se a pessoa já tem conta." };
  return novoLinkDeSenha(tx, c.id, agora);
});
