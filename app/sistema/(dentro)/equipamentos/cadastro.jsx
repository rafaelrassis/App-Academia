"use client";

import { SEPARA } from "../../../../lib/equipamento.js";
import { textoStatus, useAutoSalvar } from "../autosalvar";
import IconeEquip from "../treinos/equip";
import { salvar } from "./acoes";
import e from "../../sistema.module.css";

export default function Cadastro({ inicial }) {
  const { valor, mudar, status } = useAutoSalvar(inicial, salvar);
  return (
    <section className={`${e.cx} ${e.estreita}`}>
      <p className={`${e.mut} ${e.peq}`} style={{ marginBottom: 8 }}>Quantos a academia tem? O que ficar vazio não gera aviso. Zero quer dizer que não tem.</p>
      {Object.entries(SEPARA).map(([k, [, varios]]) => (
        <label key={k} className={e.tem}>
          <IconeEquip k={k} /><span>{varios[0].toUpperCase() + varios.slice(1)}</span>
          <input
            className={e.fld} inputMode="numeric" autoComplete="off" placeholder="Vazio" value={valor[k] ?? ""}
            onChange={(ev) => { const t = ev.target.value.replace(/\D/g, "").slice(0, 3); mudar({ [k]: t === "" ? "" : Number(t) }, 700); }}
          />
        </label>
      ))}
      <p role="status" className={status.tipo === "erro" ? e.erro : `${e.mut} ${e.peq}`} style={{ marginTop: 12 }}>{textoStatus(status)}</p>
    </section>
  );
}
