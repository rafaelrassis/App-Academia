"use client";

import { useActionState, useRef, useState } from "react";
import { LIMITE } from "../../../../lib/treino.js";
import { criar } from "./acoes";
import e from "../../sistema.module.css";

export default function Novo({ treinos, modalidades }) {
  const [r, enviar, enviando] = useActionState(criar, null);
  const [base, setBase] = useState("branco");
  const [de, setDe] = useState("");
  const [nome, setNome] = useState("");
  const [mod, setMod] = useState("");
  const dlg = useRef(null);
  const escolheDe = (id) => { setDe(id); setMod(treinos.find((t) => t.id === id)?.modalidade ?? ""); };
  return (
    <>
      <button type="button" className={e.pri} onClick={() => dlg.current.showModal()}>Novo treino</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby="novo-t">
        <form action={enviar}>
          <h2 id="novo-t">Novo treino</h2>
          <div className={e.opcoes} role="radiogroup" aria-label="Como começar">
            {[["branco", "Em branco"], ...(treinos.length ? [["copia", "Copiar um treino"]] : [])].map(([v, t]) => (
              <label key={v} className={e.op}><input type="radio" name="base" value={v} checked={base === v} onChange={() => setBase(v)} />{t}</label>
            ))}
          </div>
          {base === "copia" && (
            <label className={e.campo}>Treino
              <select className={e.fld} name="copiaDe" required value={de} onChange={(ev) => escolheDe(ev.target.value)}>
                <option value="">Escolha</option>
                {treinos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </label>
          )}
          <label className={e.campo}>Nome<input className={e.fld} name="nome" required maxLength={LIMITE.nome} autoComplete="off" placeholder="Treino A · Peito e tríceps" value={nome} onChange={(ev) => setNome(ev.target.value)} /></label>
          <label className={e.campo}>Modalidade<input className={e.fld} name="modalidade" list="novo-mods" maxLength={LIMITE.modalidade} autoComplete="off" placeholder="Geral" value={mod} onChange={(ev) => setMod(ev.target.value)} /></label>
          <datalist id="novo-mods">{modalidades.map((m) => <option key={m} value={m} />)}</datalist>
          <p className={e.erro} role="alert">{r?.erro}</p>
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button>
            <button className={e.pri} disabled={enviando}>{enviando ? "Aguarde…" : "Criar treino"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
