"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { obterBanco } from "../../lib/servidor/banco.js";
import * as acesso from "../../lib/servidor/acesso.js";
import * as contas from "../../lib/servidor/contas.js";
import { avisar, avisarTVs, chavesDasTVs } from "../../lib/servidor/aviso.js";
import * as tvs from "../../lib/servidor/tvs.js";
import { trocarConteudo, voltarProgramacao } from "../../lib/servidor/envios.js";
import { aceitarComConta, academiaDoCadastro, trocarUnidade } from "../../lib/servidor/unidades.js";
import { vagaDeProfessor } from "../../lib/servidor/cobranca.js";
import { enviarEmail, temEmail } from "../../lib/servidor/correio.js";
import { aceitar, FALTA_ACEITE, legalNoAr } from "../../lib/servidor/legal.js";
import { anotar } from "../../lib/servidor/erros.js";
import { erroEmail, limparEmail } from "../../lib/servidor/validacao.js";
import { apagarCodigo, contaAtual, exigirConta, exigirGestao, guardarCodigo, lerCodigo } from "../../lib/servidor/sessao.js";

// Depois da resposta: nem a demora nem uma falha de e-mail revelam se a conta existe.
const semEsperar = (fazer) => after(async () => {
  try { await fazer(); } catch (e) { await anotar("e-mail de acesso", e); }
});
const correio = { enviar: async (carta) => semEsperar(() => enviarEmail(carta)) };

export async function entrar(_, form) {
  const r = await acesso.entrar(obterBanco(), { email: form.get("email"), senha: form.get("senha") });
  if (r.erro) return { erro: r.erro, email: String(form.get("email") ?? "") };
  await guardarCodigo(r.codigo);
  const convite = String(form.get("codigo") ?? "");
  redirect(/^[\w-]{10,200}$/.test(convite) ? `/sistema/convite?codigo=${convite}` : "/sistema"); // UNI-06
}

export async function sair() {
  await acesso.sair(obterBanco(), await lerCodigo());
  await apagarCodigo();
  redirect("/sistema/entrar");
}

export async function criarConta(_, form) {
  const dados = { nome: form.get("nome"), email: form.get("email"), senha: form.get("senha"), unidade: form.get("codigo") || undefined };
  const { limpo, erro } = acesso.validarCadastro(dados);
  if (erro) return { erro, nome: limpo.nome, email: limpo.email };
  const banco = obterBanco();
  if (!(await academiaDoCadastro(banco, dados.unidade))) return { erro: acesso.SEM_UNIDADE, nome: limpo.nome, email: limpo.email };
  if (!temEmail()) {
    if ((await legalNoAr(banco)) && form.get("aceita") !== "sim") return { erro: FALTA_ACEITE, nome: limpo.nome, email: limpo.email }; // LEG-04
    const r = await acesso.cadastrarSemEmail(banco, { ...dados, aceita: form.get("aceita") === "sim" });
    return r.erro ? { ...r, nome: limpo.nome, email: limpo.email } : r;
  }
  semEsperar(() => acesso.cadastrar(banco, dados, { enviar: enviarEmail }));
  return { ok: true };
}

export async function confirmarEmail(_, form) {
  return acesso.confirmarEmail(obterBanco(), form.get("codigo"));
}

export async function recuperar(_, form) {
  const email = limparEmail(form.get("email"));
  const erro = erroEmail(email);
  if (erro) return { erro, email };
  const banco = obterBanco();
  semEsperar(() => acesso.pedirNovaSenha(banco, { email }, { enviar: enviarEmail }));
  return { ok: true };
}

export async function trocarSenha(_, form) {
  return acesso.trocarSenha(obterBanco(), { codigo: form.get("codigo"), senha: form.get("senha") });
}

export async function aceitarConvite(_, form) {
  const dados = { codigo: form.get("codigo"), nome: form.get("nome"), email: form.get("email"), senha: form.get("senha"), aceita: form.get("aceita") === "sim" };
  const falta = !dados.aceita && (await legalNoAr(obterBanco())); // LEG-04
  const r = falta ? { erro: FALTA_ACEITE } : await contas.aceitarConvite(obterBanco(), dados);
  return r.ok ? r : { ...r, nome: String(dados.nome ?? ""), email: String(dados.email ?? "") };
}

export async function mudarMinhaSenha(_, form) {
  const ator = await exigirConta();
  if (form.get("nova") !== form.get("repete")) return { erro: "As duas senhas novas estão diferentes." };
  return acesso.mudarMinhaSenha(obterBanco(), ator, { atual: form.get("atual"), nova: form.get("nova"), codigo: await lerCodigo() });
}

export async function mudarConta(_, form) {
  const ator = await exigirGestao(); // ACE-08
  const banco = obterBanco();
  const id = form.get("id");
  const acoes = {
    aprovar: () => contas.responderPedido(banco, ator, { id, aprovar: true }, correio),
    recusar: () => contas.responderPedido(banco, ator, { id, aprovar: false }, correio),
    professor: () => contas.mudarPapel(banco, ator, { id, papel: "PROFESSOR" }),
    gestao: () => contas.mudarPapel(banco, ator, { id, papel: "GESTAO" }),
    edita: () => contas.mudarEnvio(banco, ator, { id, soEdita: true }),
    envia: () => contas.mudarEnvio(banco, ator, { id, soEdita: false }),
    desativar: () => contas.desativar(banco, ator, { id }),
    reativar: () => contas.reativar(banco, ator, { id }),
    link: () => contas.linkDeSenha(banco, ator, { id }),
    convidar: () => contas.convidar(banco, ator, { soEdita: form.get("soEdita") === "sim" }),
  };
  const nome = form.get("acao");
  const r = Object.hasOwn(acoes, nome) ? await acoes[nome]() : { erro: "Ação desconhecida." };
  revalidatePath("/sistema", "layout");
  return r;
}

// ENV-15 e ENV-16: qualquer papel.
export async function trocarTV(_, form) {
  const dados = { tv: form.get("id"), treino: form.get("treino") };
  const ator = await exigirConta();
  const r = await trocarConteudo(obterBanco(), ator, dados);
  if (r.ok) after(() => avisarTVs(obterBanco(), ator.academiaId));
  revalidatePath("/sistema/tvs");
  return r;
}

export async function voltarTV(form) {
  const ator = await exigirConta();
  await voltarProgramacao(obterBanco(), ator, { tv: form.get("id") });
  after(() => avisarTVs(obterBanco(), ator.academiaId));
  revalidatePath("/sistema/tvs");
}

export async function mudarTV(_, form) {
  const ator = await exigirGestao();
  const banco = obterBanco();
  const dados = { id: form.get("id"), nome: form.get("nome"), codigo: form.get("codigo") };
  const acoes = { conectar: tvs.conectarTV, renomear: tvs.renomearTV, desconectar: tvs.desconectarTV };
  const nome = form.get("acao");
  const antes = await chavesDasTVs(banco, ator.academiaId); // a desconectada também precisa saber
  const r = Object.hasOwn(acoes, nome) ? await acoes[nome](banco, ator, dados) : { erro: "Ação desconhecida." };
  if (r.ok) after(async () => avisar([...new Set([...antes, ...(await chavesDasTVs(banco, ator.academiaId))])]));
  revalidatePath("/sistema/tvs");
  // Em erro, devolve o que a pessoa digitou.
  return r.ok ? r : { ...r, nome: String(dados.nome ?? ""), codigo: String(dados.codigo ?? "") };
}

// UNI-05 e 06
export async function mudarUnidade(academiaId) {
  const conta = await contaAtual();
  if (!conta) redirect("/sistema/entrar");
  const r = await trocarUnidade(obterBanco(), conta, { codigo: await lerCodigo(), academiaId });
  if (r.ok) revalidatePath("/sistema", "layout");
  return r;
}
export async function usarConvite(_, form) {
  const conta = await contaAtual();
  if (!conta) redirect("/sistema/entrar");
  const r = await aceitarComConta(obterBanco(), conta, { convite: form.get("codigo"), codigo: await lerCodigo() }, { vaga: vagaDeProfessor });
  if (r.erro) return r;
  revalidatePath("/sistema", "layout");
  redirect("/sistema");
}

// LEG-05
export async function aceitarTermos() {
  const conta = await exigirConta();
  const r = await aceitar(obterBanco(), { contaId: conta.id });
  revalidatePath("/sistema", "layout");
  return r;
}
// ERR-01: a tela quebrou no aparelho. Só de quem está dentro, para ninguém de fora encher a lista.
export async function telaQuebrou({ onde, mensagem }) {
  if (await contaAtual()) await anotar(`tela ${String(onde).split("?")[0].replace(/[0-9a-f-]{16,}/g, "[id]").slice(0, 100)}`, String(mensagem).slice(0, 1000));
}
