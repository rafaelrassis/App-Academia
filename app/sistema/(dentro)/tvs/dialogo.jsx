"use client";

import { useActionState, useEffect, useRef } from "react";
import { mudarTV } from "../../acoes";
import { Campo } from "../../(fora)/formulario";
import e from "../../sistema.module.css";

export default function Dialogo({ acao, id, abrir, classe = "btn", titulo, texto, campos = [], ok }) {
  const [r, enviar, enviando] = useActionState(mudarTV, null);
  const dlg = useRef(null);
  useEffect(() => { if (r?.ok) dlg.current.close(); }, [r]);
  const t = `t-${acao}-${id ?? ""}`;
  return (
    <>
      <button type="button" className={e[classe]} onClick={() => dlg.current.showModal()}>{abrir}</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby={t}>
        <form action={enviar}>
          <h2 id={t}>{titulo}</h2>
          {texto && <p className={e.mut}>{texto}</p>}
          <input type="hidden" name="acao" value={acao} />
          {id && <input type="hidden" name="id" value={id} />}
          {campos.map((c) => <Campo key={c.name} autoComplete="off" {...c} defaultValue={r?.[c.name] ?? c.defaultValue ?? ""} />)}
          <p className={e.erro} role="alert">{r?.erro}</p>
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button>
            <button className={classe === "perigo" ? e.perigo : e.pri} disabled={enviando}>{enviando ? "Aguarde…" : ok}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
