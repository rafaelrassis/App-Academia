"use client";

import { useState } from "react";
import { zap } from "../../../../lib/cobranca.js";
import Janela from "../janela";
import { mesGratis } from "./acoes";
import e from "../../sistema.module.css";

const meses = (n) => `${n} ${n === 1 ? "mês grátis" : "meses grátis"}`;
// IND-01 a 04
export default function Indicar({ i, cartao, temPlano }) {
  const [copiado, setCopiado] = useState("");
  const copiar = async () => { try { await navigator.clipboard.writeText(i.link); setCopiado("Link copiado."); } catch { setCopiado("Não copiou. Segure o link para copiar."); } };
  const conta = [i.indicadas && `${i.indicadas} ${i.indicadas === 1 ? "academia indicada" : "academias indicadas"}`, i.usados && `${meses(i.usados)} já ${i.usados === 1 ? "usado" : "usados"}`].filter(Boolean).join(", ");
  return (
    <section className={e.cx}>
      <h2>Indique e ganhe um mês grátis</h2>
      <p className={`${e.mut} ${e.peq}`}>Você ganha um mês quando a academia indicada paga a primeira mensalidade. Ela ganha {i.dias} dias de teste.</p>
      {i.guardados > 0 && (
        <div className={e.linha}>
          <div className={e.quem}><b>Você tem {meses(i.guardados)}</b><span className={`${e.mut} ${e.peq}`}>{!temPlano ? "Vale quando você escolher um plano." : cartao ? "Com o cartão automático ligado, ele espera você usar." : "Entra sozinho na próxima mensalidade."}</span></div>
          {temPlano && cartao && <Janela botao="Usar agora" titulo="Usar o mês grátis?" enviar="Desligar o cartão e usar" mandar={mesGratis}><p className={e.mut}>O cartão automático é desligado, e a próxima mensalidade sai de graça. Depois, ligue o cartão de novo: ele só cobra a partir da seguinte.</p></Janela>}
        </div>
      )}
      {i.link && (
        <>
          <label className={e.campo} style={{ marginTop: 12 }}>Seu link<input className={e.fld} readOnly value={i.link} onFocus={(ev) => ev.target.select()} /></label>
          <div className={e.lin} style={{ marginTop: 12 }}>
            <button type="button" className={e.btn} onClick={copiar}>Copiar link</button>
            <a className={e.btn} href={zap("", `A gente usa o Treino na TV aqui na academia: o professor monta o treino no celular e ele aparece na TV. Por este link, o teste grátis é de ${i.dias} dias: ${i.link}`)} target="_blank" rel="noreferrer">Mandar no WhatsApp</a>
          </div>
          <p role="status" className={e.peq}>{copiado}</p>
        </>
      )}
      {conta && <p className={`${e.mut} ${e.peq}`}>{conta}</p>}
    </section>
  );
}
