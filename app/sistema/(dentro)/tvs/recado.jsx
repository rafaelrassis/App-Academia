"use client";

import { useRef, useState } from "react";
import { DURACOES, LIMITE_CASA } from "../../../../lib/aparencia.js";
import { mudarRecado } from "./acoes";
import e from "../../sistema.module.css";

// REC-01 a 04
export default function Recado({ atual }) {
  const dlg = useRef(null);
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const fazer = async (dados) => {
    setIndo(true); setErro("");
    let r;
    try { r = await mudarRecado(dados); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r.erro) setErro(r.erro); else dlg.current?.close();
  };
  return (
    <section className={`${e.cx} ${e.entre}`} style={{ alignItems: "center", marginBottom: 20 }}>
      <div className={e.quem}>
        <h2>{atual ? "Recado nas TVs" : "Recado na hora"}</h2>
        <p className={e.peq}>{atual ? <>{atual.texto}<br /><span className={e.mut}>De {atual.por}, {atual.ate}</span></> : <span className={e.mut}>Aparece em todas as TVs e some sozinho.</span>}</p>
      </div>
      <div className={e.lin}>
        {atual && <button type="button" className={e.btn} disabled={indo} onClick={() => fazer(null)}>Tirar recado</button>}
        <button type="button" className={e.btn} onClick={() => { setErro(""); dlg.current.showModal(); }}>{atual ? "Trocar recado" : "Mandar recado"}</button>
      </div>
      <dialog ref={dlg} className={e.dlg} aria-labelledby="rec-t">
        <form onSubmit={(ev) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); fazer({ texto: f.get("texto"), dura: f.get("dura") }); }}>
          <h2 id="rec-t">Recado para todas as TVs</h2>
          <label className={e.campo}>Recado<input className={e.fld} name="texto" required maxLength={LIMITE_CASA.recado} autoComplete="off" placeholder="A aula das 19h será na sala 2" /></label>
          <fieldset className={e.quando}>
            <legend>Fica por</legend>
            {DURACOES.map(([v, t], i) => <label key={v} className={e.op}><input type="radio" name="dura" value={v} defaultChecked={!i} />{t}</label>)}
          </fieldset>
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button><button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : "Mandar"}</button></div>
        </form>
      </dialog>
    </section>
  );
}
