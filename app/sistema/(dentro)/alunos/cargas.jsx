"use client";

import { useRef, useState } from "react";
import { mostraPeso } from "../../../../lib/aluno.js";
import { dataCurta } from "../../../../lib/horario.js";
import { usePedido } from "../pedido";
import { cargas } from "./acoes";
import e from "../../sistema.module.css";

// ALN-11
export default function Cargas({ aluno }) {
  const dlg = useRef(null);
  const [l, setL] = useState(null);
  const { pede, erro } = usePedido();
  const abrir = () => { setL(null); dlg.current.showModal(); pede(() => cargas({ id: aluno.id }), (r) => setL(r.cargas)); };
  return (
    <>
      <button type="button" className={e.btn} aria-label={`Cargas: ${aluno.nome}`} onClick={abrir}>Cargas</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby={`cg-${aluno.id}`}>
        <form method="dialog">
          <h2 id={`cg-${aluno.id}`}>Cargas de {aluno.nome}</h2>
          {l?.map((c) => <div key={c.nome} className={e.linha}><div className={e.quem}><b>{c.nome}</b><span className={`${e.mut} ${e.peq}`}>{dataCurta(c.dia)}{c.maior > c.ultima && `. Maior: ${mostraPeso(c.maior)} kg`}</span></div><b>{mostraPeso(c.ultima)} kg</b></div>)}
          {l && !l.length && <p className={e.mut}>Nada anotado ainda. O aluno anota na própria ficha, pelo link.</p>}
          {!l && !erro && <p className={e.mut} role="status">Buscando…</p>}
          <p className={e.erro} role="alert">{erro}</p>
          <button className={e.btn}>Fechar</button>
        </form>
      </dialog>
    </>
  );
}
