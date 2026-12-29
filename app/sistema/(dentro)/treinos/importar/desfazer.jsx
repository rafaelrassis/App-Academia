"use client";

import { useRef, useState } from "react";
import { desfazerMeses } from "../acoes";
import e from "../../../sistema.module.css";

// PDF-19
export default function Desfazer({ id, arquivo, treinos }) {
  const dlg = useRef(null);
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const desfazer = async () => {
    setIndo(true); setErro("");
    let r;
    try { r = await desfazerMeses({ id }); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r.erro) setErro(r.erro); else dlg.current?.close();
  };
  return (
    <>
      <button type="button" className={e.btn} aria-label={`Desfazer a importação de ${arquivo}`} onClick={() => dlg.current.showModal()}>Desfazer</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby={`desf-${id}`}>
        <form method="dialog">
          <h2 id={`desf-${id}`}>Desfazer esta importação?</h2>
          <p className={e.mut}>{treinos === 1 ? "O treino vai" : `Os ${treinos} treinos vão`} para Arquivados, mesmo os que alguém já mudou, e saem dos dias e das TVs.</p>
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button className={e.btn}>Cancelar</button><button type="button" className={e.perigo} disabled={indo} onClick={desfazer}>{indo ? "Aguarde…" : "Desfazer importação"}</button></div>
        </form>
      </dialog>
    </>
  );
}
