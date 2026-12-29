"use client";

import { useActionState, useEffect, useRef } from "react";
import { mudarTV, trocarTV } from "../../acoes";
import { Campo } from "../../(fora)/formulario";
import e from "../../sistema.module.css";

export default function Dialogo({ acao, id, abrir, classe = "btn", titulo, texto, campos = [], treinos, ok }) {
  const [r, enviar, enviando] = useActionState(acao === "trocar" ? trocarTV : mudarTV, null);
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
          {treinos && (
            <label className={e.campo}>Mostrar
              <select name="treino" className={e.fld} defaultValue="">
                <option value="">Tela da academia</option>
                <option value="propaganda">Propaganda</option>
                {treinos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
              </select>
            </label>
          )}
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
