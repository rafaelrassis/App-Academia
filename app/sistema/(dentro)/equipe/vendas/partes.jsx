"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePedido } from "../../pedido";
import Janela from "../../janela";
import MostrarLink from "../../contas/link";
import { GESTAO } from "../academias/academia";
import { guardarPagina, pedido } from "../acoes";
import e from "../../../sistema.module.css";

// O link mora aqui, e não em cada pedido: ao abrir a academia, o pedido muda de lista e sairia da tela com ele.
export function Pedidos({ abertos, feitos, children }) {
  const [link, setLink] = useState("");
  const linha = (p) => <Pedido key={p.id} p={p} setLink={setLink} />;
  return (
    <>
      <section className={e.cx}><h2>Querem testar</h2>{abertos.map(linha)}{!abertos.length && <p className={e.mut} style={{ marginTop: 8 }}>Os pedidos feitos na página aparecem aqui.</p>}</section>
      {children}
      {feitos.length > 0 && <section className={e.cx}><h2>Respondidos</h2>{feitos.map(linha)}</section>}
      <MostrarLink link={link} {...GESTAO} />
    </>
  );
}
function Pedido({ p, setLink }) {
  const router = useRouter(), { pede, erro, indo } = usePedido();
  const faz = (acao) => pede(() => pedido({ id: p.id, acao }), (r) => { if (r.link) setLink(r.link); router.refresh(); });
  return (
    <div className={e.linha}>
      <div className={e.quem}><b>{p.academia}</b><span className={`${e.mut} ${e.peq}`}>{p.quem}</span></div>
      <div className={e.lin}>
        {!p.respondido && <button type="button" className={e.pri} disabled={indo} aria-label={`Abrir em teste: ${p.academia}`} onClick={() => faz("abrir")}>Abrir em teste</button>}
        <a className={e.btn} href={p.zap} target="_blank" rel="noreferrer" aria-label={`Chamar no WhatsApp: ${p.nome}`}>Chamar no WhatsApp</a>
        <button type="button" className={e.btn} disabled={indo} aria-label={`${p.respondido ? "Voltar para espera" : "Já respondi"}: ${p.academia}`} onClick={() => faz(p.respondido ? "voltar" : "responder")}>{p.respondido ? "Voltar para espera" : "Já respondi"}</button>
        <Janela botao="Apagar" classe={e.perigo} rotulo={`Apagar: ${p.academia}`} titulo={`Apagar o pedido da ${p.academia}?`} enviar="Apagar" mandar={() => pedido({ id: p.id, acao: "apagar" })}><p className={e.mut}>O nome e o WhatsApp somem e não voltam. Se a academia já foi aberta, ela continua.</p></Janela>
      </div>
      <p className={e.erro} role="alert">{erro}</p>
    </div>
  );
}

// VEN-02
export function Pagina({ atual }) {
  const router = useRouter(), { pede, erro, indo } = usePedido(), [foi, setFoi] = useState(false);
  const mandar = (ev) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); setFoi(false); pede(() => guardarPagina({ whatsapp: f.get("whatsapp"), noAr: f.get("noAr") === "on" }), () => { setFoi(true); router.refresh(); }); };
  return (
    <form className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }} onSubmit={mandar}>
      <div><h2>Página de venda</h2><p className={`${e.mut} ${e.peq}`}>{atual.noAr ? "No ar, para qualquer pessoa. " : "Só a equipe vê, até você colocar no ar. "}Mostra os planos abertos a todas e o formulário de teste.</p></div>
      <label className={e.campo}>Seu WhatsApp de vendas (opcional)<input className={e.fld} name="whatsapp" type="tel" maxLength={25} autoComplete="off" placeholder="(11) 99999-8888" defaultValue={atual.whatsapp} /></label>
      <label className={e.op}><input type="checkbox" name="noAr" defaultChecked={atual.noAr} />Colocar no ar</label>
      <p className={e.erro} role="alert">{erro}</p>
      {foi && !erro && <p role="status" className={e.ok}>Salvo</p>}
      <div className={e.lin}><button className={e.btn} disabled={indo}>{indo ? "Aguarde…" : "Salvar"}</button><a className={e.btn} href="/planos" target="_blank">Ver a página</a></div>
    </form>
  );
}
