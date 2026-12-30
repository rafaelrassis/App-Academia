import Link from "next/link";
import { exigirQuemEnvia } from "../../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerAula } from "../../../../../lib/servidor/aulas.js";
import Controle from "./controle";
import e from "../../../sistema.module.css";

export default async function Aula({ params }) {
  const conta = await exigirQuemEnvia();
  const aula = await lerAula(obterBanco(), conta, (await params).id);
  if (!aula) {
    return (
      <div className={`${e.pilha} ${e.estreita}`}>
        <div className={e.cab} style={{ marginBottom: 0 }}><h1>A aula acabou</h1><p>As TVs voltaram para a programação.</p></div>
        <div className={e.lin}><Link className={e.pri} href="/sistema">Início</Link><Link className={e.btn} href="/sistema/treinos">Treinos</Link></div>
      </div>
    );
  }
  return <Controle key={aula.id} inicial={aula} agora={Date.now()} />;
}
