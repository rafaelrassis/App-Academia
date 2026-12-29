import { EQUIP } from "../../../../lib/equipamento.js";
import e from "../../sistema.module.css";

// Desenhos fixos de lib/equipamento.js, os mesmos da TV.
export default function IconeEquip({ k }) {
  const [, desenho] = EQUIP[k] ?? [null, '<circle cx="12" cy="12" r="9" stroke-dasharray="3 4"/>'];
  return <svg className={e.equip} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: desenho }} />;
}
