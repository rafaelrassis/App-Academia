import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { conteudoParaTela, verTV } from "../../../../lib/servidor/tvs.js";
import { lerTreino } from "../../../../lib/servidor/treinos.js";
import { soConteudo, limparBlocos } from "../../../../lib/treino.js";
import { pagina } from "../pagina.js";

// ?treino= mostra o texto em edição (ENV-04), com &duas=1 dividido em duas telas; ?tv= mostra o que a TV exibe agora (CON-12 e CON-16).
// Com &viva=1 a página se atualiza, pedindo &json=1.
export async function GET(req) {
  const conta = await exigirConta();
  const banco = obterBanco();
  const q = new URL(req.url).searchParams;
  const base = { estado: "conectada", academia: conta.academia.nome };
  let dados = null;
  if (q.has("treino")) {
    const t = await lerTreino(banco, conta, q.get("treino"));
    if (t) dados = { ...base, conteudo: { tipo: "treino", envio: "previa", nome: t.nome, blocos: soConteudo(limparBlocos(t.blocos)), duasTelas: q.has("duas") } };
  } else {
    const tv = await verTV(banco, conta, q.get("tv"));
    if (tv) dados = { ...base, conteudo: await conteudoParaTela(banco, tv, new Date()) };
  }
  if (!dados) return new Response("Não encontramos essa tela.", { status: 404 });
  dados.agora = Date.now(); // para o cronômetro da aula
  const semGuardar = { "Cache-Control": "no-store" };
  if (q.has("json")) return Response.json(dados, { headers: semGuardar });
  return new Response(pagina({ dados, viva: q.has("viva") }), { headers: { ...semGuardar, "Content-Type": "text/html; charset=utf-8" } });
}
