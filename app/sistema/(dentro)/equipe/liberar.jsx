"use client";

import { useRef, useState } from "react";
import { liberar } from "./acoes";
import e from "../../sistema.module.css";

export default function Liberar({ id, arquivo }) {
  const dlg = useRef(null);
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const vai = async () => {
    setIndo(true); setErro("");
    let r;
    try { r = await liberar({ id }); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r.erro) setErro(r.erro); else dlg.current?.close();
  };
  return (
    <>
      <button type="button" className={e.btn} aria-label={`Marcar como liberado: ${arquivo}`} onClick={() => dlg.current.showModal()}>Marcar como liberado</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby={`lib-${id}`}>
        <form method="dialog">
          <h2 id={`lib-${id}`}>O sistema já lê este formato?</h2>
          <p className={e.mut}>A academia vê "Liberado" e pode importar. O arquivo é apagado daqui: baixe antes se ainda precisar dele.</p>
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button className={e.btn}>Cancelar</button><button type="button" className={e.pri} disabled={indo} onClick={vai}>{indo ? "Aguarde…" : "Liberar"}</button></div>
        </form>
      </dialog>
    </>
  );
}
