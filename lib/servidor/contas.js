import { gerarHash, hashCodigo, novoCodigo } from "./senha.js";
import { cartas, link } from "./correio.js";
import { validarCadastro } from "./acesso.js";
import { aceite } from "./legal.js";
import { acessoNa, acessosDa, contarAcessos, cuidaDeTodas, mudarAcesso, usaveis } from "./unidades.js";
import { vagaDeProfessor } from "./cobranca.js";

export const SO_GESTAO = "Essa área é da gestão.";
const NAO_ACHOU = "Não encontramos esse item. Atualize a página.";
const ehGestao = (c) => c?.papel === "GESTAO" && c.situacao === "ATIVA";
const texto = (v) => (typeof v === "string" ? v : "");

// Tranca a academia e confere de novo quem pede (ACE-08 e 11).
export function travarGestao(banco, ator, fazer) {
  return banco.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Academia" WHERE id = ${ator.academiaId} FOR UPDATE`;
    if (!ehGestao(await acessoNa(tx, ator.id, ator.academiaId))) return { erro: SO_GESTAO };
    return fazer(tx);
  });
}

// Só enxerga contas da própria academia (ACE-13).
const comoGestao = (banco, ator, id, fazer) => travarGestao(banco, ator, async (tx) => {
  const alvo = await acessoNa(tx, id, ator.academiaId);
  return alvo ? fazer(tx, alvo) : { erro: NAO_ACHOU };
});

async function ultimaGestao(tx, alvo) {
  if (!ehGestao(alvo)) return false;
  return (await contarAcessos(tx, alvo.academiaId, { papel: "GESTAO", situacao: "ATIVA" })) <= 1;
}
// UNI-08: a sessão só cai se a pessoa ficou sem nenhuma unidade.
async function soltarSessoes(tx, id) {
  const c = await tx.conta.findUnique({ where: { id }, include: { vinculos: true } });
  if (!usaveis(c).length) await tx.sessao.deleteMany({ where: { contaId: id } });
}
const ERRO_ULTIMA = "A academia precisa de pelo menos uma conta de gestão ativa.";

export async function listarContas(banco, ator) {
  if (!ehGestao(ator)) throw new Error(SO_GESTAO);
  const l = await acessosDa(banco, ator.academiaId, { omit: { senhaHash: true }, include: { foto: { select: { id: true } } } });
  return l.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR") || a.criadaEm - b.criadaEm);
}

export async function contarPedidos(banco, ator) {
  if (!ehGestao(ator)) return 0;
  return banco.conta.count({ where: { academiaId: ator.academiaId, situacao: "AGUARDANDO" } });
}

export async function responderPedido(banco, ator, { id, aprovar }, { enviar }) {
  let carta = null;
  const r = await comoGestao(banco, ator, id, async (tx, alvo) => {
    const pode = alvo.situacao === "AGUARDANDO" || (aprovar && alvo.situacao === "RECUSADA");
    if (!pode) return { erro: "Este pedido já foi respondido." };
    const semVaga = aprovar && (await vagaDeProfessor(tx, ator.academiaId)); // COB-03
    if (semVaga) return { erro: semVaga };
    await mudarAcesso(tx, alvo, aprovar ? { situacao: "ATIVA", papel: "PROFESSOR" } : { situacao: "RECUSADA" });
    if (!aprovar) await soltarSessoes(tx, alvo.id);
    carta = aprovar ? cartas.aprovado(alvo.email) : cartas.recusado(alvo.email);
    return { ok: true };
  });
  if (carta) await enviar(carta);
  return r;
}

export async function mudarPapel(banco, ator, { id, papel }) {
  return comoGestao(banco, ator, id, async (tx, alvo) => {
    if (!["PROFESSOR", "GESTAO"].includes(papel)) return { erro: "Escolha professor ou gestão." };
    if (alvo.situacao !== "ATIVA") return { erro: "Só conta ativa muda de papel." };
    if (papel === "PROFESSOR" && (await ultimaGestao(tx, alvo))) return { erro: ERRO_ULTIMA };
    await mudarAcesso(tx, alvo, { papel, ...(papel === "GESTAO" && { soEdita: false }) });
    return { ok: true };
  });
}

// ACE-27
export async function mudarEnvio(banco, ator, { id, soEdita }) {
  return comoGestao(banco, ator, id, async (tx, alvo) => {
    if (alvo.situacao !== "ATIVA" || alvo.papel !== "PROFESSOR") return { erro: "Só professor com conta ativa pode ficar como Só edita." };
    await mudarAcesso(tx, alvo, { soEdita: soEdita === true });
    return { ok: true };
  });
}

export async function desativar(banco, ator, { id }) {
  return comoGestao(banco, ator, id, async (tx, alvo) => {
    if (alvo.situacao !== "ATIVA") return { erro: "Esta conta não está ativa." };
    if (await ultimaGestao(tx, alvo)) return { erro: ERRO_ULTIMA };
    await mudarAcesso(tx, alvo, { situacao: "DESATIVADA" });
    await soltarSessoes(tx, alvo.id);
    return { ok: true };
  });
}

export async function reativar(banco, ator, { id }) {
  return comoGestao(banco, ator, id, async (tx, alvo) => {
    if (alvo.situacao !== "DESATIVADA") return { erro: "Esta conta não está desativada." };
    const semVaga = alvo.papel === "PROFESSOR" && (await vagaDeProfessor(tx, ator.academiaId)); // COB-03
    if (semVaga) return { erro: semVaga };
    await mudarAcesso(tx, alvo, { situacao: "ATIVA" });
    return { ok: true };
  });
}

const HORA = 60 * 60_000, MAX_CONVITES = 20;
export const VALE = { convite: 7 * 24 * HORA, senha: 24 * HORA };

// ACE-25: um link por pessoa, que entra já aprovada, como professor.
export function convidar(banco, ator, { soEdita = false, agora = new Date() } = {}) {
  return travarGestao(banco, ator, async (tx) => {
    const { academiaId } = ator;
    await tx.convite.deleteMany({ where: { academiaId, expiraEm: { lte: agora } } });
    if ((await tx.convite.count({ where: { academiaId } })) >= MAX_CONVITES) return { erro: `Já existem ${MAX_CONVITES} convites sem uso. Eles vencem em 7 dias.` };
    const { codigo, hash } = novoCodigo();
    await tx.convite.create({ data: { hash, academiaId, soEdita, criadoEm: agora, expiraEm: new Date(agora.getTime() + VALE.convite) } });
    return { ok: true, link: link("convite", codigo) };
  });
}
const ERRO_CONVITE = "Este convite venceu ou já foi usado. Peça outro para a gestão.";
export async function lerConvite(banco, codigo, { agora = new Date() } = {}) {
  const c = await banco.convite.findUnique({ where: { hash: hashCodigo(String(codigo ?? "")) }, include: { academia: { select: { nome: true } } } });
  return c && c.expiraEm > agora ? { academia: c.academia.nome, papel: c.papel, soEdita: c.soEdita } : null;
}
export async function aceitarConvite(banco, dados, { agora = new Date() } = {}) {
  const { limpo: { nome, email, senha }, erro } = validarCadastro(dados);
  if (erro) return { erro };
  if (!(await lerConvite(banco, dados.codigo, { agora }))) return { erro: ERRO_CONVITE };
  const senhaHash = await gerarHash(senha);
  try {
    return await banco.$transaction(async (tx) => {
      const c = await tx.convite.findUnique({ where: { hash: hashCodigo(String(dados.codigo)) } });
      if (c?.papel === "PROFESSOR") {
        await tx.$queryRaw`SELECT id FROM "Academia" WHERE id = ${c.academiaId} FOR UPDATE`;
        const semVaga = await vagaDeProfessor(tx, c.academiaId); // COB-03: o convite continua valendo
        if (semVaga) return { erro: semVaga };
      }
      const { count } = await tx.convite.deleteMany({ where: { hash: c?.hash ?? "", expiraEm: { gt: agora } } });
      if (!count) return { erro: ERRO_CONVITE };
      await tx.conta.create({ data: { academiaId: c.academiaId, nome, email, senhaHash, criadaEm: agora, papel: c.papel, soEdita: c.soEdita, situacao: "ATIVA", ...(dados.aceita && { aceites: aceite(agora) }) } });
      return { ok: true };
    });
  } catch (e) {
    // O convite continua valendo.
    if (e.code === "P2002") return { erro: "Este e-mail não pode ser usado. Se você já tem conta, toque em Já tenho conta para usar o convite com ela." };
    throw e;
  }
}

// ACE-26: a gestão entrega o link em mãos. A conta da equipe fica de fora, porque enxerga documentos de outras academias.
export async function linkDeSenha(banco, ator, { id }, { agora = new Date() } = {}) {
  return comoGestao(banco, ator, id, async (tx, alvo) => {
    if (alvo.id === ator.id) return { erro: "Para a sua conta, use Minha conta." };
    if (alvo.situacao !== "ATIVA" || alvo.equipe) return { erro: "Não dá para gerar link para esta conta." };
    if (!(await cuidaDeTodas(tx, ator, alvo))) return { erro: "Esta pessoa também trabalha em outra unidade. Peça o link para a equipe do Treino na TV." }; // UNI-09
    return novoLinkDeSenha(tx, alvo.id, agora);
  });
}
export async function novoLinkDeSenha(tx, contaId, agora) {
  await tx.novaSenha.deleteMany({ where: { contaId } }); // o link anterior deixa de valer
  const { codigo, hash } = novoCodigo();
  await tx.novaSenha.create({ data: { hash, contaId, criadaEm: agora, expiraEm: new Date(agora.getTime() + VALE.senha) } });
  return { ok: true, link: link("nova-senha", codigo) };
}

// ACE-21
export async function instalar(banco, dados) {
  const { limpo, erro } = validarCadastro(dados);
  const nomeAcademia = texto(dados.academia).trim();
  if (erro) throw new Error(erro);
  if (!nomeAcademia) throw new Error("Informe o nome da academia.");
  const senhaHash = await gerarHash(limpo.senha);
  return banco.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(1)`;
    if (await tx.academia.count()) throw new Error("O sistema já foi instalado.");
    const academia = await tx.academia.create({ data: { nome: nomeAcademia } });
    return tx.conta.create({
      data: { academiaId: academia.id, nome: limpo.nome, email: limpo.email, senhaHash, papel: "GESTAO", situacao: "ATIVA" },
      omit: { senhaHash: true },
    });
  });
}
