"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { usePedido } from "./pedido";
import e from "../sistema.module.css";

export const dadosDe = (form) => Object.fromEntries(new FormData(form));

// Um botão que abre uma janela com formulário. Fecha e atualiza quando dá certo.
export default function Janela({ botao, classe = e.btn, rotulo, titulo, enviar = "Salvar", mandar, extra, children }) {
  const dlg = useRef(null), router = useRouter(), { pede, erro, indo } = usePedido(), [n, setN] = useState(0);
  const foi = () => { dlg.current.close(); router.refresh(); };
  return (
    <>
      <button type="button" className={classe} aria-label={rotulo} onClick={() => { setN(n + 1); dlg.current.showModal(); }}>{botao}</button>
      <dialog ref={dlg} className={e.dlg} aria-label={titulo}>
        <form key={n} onSubmit={(ev) => { ev.preventDefault(); const d = dadosDe(ev.currentTarget); pede(() => mandar(d), foi); }}>
          <h2>{titulo}</h2>
          {children}
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}>{extra?.(pede, foi, indo)}<button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button><button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : enviar}</button></div>
        </form>
      </dialog>
    </>
  );
}
