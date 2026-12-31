// Aviso no celular com o app fechado (AUL-37), pelo serviço de avisos do próprio navegador.
import * as webpush from "web-push";
import { ENCERRAR_EM, minutos } from "../aula.js";
import { comAcesso } from "./unidades.js";
import { frase } from "../treino.js";
import { endereco as site } from "./correio.js";

const MAX_APARELHOS = 5;
// O endereço vem do aparelho: só os serviços conhecidos, para o servidor não ser usado para chamar outro lugar.
const SERVICOS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/;
const ehServico = (v) => { try { const u = new URL(v); return u.protocol === "https:" && !u.port && !u.username && SERVICOS.test(u.hostname); } catch { return false; } };
const ehChave = (v, bytes) => typeof v === "string" && /^[\w-]+=*$/.test(v) && Buffer.from(v, "base64url").length === bytes;

const quemManda = () => (site().startsWith("https://") ? site() : "https://exemplo.com.br"); // o serviço de avisos exige um endereço https

async function chaves(banco) {
  const tem = await banco.chaveDeAviso.findUnique({ where: { id: 1 } });
  if (tem) return tem;
  const { publicKey, privateKey } = webpush.generateVAPIDKeys();
  // Se outro pedido criou antes, vale a dele.
  await banco.chaveDeAviso.createMany({ data: [{ id: 1, publica: publicKey, privada: privateKey }], skipDuplicates: true });
  return banco.chaveDeAviso.findUnique({ where: { id: 1 } });
}
export const chavePublica = async (banco) => (await chaves(banco)).publica;

export async function mandar(aparelho, chave, recado) {
  await webpush.sendNotification({ endpoint: aparelho.endereco, keys: { p256dh: aparelho.p256dh, auth: aparelho.auth } }, JSON.stringify(recado),
    { vapidDetails: { subject: quemManda(), publicKey: chave.publica, privateKey: chave.privada }, TTL: recado.ttl ?? 3600, urgency: "high", timeout: 8000 });
}

// Devolve em quantos aparelhos chegou. O que não existe mais sai da lista.
async function mandarPara(banco, aparelhos, recado, enviar) {
  if (!aparelhos.length) return 0;
  const chave = await chaves(banco);
  const foi = await Promise.all(aparelhos.map(async (a) => {
    try { await enviar(a, chave, recado); return true; } catch (x) {
      if (x.statusCode === 404 || x.statusCode === 410) await banco.aparelho.deleteMany({ where: { endereco: a.endereco } });
      else console.error("[celular] aviso não enviado:", x.statusCode ?? x.message);
      return false;
    }
  }));
  return foi.filter(Boolean).length;
}

export async function ligarAparelho(banco, ator, dados, { agora = new Date(), enviar = mandar } = {}) {
  const { endpoint: endereco, keys } = dados ?? {};
  if (!ehServico(endereco) || endereco.length > 1000 || !ehChave(keys?.p256dh, 65) || !ehChave(keys?.auth, 16)) return { erro: "Este navegador não aceita avisos. Tente pelo Chrome, ou pelo app na Tela de Início." };
  const novo = { contaId: ator.id, p256dh: keys.p256dh, auth: keys.auth, criadoEm: agora };
  await banco.aparelho.upsert({ where: { endereco }, create: { endereco, ...novo }, update: novo });
  const velhos = await banco.aparelho.findMany({ where: { contaId: ator.id }, orderBy: { criadoEm: "desc" }, skip: MAX_APARELHOS, select: { endereco: true } });
  if (velhos.length) await banco.aparelho.deleteMany({ where: { endereco: { in: velhos.map((v) => v.endereco) } } });
  const chegou = await mandarPara(banco, [{ endereco, ...novo }], { titulo: "Avisos ligados", texto: "Você será avisado aqui se uma aula ficar aberta sem ninguém tocar.", url: "/sistema/conta" }, enviar);
  if (!chegou) { await banco.aparelho.deleteMany({ where: { endereco } }); return { erro: "O aviso de teste não saiu. Tente de novo daqui a pouco." }; }
  return { ok: true };
}
export async function desligarAparelho(banco, ator, endereco) {
  await banco.aparelho.deleteMany({ where: { endereco: String(endereco ?? ""), contaId: ator.id } });
  return { ok: true };
}
export const temAparelho = async (banco, ator, endereco) => !!(await banco.aparelho.findFirst({ where: { endereco: String(endereco ?? ""), contaId: ator.id }, select: { endereco: true } }));

// Ninguém agenda nada: a TV em aula acorda nesta hora e fala com o servidor. A aula vem com `academia.avisoAula` (AUL-38).
export const horaDeAvisar = (aula) => (!aula.academia.avisoAula || aula.avisadaEm >= aula.toqueEm ? null : new Date(aula.toqueEm.getTime() + aula.academia.avisoAula * 60_000));

export async function avisarEsquecida(banco, id, { agora = new Date(), enviar = mandar } = {}) {
  const a = await banco.aula.findUnique({ where: { id }, omit: { blocos: true }, include: { academia: { select: { avisoAula: true } }, tvs: { select: { nome: true }, orderBy: { nome: "asc" } } } });
  if (!a || a.encerradaEm || agora - a.toqueEm >= ENCERRAR_EM || !(horaDeAvisar(a) <= agora) || !horaDeAvisar(a)) return 0;
  // Duas TVs na mesma aula chegam juntas: só a primeira avisa. Um toque no meio também cancela.
  const { count } = await banco.aula.updateMany({ where: { id, encerradaEm: null, toqueEm: a.toqueEm, avisadaEm: a.avisadaEm }, data: { avisadaEm: agora } });
  if (!count) return 0;
  const de = (conta) => banco.aparelho.findMany({ where: { conta } });
  const dono = await de({ id: a.porId, ...comAcesso(a.academiaId, { situacao: "ATIVA" }) });
  const recado = { titulo: "A aula continua?", texto: `${a.nome}: ninguém toca no controle há ${minutos(a.academia.avisoAula)}.${a.tvs.length ? ` ${frase(a.tvs.map((t) => t.nome), "segue", "seguem")} em aula.` : ""}`, url: `/sistema/aulas/${a.id}`, ttl: 7200 };
  return mandarPara(banco, dono.length ? dono : await de(comAcesso(a.academiaId, { situacao: "ATIVA", papel: "GESTAO" })), recado, enviar);
}

// SIT-08: chega a quem é da gestão e ligou os avisos.
export const avisarGestao = async (banco, academiaId, recado, { enviar = mandar } = {}) => mandarPara(banco, await banco.aparelho.findMany({ where: { conta: comAcesso(academiaId, { situacao: "ATIVA", papel: "GESTAO" }) } }), recado, enviar);
// ERR-04
export const avisarEquipe = async (banco, recado, { enviar = mandar } = {}) => mandarPara(banco, await banco.aparelho.findMany({ where: { conta: { equipe: true, situacao: "ATIVA" } } }), recado, enviar);
