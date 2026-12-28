import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import e from "../../sistema.module.css";

export default async function Programacao() {
  await exigirGestao();
  return <div className={e.cab}><h1>Programação</h1><p>Esta área ainda está em construção.</p></div>;
}
