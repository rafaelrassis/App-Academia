import { iniciais } from "./papeis";
import e from "./sistema.module.css";

// ACE-28: a foto da pessoa, ou as iniciais.
export default function Cara({ conta }) {
  return conta.foto ? <img className={e.ini} src={`/sistema/foto/${conta.foto.id}`} alt="" /> : <span className={e.ini} aria-hidden="true">{iniciais(conta.nome)}</span>;
}
