import { notFound } from "next/navigation";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerVendas } from "../../../../../lib/servidor/vendas.js";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { mostraTelefone } from "../../../../../lib/aluno.js";
import { zap } from "../../../../../lib/cobranca.js";
import { quando } from "../../treinos/quando";
import { Pagina, Pedidos } from "./partes";
import e from "../../../sistema.module.css";

// VEN-02 e 04
export default async function Vendas() {
  const r = await lerVendas(obterBanco(), await exigirConta());
  if (!r) notFound();
  const abertos = r.pedidos.filter((p) => !p.respondidoEm), feitos = r.pedidos.filter((p) => p.respondidoEm);
  const linha = (p) => ({ id: p.id, academia: p.academia, nome: p.nome, respondido: !!p.respondidoEm, quem: `${p.nome}, ${mostraTelefone(p.telefone)}, ${quando(p.criadoEm)}${p.indicadaPor ? `. Indicação da ${p.indicadaPor.nome}` : ""}`, zap: zap(p.telefone, `Oi, ${p.nome.split(" ")[0]}! Aqui é do Treino na TV. Recebi o pedido de teste da ${p.academia}. Posso te ajudar a começar?`) });
  return (
    <>
      <div className={e.cab}><h1>Página de venda e pedidos</h1><p>{abertos.length ? `${abertos.length} ${abertos.length === 1 ? "pedido esperando" : "pedidos esperando"}` : "Nenhum pedido esperando"}</p></div>
      <div className={e.pilha}>
        <Pedidos abertos={abertos.map(linha)} feitos={feitos.map(linha)}><Pagina atual={{ noAr: r.pagina.noAr, whatsapp: mostraTelefone(r.pagina.whatsapp) }} /></Pedidos>
      </div>
    </>
  );
}
