"use client";

import { useRouter } from "next/navigation";
import { usePedido } from "../pedido";
import { dominio } from "./acoes";
import e from "../../sistema.module.css";

// SIT-09
export default function Dominio({ atual, noAr, dns }) {
  const router = useRouter(), { pede, erro, indo } = usePedido();
  return (
    <form key={atual} className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }} onSubmit={(ev) => { ev.preventDefault(); const d = new FormData(ev.currentTarget).get("dominio"); pede(() => dominio({ dominio: d }), () => router.refresh()); }}>
      <div><h2>Domínio próprio</h2><p className={`${e.mut} ${e.peq}`}>Opcional. Compre antes, por exemplo no <a className={e.lk} href="https://registro.br" target="_blank" rel="noreferrer">Registro.br</a>, e informe aqui. A equipe liga e diz o que configurar.</p></div>
      <label className={e.campo}>Domínio<input className={e.fld} name="dominio" maxLength={120} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="www.suaacademia.com.br" defaultValue={atual} /></label>
      {atual && <p role="status"><span className={noAr ? e.ok : e.selo}>{noAr ? "Ligado" : dns ? "Falta configurar" : "Esperando a equipe"}</span></p>}
      {atual && !noAr && dns && <div><p className={`${e.mut} ${e.peq}`}>No painel onde comprou, crie estes registros de DNS. Pode levar algumas horas.</p><pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "8px 0 0" }}>{dns}</pre></div>}
      <p className={e.erro} role="alert">{erro}</p>
      <div><button className={e.btn} disabled={indo}>{indo ? "Aguarde…" : "Salvar domínio"}</button></div>
    </form>
  );
}
