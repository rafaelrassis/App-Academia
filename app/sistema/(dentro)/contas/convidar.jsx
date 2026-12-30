"use client";

import { useActionState, useEffect, useRef } from "react";
import { mudarConta } from "../../acoes";
import MostrarLink from "./link";
import e from "../../sistema.module.css";

export default function Convidar() {
  const [r, enviar, enviando] = useActionState(mudarConta, null);
  const dlg = useRef(null);
  useEffect(() => { if (r?.link) dlg.current.close(); }, [r]);
  return (
    <>
      <button type="button" className={e.pri} onClick={() => dlg.current.showModal()}>Convidar professor</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby="conv-t">
        <form action={enviar}>
          <h2 id="conv-t">Convidar professor</h2>
          <fieldset className={e.quando}>
            <legend>O que essa pessoa pode fazer?</legend>
            {[["nao", "Professor", "Monta treinos, envia para a TV e dá aula"], ["sim", "Só edita", "Monta treinos e o calendário, sem enviar nem dar aula"]].map(([v, t, d]) => <label key={v} className={e.op} style={{ gridColumn: "1 / -1" }}><input type="radio" name="soEdita" value={v} defaultChecked={v === "nao"} /><span className={e.quem} style={{ flexBasis: 0 }}><b>{t}</b><span className={`${e.mut} ${e.peq}`}>{d}</span></span></label>)}
          </fieldset>
          <p className={e.erro} role="alert">{r?.erro}</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button><button name="acao" value="convidar" className={e.pri} disabled={enviando}>{enviando ? "Aguarde…" : "Gerar convite"}</button></div>
        </form>
      </dialog>
      <MostrarLink link={r?.link} titulo="Convite pronto" mensagem="Crie sua conta de professor:" texto="Mande para uma pessoa só. Quem abrir cria a conta já aprovada. Vale 7 dias e uma única vez." />
    </>
  );
}
