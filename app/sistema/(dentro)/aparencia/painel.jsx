"use client";

import { useEffect, useRef, useState } from "react";
import { A_SEGUIR, ARRANJOS, CORES, FUNDOS, fundoDe, hexDa, LIMITE_CASA, POR_BLOCO, TITULOS } from "../../../../lib/aparencia.js";
import { textoStatus, useAutoSalvar } from "../autosalvar";
import Logo from "./logo";
import { salvar } from "./acoes";
import e from "../../sistema.module.css";

export default function Painel({ inicial, logoInicial, qr }) {
  const [logo, setLogo] = useState(logoInicial);
  const { valor: v, mudar, status } = useAutoSalvar(inicial, salvar);
  const [pronto, setPronto] = useState(false); // o quadro só carrega com o ouvinte já ligado
  const quadro = useRef(null);
  const mandar = () => quadro.current?.contentWindow?.postMessage({ academia: v.nome.trim(), tvCara: { cor: hexDa(v.cor), recado: v.recado.trim(), relogio: v.relogio, fundo: fundoDe(v.fundo), arranjo: v.arranjo, titulo: v.titulo, logo, placa: v.logoPlaca, ...(v.qrTreino && { qr }) } }, location.origin);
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
        <Logo logo={logo} mudou={setLogo} placa={v.logoPlaca} mudarPlaca={(logoPlaca) => mudar({ logoPlaca })} />
        <label className={e.campo}>Recado no rodapé (opcional)<input className={e.fld} maxLength={LIMITE_CASA.recado} autoComplete="off" placeholder="Guarde as anilhas depois da série" value={v.recado} onChange={(ev) => mudar({ recado: ev.target.value }, 1000)} /></label>
        <fieldset className={e.cores}>
          <legend>Cor de destaque</legend>
          {CORES.map(([id, nome, hex]) => (
            <label key={id} className={e.cor}><input type="radio" name="cor" checked={v.cor === id} onChange={() => mudar({ cor: id })} /><i style={{ background: hex }} aria-hidden="true" />{nome}</label>
          ))}
        </fieldset>
        <fieldset className={e.cores}>
          <legend>Fundo</legend>
          {FUNDOS.map(([id, nome, , cartao]) => (
            <label key={id} className={e.cor}><input type="radio" name="fundo" checked={v.fundo === id} onChange={() => mudar({ fundo: id })} /><i style={{ background: cartao, border: "1px solid var(--mut)" }} aria-hidden="true" />{nome}</label>
          ))}
        </fieldset>
        <label className={e.campo}>Blocos do treino<select className={e.fld} value={v.arranjo} onChange={(ev) => mudar({ arranjo: ev.target.value })}>{ARRANJOS.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select>{v.arranjo !== "auto" && <span className={e.peq}>Se a letra ficar pequena, a TV usa o automático nesse treino.</span>}</label>
        <label className={e.campo}>Um bloco por vez, trocar a cada<select className={e.fld} value={v.porBloco} onChange={(ev) => mudar({ porBloco: Number(ev.target.value) })}>{POR_BLOCO.map((n) => <option key={n} value={n}>{n} segundos</option>)}</select><span className={e.peq}>Vale para os treinos enviados com essa opção.</span></label>
        <label className={e.campo}>Aviso &quot;A seguir&quot; no EMOM<select className={e.fld} value={v.aSeguir} onChange={(ev) => mudar({ aSeguir: Number(ev.target.value) })}>{A_SEGUIR.map((n) => <option key={n} value={n}>{n ? `${n} segundos antes` : "Não mostrar"}</option>)}</select><span className={e.peq}>Mostra o próximo exercício antes de o minuto acabar, quando o bloco tem MIN 1, MIN 2.</span></label>
        <label className={e.campo}>Nome do treino<select className={e.fld} value={v.titulo} onChange={(ev) => mudar({ titulo: ev.target.value })}>{TITULOS.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select></label>
        <label className={e.op}><input type="checkbox" checked={v.relogio} onChange={(ev) => mudar({ relogio: ev.target.checked })} />Mostrar relógio</label>
        <label className={e.op}><input type="checkbox" checked={v.qrTreino} onChange={(ev) => mudar({ qrTreino: ev.target.checked })} /><span className={e.quem} style={{ flexBasis: 0 }}><b>QR code do treino</b><span className={`${e.mut} ${e.peq}`}>O aluno abre no celular o treino que está na TV. Quem tiver o link vê sem conta</span></span></label>
        <p role="status" className={status.tipo === "erro" ? e.erro : `${e.mut} ${e.peq}`}>{textoStatus(status)}</p>
      </section>
    </div>
  );
}
