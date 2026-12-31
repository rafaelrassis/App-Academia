import { createHash, createHmac } from "node:crypto";
import { anotar } from "./erros.js";

// Avisa as TVs que algo mudou (CON-24), pelo Pusher Channels. O aviso não leva conteúdo: a TV vem buscar.
// Sem as quatro variáveis, tudo segue como antes, com a TV consultando de tempos em tempos.
const conf = () => {
  const { PUSHER_APP_ID: app, PUSHER_KEY: chave, PUSHER_SECRET: segredo, PUSHER_CLUSTER: regiao } = process.env;
  return app && chave && segredo && regiao ? { app, chave, segredo, regiao } : null;
};
export const temAviso = () => !!conf();
export const canalDa = (chaveHash) => `tv-${chaveHash}`;

// O que a TV precisa para ouvir. A chave do Pusher é pública; o segredo nunca sai daqui.
export function escuta(chaveHash) {
  const c = conf();
  return c && { endereco: process.env.PUSHER_ESCUTA ?? `wss://ws-${c.regiao}.pusher.com`, chave: c.chave, canal: canalDa(chaveHash) };
}

export async function avisar(hashes, { agora = new Date(), pedir = fetch } = {}) {
  const c = conf();
  if (!c || !hashes.length) return;
  const corpo = JSON.stringify({ name: "mudou", data: "{}", channels: hashes.slice(0, 100).map(canalDa) });
  const caminho = `/apps/${c.app}/events`;
  const q = `auth_key=${c.chave}&auth_timestamp=${Math.floor(agora / 1000)}&auth_version=1.0&body_md5=${createHash("md5").update(corpo).digest("hex")}`;
  const assinatura = createHmac("sha256", c.segredo).update(`POST\n${caminho}\n${q}`).digest("hex");
  try {
    const r = await pedir(`${process.env.PUSHER_API ?? `https://api-${c.regiao}.pusher.com`}${caminho}?${q}&auth_signature=${assinatura}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: corpo, signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) await anotar("aviso às TVs", `O Pusher recusou: ${r.status}`);
  } catch (e) { await anotar("aviso às TVs", e); } // a TV ainda confere sozinha de vez em quando
}

export const chavesDasTVs = async (banco, academiaId) => (await banco.tV.findMany({ where: { academiaId }, select: { chaveHash: true } })).map((t) => t.chaveHash);
export const avisarTVs = async (banco, academiaId) => { if (temAviso()) await avisar(await chavesDasTVs(banco, academiaId)); };

const QUIETA = 45_000;
// Com aviso a TV quase não fala. Quem abre uma tela que mostra a conexão chama as que estão quietas,
// e a que não responder em 10 segundos aparece sem conexão (CON-13).
export async function chamarTVs(banco, ator, { agora = new Date(), chamar = avisar } = {}) {
  if (!temAviso()) return;
  const quietas = (await banco.tV.findMany({ where: { academiaId: ator.academiaId, vistaEm: { lt: new Date(agora.getTime() - QUIETA) } } }))
    .filter((t) => !(t.chamadaEm > t.vistaEm));
  if (!quietas.length) return;
  await banco.tV.updateMany({ where: { id: { in: quietas.map((t) => t.id) } }, data: { chamadaEm: agora } });
  await chamar(quietas.map((t) => t.chaveHash));
}
