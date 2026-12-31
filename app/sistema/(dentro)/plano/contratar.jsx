"use client";

import { useRef, useState } from "react";
import { dataBR, reais } from "../../../../lib/cobranca.js";
import { usePedido } from "../pedido";
import { contratarPlano } from "./acoes";
import e from "../../sistema.module.css";

const cabe = (p) => `${p.tvs} ${p.tvs === 1 ? "TV" : "TVs"}, ${p.professores ? `${p.professores} ${p.professores === 1 ? "professor" : "professores"}` : "professores sem limite"}`;

// COB-13
export default function Contratar({ planos, situacao: s }) {
  const dlg = useRef(null);
  const [plano, setPlano] = useState(null), [dia, setDia] = useState(10);
  const { pede, erro, indo, setErro } = usePedido();
  const texto = s.espera ? `Você só paga depois dos ${s.espera} dias de teste, contados de hoje.` : s.tipo === "teste" ? `Você só paga depois do teste, que vai até ${dataBR(s.ate)}.` : s.pausaEm && s.tipo === "acabou" ? `Sem um plano, o sistema pausa em ${dataBR(s.pausaEm)}. Nada é apagado.` : "O sistema volta na hora, com tudo como estava.";
  return (
    <section className={e.cx}>
      <h2>Escolha seu plano</h2>
      <p className={`${e.mut} ${e.peq}`}>{texto}</p>
      {planos.map((p) => (
        <div key={p.id} className={e.linha}>
          <div className={e.quem}><b>{p.nome}, {reais(p.centavos)} por mês</b><span className={`${e.mut} ${e.peq}`}>{cabe(p)}</span></div>
          <button type="button" className={e.btn} aria-label={`Escolher: ${p.nome}`} onClick={() => { setErro(""); setPlano(p); dlg.current.showModal(); }}>Escolher</button>
        </div>
      ))}
      {!planos.length && <p style={{ marginTop: 8 }}>Fale com a equipe do Treino na TV para combinar o plano.</p>}
      <dialog ref={dlg} className={e.dlg} aria-labelledby="contratar-t">
        <form onSubmit={(ev) => { ev.preventDefault(); pede(() => contratarPlano({ plano: plano.id, dia }), () => location.assign("/sistema/plano")); }}>
          <h2 id="contratar-t">Contratar {plano?.nome}</h2>
          <p className={e.mut}>{plano && reais(plano.centavos)} por mês. A primeira mensalidade é a do primeiro vencimento depois {s.espera ? "do teste" : s.tipo === "teste" ? `de ${dataBR(s.ate)}` : "de hoje"}. Sem multa para cancelar.</p>
          <label className={e.campo}>Vence no dia<select className={e.fld} value={dia} onChange={(ev) => setDia(ev.target.value)}>{Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button><button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : "Contratar"}</button></div>
        </form>
      </dialog>
    </section>
  );
}
