import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac, createHash } from "node:crypto";
import { banco, migrar, comGestao, MIN } from "./apoio.js";
import { avisar, chamarTVs, escuta } from "../lib/servidor/aviso.js";
import { sinal, conectarTV, listarTVs } from "../lib/servidor/tvs.js";
import { mudarFuncionamento } from "../lib/servidor/funcionamento.js";
import { adicionarHorario } from "../lib/servidor/programacao.js";

const VARS = { PUSHER_APP_ID: "3", PUSHER_KEY: "chave", PUSHER_SECRET: "segredo", PUSHER_CLUSTER: "sa1" };
const ligar = () => Object.assign(process.env, VARS);
const desligar = () => { for (const k in VARS) delete process.env[k]; };
const as = (h, m = 0, s = 0) => new Date(Date.parse("2026-12-28T03:00:00Z") + (h * 60 + m) * MIN + s * 1000);
let g, tv;
before(migrar);
after(() => { desligar(); return banco.$disconnect(); });
beforeEach(async () => {
  ligar();
  g = await comGestao();
  const { chave, codigo } = await sinal(banco, {}, { agora: as(5) });
  await conectarTV(banco, g, { codigo, nome: "Sala" }, { agora: as(5) });
  tv = { chave, ...(await banco.tV.findFirst()) };
});
const ver = (agora) => sinal(banco, { chave: tv.chave }, { agora });
const conectada = async (agora) => (await listarTVs(banco, g, { agora }))[0].conectada;

test("CON-24 o aviso é assinado, vai só para as TVs pedidas e não leva conteúdo nem segredo", async () => {
  let pedido;
  await avisar(["a", "b"], { agora: as(6), pedir: async (url, o) => { pedido = { url: new URL(url), ...o }; return { ok: true }; } });
  const q = pedido.url.searchParams;
  assert.equal(pedido.url.origin + pedido.url.pathname, "https://api-sa1.pusher.com/apps/3/events");
  assert.deepEqual(JSON.parse(pedido.body), { name: "mudou", data: "{}", channels: ["tv-a", "tv-b"] });
  assert.equal(q.get("body_md5"), createHash("md5").update(pedido.body).digest("hex"));
  const base = `POST\n/apps/3/events\nauth_key=chave&auth_timestamp=${as(6) / 1000}&auth_version=1.0&body_md5=${q.get("body_md5")}`;
  assert.equal(q.get("auth_signature"), createHmac("sha256", "segredo").update(base).digest("hex"));
  assert.ok(!pedido.url.href.includes("segredo") && !JSON.stringify(escuta("a")).includes("segredo"));
});

test("CON-24 falha do serviço não derruba quem enviou, e sem as variáveis nada é chamado", async () => {
  await avisar(["a"], { pedir: async () => { throw new Error("fora"); } });
  await avisar(["a"], { pedir: async () => ({ ok: false, status: 403 }) });
  desligar();
  await avisar(["a"], { pedir: async () => assert.fail("não devia chamar") });
  const s = await ver(as(6));
  assert.deepEqual([s.escuta, s.acorda, s.espera], [undefined, undefined, 4000]);
});

test("CON-24 a TV só volta na próxima mudança ou na meia hora; o canal é o mesmo antes e depois do código", async () => {
  const cod = await sinal(banco, {}, { agora: as(6) });
  assert.equal(cod.acorda, 600_300, "o código vence antes");
  assert.equal((await sinal(banco, { chave: cod.chave }, { agora: as(6) })).escuta.canal, cod.escuta.canal);
  assert.equal((await ver(as(6, 10))).escuta.canal, `tv-${tv.chaveHash}`);
  assert.equal((await ver(as(6, 10))).acorda, 20 * MIN + 300);
  await adicionarHorario(banco, g, { tv: tv.id, dia: 0 }); // 06:00 às 07:00
  assert.equal((await ver(as(6, 59, 30))).acorda, 30_300);
  const util = { aberta: true, ini: "08:15", fim: "20:05" };
  await mudarFuncionamento(banco, g, Array(7).fill(util));
  assert.deepEqual([(await ver(as(8, 10))).acorda, (await ver(as(20, 1))).acorda], [5 * MIN + 300, 4 * MIN + 300]);
});

test("CON-13 com aviso: a TV quieta é chamada, e só quem não responde aparece sem conexão", async () => {
  await ver(as(6));
  const chamadas = [];
  const chamar = (agora) => chamarTVs(banco, g, { agora, chamar: async (l) => chamadas.push(l) });
  await chamar(as(6, 0, 30));
  assert.equal(chamadas.length, 0, "falou agora há pouco");
  assert.equal(await conectada(as(6, 20)), true);
  await chamar(as(6, 20));
  await chamar(as(6, 20, 5));
  assert.deepEqual(chamadas, [[tv.chaveHash]], "uma chamada basta");
  assert.deepEqual([await conectada(as(6, 20, 9)), await conectada(as(6, 20, 11))], [true, false]);
  await ver(as(6, 21));
  assert.equal(await conectada(as(6, 40)), true);
  assert.equal(await conectada(as(7, 0)), false, "sumiu por mais de 35 minutos");
});

test("CON-24 a TV informa a versão no formato que o Pusher aceita (x.y.z)", async () => {
  const { readFile } = await import("node:fs/promises");
  assert.match(await readFile(new URL("../public/sistema/tv.js", import.meta.url), "utf8"), /protocol=7&client=treino-tv&version=\d+\.\d+\.\d+"/);
});
