"use client";

import { useState } from "react";
import { copiarPara } from "../acoes";
import { usePedido } from "../../pedido";
import e from "../../../sistema.module.css";

// UNI-10
export default function Copiar({ id, unidades }) {
  const [para, setPara] = useState(unidades[0].id);
  const [foi, setFoi] = useState("");
  const { pede, erro, indo } = usePedido();
  const mandar = (ev) => { ev.preventDefault(); setFoi(""); pede(() => copiarPara({ id, academiaId: para }), () => setFoi(`Copiado para ${unidades.find((u) => u.id === para).nome}.`)); };
  return (
    <form className={`${e.cx} ${e.pilha}`} style={{ gap: 12, maxWidth: 860, marginTop: 20 }} onSubmit={mandar}>
      <h2>Copiar para outra unidade</h2>
      <div className={e.duplo} style={{ alignItems: "end" }}>
        <label className={e.campo}>Unidade<select className={e.fld} value={para} onChange={(ev) => setPara(ev.target.value)}>{unidades.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>
        <button className={e.btn} disabled={indo}>{indo ? "Copiando…" : "Copiar treino"}</button>
      </div>
      <p className={`${e.mut} ${e.peq}`} role="status">{foi || "A cópia é independente: mudar uma não muda a outra."}</p>
      <p className={e.erro} role="alert">{erro}</p>
    </form>
  );
}
