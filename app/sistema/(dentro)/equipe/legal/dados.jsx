"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LIMITE_LEGAL as L } from "../../../../../lib/legal.js";
import { guardarLegal } from "../acoes";
import { usePedido } from "../../pedido";
import e from "../../../sistema.module.css";

export default function Dados({ atual }) {
  const router = useRouter(), { pede, erro, indo } = usePedido(), [foi, setFoi] = useState(false);
  const mandar = (ev) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); setFoi(false); pede(() => guardarLegal({ ...Object.fromEntries(f), noAr: f.get("noAr") === "on" }), () => { setFoi(true); router.refresh(); }); };
  return (
    <form className={`${e.cx} ${e.pilha} ${e.estreita}`} onSubmit={mandar}>
      <p className={e.mut}>Estes dados aparecem para qualquer pessoa nas duas páginas. A lei pede que o usuário saiba quem responde pelo sistema.</p>
      <label className={e.campo}>Nome completo ou razão social<input className={e.fld} name="nome" required maxLength={L.nome} defaultValue={atual?.nome} /></label>
      <label className={e.campo}>CPF ou CNPJ<input className={e.fld} name="documento" required maxLength={L.documento + 5} autoComplete="off" defaultValue={atual?.documento.replace(/^(CPF|CNPJ) /, "")} /></label>
      <label className={e.campo}>E-mail para dúvidas e pedidos de privacidade<input className={e.fld} name="email" type="email" required maxLength={L.email} defaultValue={atual?.email} /></label>
      <label className={e.campo}>Cidade e estado<input className={e.fld} name="cidade" required maxLength={L.cidade} placeholder="Campinas, SP" defaultValue={atual?.cidade} /></label>
      <label className={e.op}><input type="checkbox" name="noAr" defaultChecked={atual?.noAr} />Colocar no ar e pedir o aceite de todos</label>
      {atual && <div className={e.lin}><a className={e.btn} href="/termos" target="_blank">Ver os termos</a><a className={e.btn} href="/privacidade" target="_blank">Ver a política</a></div>}
      {erro && <p className={e.erro} role="alert">{erro}</p>}
      {foi && !erro && <p role="status" className={e.ok}>Salvo</p>}
      <div><button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : "Salvar"}</button></div>
    </form>
  );
}
