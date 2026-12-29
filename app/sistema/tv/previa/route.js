import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { lerCiclo } from "../../../../lib/servidor/noar.js";
import { caraDa, conteudoParaTela, verTV } from "../../../../lib/servidor/tvs.js";
import { lerTreino } from "../../../../lib/servidor/treinos.js";
import { limparBlocos } from "../../../../lib/treino.js";
import { comIcones } from "../../../../lib/equipamento.js";
import { noFuso } from "../../../../lib/horario.js";
import { pagina } from "../pagina.js";

// A prévia da Aparência não depende de ter treino.
const EXEMPLO = {
  tipo: "treino", envio: "previa", nome: "Treino A", blocos: comIcones([
    ["Aquecimento", "Tempo livre", 10, [["Corrida leve", "5 min"], ["Mobilidade de ombro", "2 × 10"]]],
    ["Força", "Séries", null, [["Supino com barra", "4 × 10 · 90s"], ["Remada com halter", "4 × 12"], ["Kettlebell swing", "3 × 15"]]],
    ["Final", "AMRAP", 8, [["Burpee", "10"], ["Pular corda", "50"]]],
  ].map(([nome, formato, minutos, l]) => ({ nome, formato, minutos, exercicios: l.map(([n, prescricao]) => ({ nome: n, prescricao })) }))),
};

const MODELO = { nome: "Academia Modelo", cor: "laranja", recado: "Devolva as anilhas no suporte depois da série.", relogio: true, fuso: "America/Sao_Paulo" };

// ?modelo é fixa e não lê nada do banco: aparece para quem ainda não entrou.
// ?exemplo e ?anuncio servem à Aparência e à Propaganda.
// ?treino= mostra o texto em edição (ENV-04), com &duas=1 dividido em duas telas, com &um=1 um bloco por vez, ou com &enviado=1 a versão que foi para a TV; ?tv= mostra o que a TV exibe agora (CON-12 e CON-16).
// Com &viva=1 a página se atualiza, pedindo &json=1.
export async function GET(req) {
  const q = new URL(req.url).searchParams;
  if (q.has("modelo")) return new Response(pagina({ dados: { estado: "conectada", ...caraDa(MODELO, new Date()), conteudo: EXEMPLO, agora: Date.now() } }), { headers: { "Cache-Control": "no-store", "Content-Type": "text/html; charset=utf-8" } });
  const conta = await exigirConta();
  const banco = obterBanco();
  const agora = new Date();
  const base = { estado: "conectada", ...caraDa(conta.academia, agora, { publico: "exemplo" }) };
  let dados = null;
  if (q.has("treino")) {
    const t = await lerTreino(banco, conta, q.get("treino"));
    const enviado = q.has("enviado") && t?.envioAtual;
    if (enviado) dados = { ...base, conteudo: { tipo: "treino", envio: "previa", nome: enviado.nome, blocos: comIcones(limparBlocos(enviado.blocos)), duasTelas: enviado.duasTelas, umBloco: enviado.umBloco } };
    else if (t) dados = { ...base, conteudo: { tipo: "treino", envio: "previa", nome: t.nome, blocos: comIcones(limparBlocos(t.blocos)), duasTelas: q.has("duas"), umBloco: q.has("um") } };
  } else if (q.has("exemplo")) {
    dados = { ...base, conteudo: EXEMPLO };
  } else if (q.has("anuncio")) {
    const { anuncios } = await lerCiclo(banco, conta.academiaId, noFuso(agora, conta.academia.fuso).data);
    dados = { ...base, conteudo: anuncios.length ? { tipo: "propaganda", envio: "previa", anuncios: anuncios.slice(0, 1) } : { tipo: "academia" } };
  } else {
    const tv = await verTV(banco, conta, q.get("tv"));
    if (tv) dados = { ...base, ...caraDa(conta.academia, agora, tv), conteudo: await conteudoParaTela(banco, tv, agora) };
  }
  if (!dados) return new Response("Não encontramos essa tela.", { status: 404 });
  dados.agora = Date.now(); // para o cronômetro da aula
  const semGuardar = { "Cache-Control": "no-store" };
  if (q.has("json")) return Response.json(dados, { headers: semGuardar });
  return new Response(pagina({ dados, viva: q.has("viva") }), { headers: { ...semGuardar, "Content-Type": "text/html; charset=utf-8" } });
}
