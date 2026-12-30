"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { mostraTelefone } from "../../../../lib/aluno.js";
import { usePedido } from "../pedido";
import { mudar } from "./acoes";
import e from "../../sistema.module.css";

export default function Pessoa({ p, academia }) {
  const dlg = useRef(null), router = useRouter();
  const { pede, erro, indo } = usePedido();
  const faz = (acao, dados = {}) => pede(() => mudar(acao, { id: p.id, ...dados }), () => router.refresh());
  const oi = encodeURIComponent(`Oi, ${p.nome.split(" ")[0]}! Aqui é da ${academia}. Recebemos o seu pedido pelo site. Vamos marcar uma visita?`);
  return (
    <div className={e.linha}>
      <div className={e.quem}><b>{p.nome}</b><span className={`${e.mut} ${e.peq}`}>{mostraTelefone(p.telefone)}, {p.quando}{p.mensagem && <><br />{p.mensagem}</>}</span></div>
      <div className={e.lin}>
        <a className={p.respondido ? e.btn : e.pri} href={`https://wa.me/${p.telefone}?text=${oi}`} target="_blank" rel="noreferrer" aria-label={`Chamar no WhatsApp: ${p.nome}`}>Chamar no WhatsApp</a>
        <button type="button" className={e.btn} disabled={indo} aria-label={`${p.respondido ? "Voltar para espera" : "Já respondi"}: ${p.nome}`} onClick={() => faz("responder", { volta: p.respondido })}>{p.respondido ? "Voltar para espera" : "Já respondi"}</button>
        <button type="button" className={e.btn} disabled={indo} aria-label={`Virar aluno: ${p.nome}`} onClick={() => faz("aluno")}>Virar aluno</button>
        <button type="button" className={e.perigo} disabled={indo} aria-label={`Apagar: ${p.nome}`} onClick={() => dlg.current.showModal()}>Apagar</button>
      </div>
      <p className={e.erro} role="alert">{erro}</p>
      <dialog ref={dlg} className={e.dlg} aria-labelledby={`i-${p.id}`}>
        <form onSubmit={(ev) => { ev.preventDefault(); faz("apagar").then(() => dlg.current?.close()); }}>
          <h2 id={`i-${p.id}`}>Apagar o pedido de {p.nome}?</h2>
          <p className={e.mut}>O nome e o WhatsApp somem e não voltam.</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button><button className={e.perigo} disabled={indo}>Apagar</button></div>
        </form>
      </dialog>
    </div>
  );
}
