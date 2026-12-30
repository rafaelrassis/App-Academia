import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { createECDH, randomBytes } from "node:crypto";
import { banco, migrar, comGestao, MIN, SENHA } from "./apoio.js";
import { entrar, lerSessao } from "../lib/servidor/acesso.js";
import { listarContas, mudarEnvio, mudarPapel } from "../lib/servidor/contas.js";
import { fotoDaConta, salvarFotoDaConta, salvarPerfil } from "../lib/servidor/perfil.js";
import { sinal, conectarTV } from "../lib/servidor/tvs.js";
import { criarTreino, lerTreino, salvarTreino } from "../lib/servidor/treinos.js";
import { desfazerEnvio, enviarTreino, trocarConteudo, voltarProgramacao } from "../lib/servidor/envios.js";
import { comandarAula, iniciarAula, lerAula } from "../lib/servidor/aulas.js";
import { mudarAvisoDaAula } from "../lib/servidor/casa.js";
import { mandarRecado, tirarRecado } from "../lib/servidor/recado.js";
import { atualizarUsos, salvarBloco, listarBlocos, usosDoBloco } from "../lib/servidor/blocos.js";
import { avisarEsquecida, chavePublica, desligarAparelho, ligarAparelho, temAparelho } from "../lib/servidor/celular.js";
import { salvarAnuncio, removerAnuncio, listarAnuncios } from "../lib/servidor/anuncios.js";
import { lerComprovante } from "../lib/servidor/exibicoes.js";
import { lerRelatorio } from "../lib/servidor/relatorio.js";

let g, prof, tv, chave, A;
const T0 = new Date("2026-12-30T13:00:00Z"); // quarta, 10h em São Paulo
const mais = (min) => new Date(T0.getTime() + min * MIN);
const JPG = (n) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(n, 1)]).toString("base64");
const B = { id: "b", nome: "Força", formato: "Séries", minutos: 10, exercicios: [{ id: "x", nome: "Supino", prescricao: "4 × 10" }] };
before(migrar);
after(() => banco.$disconnect());
beforeEach(async () => {
  await banco.chaveDeAviso.deleteMany();
  g = await comGestao();
  prof = await banco.conta.create({ data: { nome: "Lucas Prado", email: "l@um.com", senhaHash: "x.y", academiaId: g.academiaId, situacao: "ATIVA" } });
  const c = await sinal(banco, {}, { agora: T0 });
  chave = c.chave;
  assert.ok((await conectarTV(banco, g, { nome: "Sala 1", codigo: c.codigo }, { agora: T0 })).ok);
  tv = await banco.tV.findFirst();
  A = (await criarTreino(banco, g, { nome: "WOD" }, { agora: T0 })).id;
  assert.ok((await salvarTreino(banco, g, { ...(await lerTreino(banco, g, A)), blocos: [B] }, { agora: T0 })).versao);
});
const de = (conta) => banco.conta.findUnique({ where: { id: conta.id } });

test("ACE-27: só a gestão limita, o servidor recusa tudo que mexe na TV, e editar continua", async () => {
  assert.match((await mudarEnvio(banco, prof, { id: prof.id, soEdita: false })).erro, /gestão/);
  assert.match((await mudarEnvio(banco, g, { id: g.id, soEdita: true })).erro, /Só professor/);
  const aula = await iniciarAula(banco, prof, { treino: A, versao: 2, tvs: [tv.id], contagem: 0 }, { agora: T0 });
  assert.ok(aula.ok);
  assert.ok((await mudarEnvio(banco, g, { id: prof.id, soEdita: true })).ok);
  prof = await de(prof);
  const nao = [
    comandarAula(banco, prof, { id: aula.id, acao: "pausar" }, { agora: T0 }), iniciarAula(banco, prof, { treino: A, versao: 2, tvs: [tv.id], contagem: 0 }, { agora: T0 }),
    enviarTreino(banco, prof, { id: A, versao: 2, tvs: [tv.id] }, { agora: T0 }), desfazerEnvio(banco, prof, { id: A }), trocarConteudo(banco, prof, { tv: tv.id, treino: "" }, { agora: T0 }),
    voltarProgramacao(banco, prof, { tv: tv.id }), mandarRecado(banco, prof, { texto: "Oi", dura: "10" }, { agora: T0 }), tirarRecado(banco, prof),
  ];
  for (const r of await Promise.all(nao)) assert.match(r.erro, /só edita treinos/);
  assert.equal((await banco.aula.findFirst()).pausadaEm, null);
  // Edita treino de outra pessoa, e o bloco salvo muda no treino sem ir para a TV.
  const t = await lerTreino(banco, prof, A);
  assert.ok((await salvarBloco(banco, prof, { bloco: B }, { agora: T0 })).ok);
  const [s] = await listarBlocos(banco, prof);
  assert.ok((await salvarBloco(banco, prof, { bloco: { ...B, minutos: 20 }, substituir: s.id }, { agora: mais(1) })).ok);
  const { usos } = await usosDoBloco(banco, prof, { id: s.id });
  const r = await atualizarUsos(banco, prof, { id: s.id, treinos: usos.map((u) => ({ id: u.id, versao: u.versao })), enviar: true }, { agora: mais(2) });
  assert.deepEqual([r.mudou, r.enviados], [1, 0]);
  assert.equal((await lerTreino(banco, g, A)).envioAtualId, t.envioAtualId);
  // Virar gestão tira o limite.
  assert.ok((await mudarPapel(banco, g, { id: prof.id, papel: "GESTAO" })).ok);
  prof = await de(prof);
  assert.equal(prof.soEdita, false);
  assert.ok((await comandarAula(banco, prof, { id: aula.id, acao: "pausar" }, { agora: mais(1) })).ok);
});

test("ACE-28: nome, CREF e foto; a foto só abre para a própria academia", async () => {
  assert.match((await salvarPerfil(banco, prof, { nome: " ", cref: "" })).erro, /nome/);
  assert.match((await salvarPerfil(banco, prof, { nome: "Lucas", cref: "abc" })).erro, /CREF/);
  assert.ok((await salvarPerfil(banco, prof, { nome: "Lucas  Reis", cref: " 012345-g/sp " })).ok);
  assert.deepEqual([(await de(prof)).nome, (await de(prof)).cref], ["Lucas Reis", "012345-G/SP"]);
  assert.match((await salvarFotoDaConta(banco, g, JPG(70_000))).erro, /foto/);
  assert.match((await salvarFotoDaConta(banco, g, Buffer.alloc(300, 1).toString("base64"))).erro, /foto/);
  assert.ok((await salvarFotoDaConta(banco, g, JPG(300))).ok);
  const { id } = (await listarContas(banco, g)).find((c) => c.id === g.id).foto;
  assert.equal((await lerSessao(banco, (await entrar(banco, { email: "helena@um.com", senha: SENHA })).codigo)).foto.id, id);
  assert.ok(await fotoDaConta(banco, prof, id));
  assert.equal(await fotoDaConta(banco, { academiaId: "outra" }, id), null);
  assert.ok((await salvarFotoDaConta(banco, g, JPG(400))).ok);
  assert.equal(await fotoDaConta(banco, prof, id), null, "trocar muda o endereço");
  assert.ok((await salvarFotoDaConta(banco, g, null)).ok);
  assert.equal(await banco.fotoDeConta.count(), 0);
});

const aparelho = (n, endpoint = `https://fcm.googleapis.com/fcm/send/${n}`) => { const k = createECDH("prime256v1"); return { endpoint, keys: { p256dh: k.generateKeys().toString("base64url"), auth: randomBytes(16).toString("base64url") } }; };

test("AUL-37: só serviço de avisos conhecido, com teste ao ligar, e a chave é uma só", async () => {
  const foi = [], enviar = async (a, c, r) => { foi.push([a.endereco, c.publica, r.titulo]); };
  for (const ruim of ["https://exemplo.com/x", "http://fcm.googleapis.com/x", "https://fcm.googleapis.com.exemplo.com/x", "https://a@fcm.googleapis.com/x", "https://fcm.googleapis.com:8443/x", "nada"]) assert.match((await ligarAparelho(banco, prof, aparelho(1, ruim), { enviar })).erro, /não aceita/);
  assert.match((await ligarAparelho(banco, prof, { ...aparelho(1), keys: { p256dh: "a", auth: "b" } }, { enviar })).erro, /não aceita/);
  const [k1, k2] = await Promise.all([chavePublica(banco), chavePublica(banco)]);
  assert.equal(k1, k2);
  const a = aparelho(1);
  assert.ok((await ligarAparelho(banco, prof, a, { enviar })).ok);
  assert.deepEqual(foi, [[a.endpoint, k1, "Avisos ligados"]]);
  assert.ok(await temAparelho(banco, prof, a.endpoint));
  assert.ok((await ligarAparelho(banco, g, a, { enviar })).ok, "outra conta no mesmo aparelho fica com ele");
  assert.equal(await temAparelho(banco, prof, a.endpoint), false);
  await desligarAparelho(banco, prof, a.endpoint);
  assert.ok(await temAparelho(banco, g, a.endpoint), "ninguém desliga o de outra pessoa");
  assert.match((await ligarAparelho(banco, prof, aparelho(2), { enviar: async () => { throw Object.assign(new Error("x"), { statusCode: 500 }); } })).erro, /não saiu/);
  assert.equal(await banco.aparelho.count(), 1);
});

test("AUL-37: a TV acorda aos 30 minutos, avisa uma vez, e um toque recomeça a conta", async () => {
  const foi = [], enviar = async (a, _, r) => { foi.push([a.endereco.at(-1), r.url]); if (a.endereco.endsWith("9")) throw Object.assign(new Error("x"), { statusCode: 410 }); };
  const liga = (quem, n) => ligarAparelho(banco, quem, aparelho(n), { agora: T0, enviar: async () => {} });
  await liga(g, 7);
  const { id } = await iniciarAula(banco, prof, { treino: A, versao: 2, tvs: [tv.id], contagem: 0 }, { agora: T0 });
  const pede = async (min) => { const l = []; await sinal(banco, { chave }, { agora: mais(min), esquecida: (x) => l.push(x) }); return l; };
  assert.deepEqual([await pede(29), await pede(30)], [[], [id]]);
  assert.equal(await avisarEsquecida(banco, id, { agora: mais(29), enviar }), 0);
  // Quem iniciou não ligou: vai para a gestão. Duas TVs juntas avisam uma vez.
  assert.deepEqual((await Promise.all([1, 2].map(() => avisarEsquecida(banco, id, { agora: mais(30), enviar })))).sort(), [0, 1]);
  assert.deepEqual(foi, [["7", `/sistema/aulas/${id}`]]);
  assert.deepEqual(await pede(31), []);
  await liga(prof, 8); await liga(prof, 9);
  assert.ok((await comandarAula(banco, prof, { id, acao: "continuar" }, { agora: mais(40) })).ok);
  assert.deepEqual([await pede(69), await pede(70)], [[], [id]]);
  assert.equal(await avisarEsquecida(banco, id, { agora: mais(70), enviar }), 1);
  assert.deepEqual(foi.slice(1).map((f) => f[0]).sort(), ["8", "9"]);
  assert.equal(await banco.aparelho.count(), 2, "o que não existe mais sai da lista");
  // AUL-38: vale na hora, e "nunca" não avisa.
  assert.ok((await mudarAvisoDaAula(banco, prof, 10)).erro);
  assert.ok((await mudarAvisoDaAula(banco, g, 12)).erro);
  assert.ok((await mudarAvisoDaAula(banco, g, 10)).ok);
  await comandarAula(banco, prof, { id, acao: "continuar" }, { agora: mais(80) });
  assert.deepEqual([await pede(89), await pede(90), (await lerAula(banco, prof, id, { agora: mais(90) })).parada], [[], [id], true]);
  await mudarAvisoDaAula(banco, g, 0);
  assert.deepEqual([await pede(100), (await lerAula(banco, prof, id, { agora: mais(100) })).parada, await avisarEsquecida(banco, id, { agora: mais(100), enviar })], [[], false, 0]);
  await comandarAula(banco, prof, { id, acao: "encerrar" }, { agora: mais(101) });
  assert.equal(await avisarEsquecida(banco, id, { agora: mais(120), enviar }), 0);
});

test("REL-07 e 08: a conta da TV soma, não repete lote e continua depois de remover o anúncio", async () => {
  const novo = async (d) => { assert.ok((await salvarAnuncio(banco, g, { segundos: 10, ...d }, { agora: T0 })).ok); return (await listarAnuncios(banco, g)).at(-1).id; };
  const w = await novo({ titulo: "Whey", anunciante: "Loja do Zé" }), c = await novo({ titulo: "Creatina", anunciante: "loja do zé" }), p = await novo({ titulo: "Pilates" });
  await trocarConteudo(banco, g, { tv: tv.id, treino: "propaganda" }, { agora: T0 });
  const manda = (vistos, min = 0) => sinal(banco, { chave, vistos }, { agora: mais(min) });
  assert.equal((await manda(undefined)).conteudo.anuncios[0].id, w);
  const um = { lote: "a", dias: { "2026-12-30": { [w]: 3, [p]: 1, outro: 9 }, "2026-12-29": { [c]: 2 }, "2026-12-01": { [w]: 50 }, "2027-01-01": { [w]: 50 } } };
  await manda(um); await manda(um);
  await manda({ lote: "b", dias: { "2026-12-30": { [w]: 1, [p]: -4, [c]: 1.5 } } }, 1);
  for (const ruim of ["x", { lote: 1 }, { lote: "z", dias: { "2026-12-30": null } }, { lote: "y", dias: { "2026-12-30": { [w]: 1e9 } } }]) assert.equal((await manda(ruim, 2)).estado, "conectada");
  await removerAnuncio(banco, g, { id: w });
  const { anunciantes } = await lerRelatorio(banco, g, 7, { agora: mais(3) });
  assert.deepEqual(anunciantes.map((a) => [a.nome.toLowerCase(), a.vezes, a.segundos, a.dias, a.anuncios.map((x) => [x.titulo, x.vezes])]), [["loja do zé", 6, 60, 2, [["Whey", 4], ["Creatina", 2]]], ["pilates", 1, 10, 1, [["Pilates", 1]]]]);
  // REL-09
  await banco.exibicao.create({ data: { academiaId: g.academiaId, dia: "2026-11-30", anuncioId: "v", titulo: "Antigo", anunciante: "Loja do Zé", vezes: 5, segundos: 50 } });
  const comp = async (periodo, agora = mais(3)) => { const c = await lerComprovante(banco, g, { nome: "Loja do Zé", periodo }, { agora }); return [c.de, c.ate, c.vezes, c.dias]; };
  assert.deepEqual(await comp("mes"), ["2026-12-01", "2026-12-30", 6, 2]);
  assert.deepEqual(await comp("passado"), ["2026-11-01", "2026-11-30", 5, 1]);
  assert.deepEqual(await comp("passado", new Date("2027-01-15T12:00:00Z")), ["2026-12-01", "2026-12-31", 6, 2]);
  assert.deepEqual(await comp(90), ["2026-10-02", "2026-12-30", 11, 3]);
  assert.deepEqual(await comp(7, new Date("2027-03-01T12:00:00Z")), ["2027-02-23", "2027-03-01", 0, 0]);
  assert.match((await lerComprovante(banco, prof, { nome: "x" }, { agora: T0 })).erro, /gestão/);
  await assert.rejects(lerRelatorio(banco, prof, 7, { agora: T0 }), /gestão/);
});
