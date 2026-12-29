"use client";

import { useEffect, useRef } from "react";
import { adivinha, EQUIP, nomeEquip } from "../../../../../lib/equipamento.js";
import IconeEquip from "../equip";
import e from "../../../sistema.module.css";

// EQP-05. `eq` ausente é o automático.
export default function EscolherIcone({ x, escolher, fechar }) {
  const dlg = useRef(null);
  useEffect(() => dlg.current.showModal(), []);
  const op = (valor, k, nome) => (
    <label key={valor ?? "auto"} className={e.op}>
      <input type="radio" name="eq" checked={x.eq === valor} onChange={() => escolher(valor)} />
      <IconeEquip k={k} /><span>{nome}</span>
    </label>
  );
  const auto = adivinha(x.nome);
  return (
    <dialog ref={dlg} className={e.dlg} aria-labelledby="icone-t" onClose={fechar}>
      <form method="dialog">
        <h2 id="icone-t">Ícone de {x.nome.trim() || "exercício sem nome"}</h2>
        <div className={e.opcoes}>
          {op(undefined, auto, `Automático, pelo nome (${nomeEquip(auto)})`)}
          {Object.keys(EQUIP).map((k) => op(k, k, nomeEquip(k)))}
          {op("", "", "Sem ícone")}
        </div>
        <div className={e.lin}><button className={e.pri}>Pronto</button></div>
      </form>
    </dialog>
  );
}
