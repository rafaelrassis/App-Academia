import e from "../sistema.module.css";

const PASSOS = ["Montar", "Revisar", "Enviar"];

export default function Passos({ em }) {
  return <ol className={e.passos}>{PASSOS.map((p, i) => <li key={p} className={i <= em ? e.foi : undefined} aria-current={i === em ? "step" : undefined}>{p}</li>)}</ol>;
}
