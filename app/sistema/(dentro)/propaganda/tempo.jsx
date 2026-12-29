"use client";

import { TREINO_NA_TELA as T } from "../../../../lib/anuncio.js";
import { textoStatus, useAutoSalvar } from "../autosalvar";
import { mudar } from "./acoes";
import e from "../../sistema.module.css";

const salvar = (v) => mudar("tempo", v);

// ADS-13
export default function Tempo({ inicial }) {
  const { valor, mudar: por, status } = useAutoSalvar({ segundos: String(inicial) }, salvar);
  return (
    <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
      <h2>Alternando com o treino</h2>
      <label className={e.campo}>Segundos de treino entre os anúncios<input className={e.fld} type="number" inputMode="numeric" min={T.min} max={T.max} value={valor.segundos} onChange={(ev) => por({ segundos: ev.target.value }, 1000)} /></label>
      <p className={`${e.mut} ${e.peq}`}>Vale onde "Alternar com a propaganda" estiver marcado. O tempo de cada anúncio fica em Editar.</p>
      <p role="status" className={status.tipo === "erro" ? e.erro : `${e.mut} ${e.peq}`}>{textoStatus(status)}</p>
    </section>
  );
}
