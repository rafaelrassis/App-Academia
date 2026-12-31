import { conferirSenha, gerarHash, hashCodigo, novoCodigo } from "./senha.js";
import { cartas } from "./correio.js";
import { aceite } from "./legal.js";
import { academiaDoCadastro, escolher, usaveis } from "./unidades.js";
import { erroEmail, erroNome, erroSenha, limparEmail, limparNome, limparSenha } from "./validacao.js";

const MIN = 60_000;
const HORA = 60 * MIN;
const DIA = 24 * HORA;
export const DURACAO_SESSAO = 30 * DIA; // ACE-22
const LIMITE = 5; // ACE-05
const ESPERA = 15 * MIN;
const EMAILS_POR_HORA = 3;
const MAX_PEDIDOS = 50;

const depois = (agora, ms) => new Date(agora.getTime() + ms);
const ERRO_LOGIN = "E-mail ou senha não conferem.";
export const SEM_UNIDADE = "Peça para a gestão da sua academia o link de cadastro.";
const ERRO_LINK = "Este link venceu ou já foi usado. Peça outro.";

// Uma ação por vez para o mesmo e-mail, até o fim da transação.
const trancar = (tx, email) => tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${email}, 0))`;

// ACE-05. Anota a tentativa antes de conferir a senha: assim, pedidos simultâneos também contam.
export function reservarTentativa(banco, email, agora) {
  return banco.$transaction(async (tx) => {
    await trancar(tx, email);
    const ultimas = await tx.tentativaLogin.findMany({ where: { email }, orderBy: { em: "desc" }, take: LIMITE });
    const [recente, antiga] = [ultimas[0], ultimas[LIMITE - 1]];
    if (antiga && recente.em - antiga.em <= ESPERA && agora - recente.em < ESPERA) return false;
    await tx.tentativaLogin.create({ data: { email, em: agora } });
    await tx.tentativaLogin.deleteMany({ where: { em: { lt: depois(agora, -DIA) } } });
    return true;
  });
}

export async function entrar(banco, dados, { agora = new Date() } = {}) {
  const email = limparEmail(dados.email);
  const senha = limparSenha(dados.senha);
  if (erroEmail(email) || !senha || senha.length > 200) return { erro: ERRO_LOGIN };
  if (!(await reservarTentativa(banco, email, agora))) return { erro: "Muitas tentativas. Espere 15 minutos e tente de novo." };

  const conta = await banco.conta.findUnique({ where: { email }, include: { vinculos: true } });
  const cadastro = conta ? null : await banco.cadastro.findFirst({ where: { email, expiraEm: { gt: agora } }, orderBy: { criadoEm: "desc" } });
  if (!(await conferirSenha(senha, (conta ?? cadastro)?.senhaHash))) return { erro: ERRO_LOGIN };

  // Daqui em diante a pessoa provou que a conta é dela: pode saber a situação.
  await banco.tentativaLogin.deleteMany({ where: { email } });
  if (!conta) return { erro: "Confirme seu e-mail pelo link que enviamos." };
  if (!usaveis(conta).length) return { erro: conta.situacao === "RECUSADA" ? "Seu pedido não foi aprovado. Fale com a gestão." : "Sua conta está desativada. Fale com a gestão." };

  const { codigo, hash } = novoCodigo();
  await banco.sessao.deleteMany({ where: { contaId: conta.id, expiraEm: { lte: agora } } });
  await banco.sessao.create({ data: { hash, contaId: conta.id, academiaId: conta.ultimaId, expiraEm: depois(agora, DURACAO_SESSAO) } });
  return { codigo };
}

// Lê papel e situação do banco a cada pedido: mudança da gestão vale na hora (ACE-10).
export async function lerSessao(banco, codigo, { agora = new Date() } = {}) {
  if (!codigo) return null;
  const sessao = await banco.sessao.findUnique({
    where: { hash: hashCodigo(codigo) },
    include: { conta: { omit: { senhaHash: true }, include: { academia: true, foto: { select: { id: true } }, vinculos: { include: { academia: true } } } } },
  });
  if (!sessao || sessao.expiraEm <= agora) return null;
  return escolher(sessao.conta, sessao.academiaId); // UNI-02 e 05
}

export async function sair(banco, codigo) {
  if (codigo) await banco.sessao.deleteMany({ where: { hash: hashCodigo(codigo) } });
}

export function validarCadastro(dados) {
  const limpo = { nome: limparNome(dados.nome), email: limparEmail(dados.email), senha: limparSenha(dados.senha) };
  return { limpo, erro: erroNome(limpo.nome) ?? erroEmail(limpo.email) ?? erroSenha(limpo.senha) };
}

export async function cadastrar(banco, dados, { agora = new Date(), enviar }) {
  const { limpo: { nome, email, senha }, erro } = validarCadastro(dados);
  if (erro) return { erro };
  const senhaHash = await gerarHash(senha);
  const carta = await banco.$transaction(async (tx) => {
    await trancar(tx, email);
    await tx.cadastro.deleteMany({ where: { expiraEm: { lte: agora } } });
    const enviados = await tx.cadastro.count({ where: { email, criadoEm: { gt: depois(agora, -HORA) } } });
    if (enviados >= EMAILS_POR_HORA) return null;
    const academia = await academiaDoCadastro(tx, dados.unidade); // UNI-07
    if (!academia) return null;
    const { codigo, hash } = novoCodigo();
    // Com conta, o registro serve só para contar os e-mails: o código nunca é enviado.
    await tx.cadastro.create({ data: { hash, academiaId: academia.id, nome, email, senhaHash, criadoEm: agora, expiraEm: depois(agora, DIA) } });
    const existe = await tx.conta.findUnique({ where: { email }, select: { id: true } });
    return existe ? cartas.jaTemConta(email) : cartas.confirmar(email, codigo);
  });
  if (carta) await enviar(carta);
  return { ok: true };
}

// ACE-23: sem envio de e-mail, o pedido vai direto para a gestão. Quem já tem conta vê a mesma resposta (ACE-20).
export async function cadastrarSemEmail(banco, dados, { agora = new Date() } = {}) {
  const { limpo: { nome, email, senha }, erro } = validarCadastro(dados);
  if (erro) return { erro };
  const senhaHash = await gerarHash(senha);
  return banco.$transaction(async (tx) => {
    await trancar(tx, email);
    const academia = await academiaDoCadastro(tx, dados.unidade); // UNI-07
    if (!academia) return { erro: SEM_UNIDADE };
    // O formulário é público: um limite evita encher a lista da gestão.
    if ((await tx.conta.count({ where: { academiaId: academia.id, situacao: "AGUARDANDO" } })) >= MAX_PEDIDOS) {
      return { erro: "Há muitos pedidos esperando resposta. Fale com a gestão da academia." };
    }
    if (!(await tx.conta.findUnique({ where: { email }, select: { id: true } }))) {
      await tx.conta.create({ data: { academiaId: academia.id, nome, email, senhaHash, criadaEm: agora, ...(dados.aceita && { aceites: aceite(agora) }) } });
    }
    return { ok: true };
  });
}

export async function confirmarEmail(banco, codigo, { agora = new Date() } = {}) {
  const hash = hashCodigo(String(codigo ?? ""));
  const achado = await banco.cadastro.findUnique({ where: { hash } });
  if (!achado) return { erro: ERRO_LINK };
  return banco.$transaction(async (tx) => {
    await trancar(tx, achado.email);
    const cadastro = await tx.cadastro.findUnique({ where: { hash } });
    if (!cadastro || cadastro.expiraEm <= agora) return { erro: ERRO_LINK };
    if (await tx.conta.findUnique({ where: { email: cadastro.email }, select: { id: true } })) return { erro: ERRO_LINK };
    const { academiaId, nome, email, senhaHash } = cadastro;
    await tx.conta.create({ data: { academiaId, nome, email, senhaHash, criadaEm: agora } });
    await tx.cadastro.deleteMany({ where: { email } });
    return { ok: true };
  });
}

export async function pedirNovaSenha(banco, dados, { agora = new Date(), enviar }) {
  const email = limparEmail(dados.email);
  const erro = erroEmail(email);
  if (erro) return { erro };
  const codigo = await banco.$transaction(async (tx) => {
    await trancar(tx, email);
    const conta = await tx.conta.findUnique({ where: { email }, include: { vinculos: true } });
    if (!conta || !usaveis(conta).length) return null;
    await tx.novaSenha.deleteMany({ where: { contaId: conta.id, expiraEm: { lte: agora } } });
    if ((await tx.novaSenha.count({ where: { contaId: conta.id } })) >= EMAILS_POR_HORA) return null;
    const novo = novoCodigo();
    await tx.novaSenha.create({ data: { hash: novo.hash, contaId: conta.id, criadaEm: agora, expiraEm: depois(agora, HORA) } });
    return novo.codigo;
  });
  if (codigo) await enviar(cartas.novaSenha(email, codigo));
  return { ok: true };
}

// ACE-24. A tentativa errada conta como no login (ACE-05).
export async function mudarMinhaSenha(banco, ator, { atual, nova, codigo }, { agora = new Date() } = {}) {
  const senha = limparSenha(nova), antiga = limparSenha(atual);
  if (!antiga || antiga.length > 200) return { erro: "Informe a senha atual." };
  const erro = erroSenha(senha);
  if (erro) return { erro };
  if (senha === antiga) return { erro: "A senha nova precisa ser diferente da atual." };
  const { email } = ator;
  if (!(await reservarTentativa(banco, email, agora))) return { erro: "Muitas tentativas. Espere 15 minutos e tente de novo." };
  const conta = await banco.conta.findUnique({ where: { id: ator.id } });
  if (!(await conferirSenha(antiga, conta?.senhaHash))) return { erro: "A senha atual não confere." };
  const senhaHash = await gerarHash(senha);
  return banco.$transaction(async (tx) => {
    // Se a senha mudou enquanto isso, por outro aparelho, esta troca não vale.
    const { count } = await tx.conta.updateMany({ where: { id: conta.id, senhaHash: conta.senhaHash }, data: { senhaHash } });
    if (!count) return { erro: "A senha atual não confere." };
    await tx.novaSenha.deleteMany({ where: { contaId: conta.id } });
    await tx.sessao.deleteMany({ where: { contaId: conta.id, hash: { not: hashCodigo(String(codigo ?? "")) } } });
    await tx.tentativaLogin.deleteMany({ where: { email } });
    return { ok: true };
  });
}

export async function trocarSenha(banco, { codigo, senha }, { agora = new Date() } = {}) {
  const nova = limparSenha(senha);
  const erro = erroSenha(nova);
  if (erro) return { erro };
  const senhaHash = await gerarHash(nova);
  return banco.$transaction(async (tx) => {
    const hash = hashCodigo(String(codigo ?? ""));
    const pedido = await tx.novaSenha.findUnique({ where: { hash }, include: { conta: { include: { vinculos: true } } } });
    if (!pedido || !usaveis(pedido.conta).length) return { erro: ERRO_LINK };
    // Quem apaga o pedido é quem usa o link: o segundo clique não acha nada (ACE-04).
    const { count } = await tx.novaSenha.deleteMany({ where: { hash, expiraEm: { gt: agora } } });
    if (!count) return { erro: ERRO_LINK };
    await tx.conta.update({ where: { id: pedido.contaId }, data: { senhaHash } });
    await tx.novaSenha.deleteMany({ where: { contaId: pedido.contaId } });
    await tx.sessao.deleteMany({ where: { contaId: pedido.contaId } });
    await tx.tentativaLogin.deleteMany({ where: { email: pedido.conta.email } });
    return { ok: true };
  });
}
