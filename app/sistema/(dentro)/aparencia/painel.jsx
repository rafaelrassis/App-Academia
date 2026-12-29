"use client";

import { useEffect, useRef, useState } from "react";
import { CORES, hexDa, LIMITE_CASA } from "../../../../lib/aparencia.js";
import { textoStatus, useAutoSalvar } from "../autosalvar";
import { salvar } from "./acoes";
import e from "../../sistema.module.css";

export default function Painel({ inicial }) {
  const { valor: v, mudar, status } = useAutoSalvar(inicial, salvar);
  const [pronto, setPronto] = useState(false); // o quadro só carrega com o ouvinte já ligado
  const quadro = useRef(null);
  const mandar = () => quadro.current?.contentWindow?.postMessage({ academia: v.nome.trim(), tvCara: { cor: hexDa(v.cor), recado: v.recado.trim(), relogio: v.relogio } }, location.origin);
  useEffect(() => setPronto(true), []);
  useEffect(mandar);
  return (
    <div className={e.revisar}>
      <div className={e.pilha} style={{ gap: 10 }}>
        <h2 className={e.sr}>Prévia</h2>
        <div className={e.quadro}>{pronto && <iframe ref={quadro} title="Prévia da TV" src="/sistema/tv/previa?exemplo=1" onLoad={mandar} />}</div>
        <p className={`${e.mut} ${e.peq}`}>Treino de exemplo. O recado e o relógio aparecem no treino e na aula.</p>
      </div>
      <section className={`${e.cx} ${e.pilha}`}>
        <label className={e.campo}>Nome da academia<input className={e.fld} maxLength={LIMITE_CASA.nome} autoComplete="off" value={v.nome} onChange={(ev) => mudar({ nome: ev.target.value }, 1000)} /></label>
        <label className={e.campo}>Recado no rodapé (opcional)<input className={e.fld} maxLength={LIMITE_CASA.recado} autoComplete="off" placeholder="Guarde as anilhas depois da série" value={v.recado} onChange={(ev) => mudar({ recado: ev.target.value }, 1000)} /></label>
        <fieldset className={e.cores}>
          <legend>Cor de destaque</legend>
          {CORES.map(([id, nome, hex]) => (
            <label key={id} className={e.cor}><input type="radio" name="cor" checked={v.cor === id} onChange={() => mudar({ cor: id })} /><i style={{ background: hex }} aria-hidden="true" />{nome}</label>
          ))}
        </fieldset>
        <label className={e.op}><input type="checkbox" checked={v.relogio} onChange={(ev) => mudar({ relogio: ev.target.checked })} />Mostrar relógio</label>
        <p role="status" className={status.tipo === "erro" ? e.erro : `${e.mut} ${e.peq}`}>{textoStatus(status)}</p>
      </section>
    </div>
  );
}
