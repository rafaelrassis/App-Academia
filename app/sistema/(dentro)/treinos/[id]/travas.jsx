import { TRAVAS } from "../../../../../lib/treino.js";
import Icone from "../icone";
import e from "../../../sistema.module.css";

export const Cadeado = ({ nivel }) => (nivel ? (
  <span className={e.cadeado} role="img" aria-label={nivel === "base" ? "Travado pela gestão, menos carga e repetições" : "Travado pela gestão"}><Icone nome="cadeado" /></span>
) : null);

// BLO-08
export const EscolherTrava = ({ id, nivel, mudar, disabled }) => (
  <label className={`${e.campo} ${e.trava}`}>O professor pode
    <select id={id} className={e.fld} value={nivel ?? ""} disabled={disabled} onChange={(ev) => mudar(ev.target.value)}>
      {TRAVAS.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
    </select>
  </label>
);

// BLO-12 e BLO-13
export function Era({ x, gestao, voltar, aceitar }) {
  if (x.era === undefined) return null;
  return (
    <div className={e.era}>
      <span>{gestao ? "Mudado pelo professor. Era" : "Era"} {x.era.trim() || "vazio"}</span>
      {voltar && <button type="button" className={e.btn} aria-label={`Voltar ao original: ${x.nome}`} onClick={voltar}>Voltar ao original</button>}
      {gestao && <button type="button" className={e.btn} aria-label={`Aceitar a mudança: ${x.nome}`} onClick={aceitar}>Aceitar</button>}
    </div>
  );
}
