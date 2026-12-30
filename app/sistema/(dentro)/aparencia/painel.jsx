"use client";

import { useEffect, useRef, useState } from "react";
import { A_SEGUIR, caraVisual, cobertas, LIMITE_CASA, partesIniciais, POR_BLOCO } from "../../../../lib/aparencia.js";
import { textoStatus, useAutoSalvar } from "../autosalvar";
import Logo from "./logo";
import Partes from "./partes";
import Layouts from "./layouts";
import Seguir from "./seguir";
import Visual from "./visual";
import { salvar, salvarDaTV } from "./acoes";
import e from "../../sistema.module.css";

const soVisual = ({ cor, fundo, imagemId, veu, arranjo, titulo, relogio, partes }) => ({ cor, fundo, imagemId, veu: veu ?? 70, arranjo: arranjo ?? "auto", titulo: titulo ?? "esquerda", relogio, partes });

// `tv`: aparência só dela (APA-18). Sem `tv`, a da academia.
export default function Painel({ inicial, tv, casa, logoInicial, qr, fundos, layouts }) {
  const [logo, setLogo] = useState(logoInicial);
  const { valor: v, mudar, status } = useAutoSalvar(inicial, tv ? (d) => salvarDaTV({ tv: tv.id, visual: soVisual(d) }) : (d) => salvar({ ...d, ...soVisual(d) }));
  const [pronto, setPronto] = useState(false); // o quadro só carrega com o ouvinte já ligado
  const [letra, setLetra] = useState(3);
  const quadro = useRef(null);
  const c = tv ? casa : v;
  const mandar = () => quadro.current?.contentWindow?.postMessage({ academia: c.nome.trim(), tvCara: { ...caraVisual(v), recado: c.recado.trim(), logo, placa: c.logoPlaca, ...(c.qrTreino && { qr }) } }, location.origin);
  useEffect(() => {
    const ouve = (ev) => { if (ev.origin === location.origin && ev.source === quadro.current?.contentWindow && typeof ev.data?.tvLetra === "number") setLetra(ev.data.tvLetra); };
    window.addEventListener("message", ouve);
    setPronto(true);
    return () => window.removeEventListener("message", ouve);
  }, []);
  useEffect(mandar);
  const aparecem = { marca: true, relogio: v.relogio, titulo: true, blocos: true, recado: !!c.recado.trim(), qr: c.qrTreino };
  const cobre = v.partes && cobertas(v.partes, aparecem);
  return (
    <div className={e.revisar}>
      <div className={e.pilha} style={{ gap: 10 }}>
        <h2 className={e.sr}>Prévia</h2>
        <div className={e.palco}>
          <div className={e.quadro}>{pronto && <iframe ref={quadro} title="Prévia da TV" src="/sistema/tv/previa?exemplo=1" onLoad={mandar} />}</div>
          {v.partes && <Partes partes={v.partes} aparecem={aparecem} mudar={(partes) => mudar({ partes }, 400)} />}
        </div>
        <div className={e.lin}>
          {v.partes ? <button type="button" className={e.btn} onClick={() => mudar({ partes: null })}>Voltar ao automático</button> : <button type="button" className={e.btn} onClick={() => mudar({ partes: partesIniciais() })}>Mover as partes da tela</button>}
          {tv && <Seguir volta tv={tv.id} />}
        </div>
        {v.partes && <p className={e.peq}>Arraste cada parte, ou puxe o canto para mudar o tamanho. No teclado, use as setas; com Shift, elas mudam o tamanho.</p>}
        {v.partes && letra < 1.5 && <p className={e.alerta} role="status">A letra dos blocos ficou pequena para ler de longe. Aumente a parte Blocos.</p>}
        {cobre && <p className={e.alerta} role="status">{cobre[0]} e {cobre[1]} estão uma em cima da outra.</p>}
        <p className={`${e.mut} ${e.peq}`}>Treino de exemplo. As posições valem para a tela do treino. O recado e o relógio aparecem também na aula.</p>
        <Layouts lista={layouts} visual={soVisual(v)} aplicar={(d) => mudar({ ...d, imagemId: fundos.includes(d.imagemId) ? d.imagemId : null })} />
      </div>
      <section className={`${e.cx} ${e.pilha}`}>
        {!tv && <label className={e.campo}>Nome da academia<input className={e.fld} maxLength={LIMITE_CASA.nome} autoComplete="off" value={v.nome} onChange={(ev) => mudar({ nome: ev.target.value }, 1000)} /></label>}
        {!tv && <Logo logo={logo} mudou={setLogo} placa={v.logoPlaca} mudarPlaca={(logoPlaca) => mudar({ logoPlaca })} />}
        {!tv && <label className={e.campo}>Recado no rodapé (opcional)<input className={e.fld} maxLength={LIMITE_CASA.recado} autoComplete="off" placeholder="Guarde as anilhas depois da série" value={v.recado} onChange={(ev) => mudar({ recado: ev.target.value }, 1000)} /></label>}
        <Visual v={v} mudar={mudar} fundos={fundos} />
        {!tv && (
          <>
            <label className={e.campo}>Um bloco por vez, trocar a cada<select className={e.fld} value={v.porBloco} onChange={(ev) => mudar({ porBloco: Number(ev.target.value) })}>{POR_BLOCO.map((n) => <option key={n} value={n}>{n} segundos</option>)}</select><span className={e.peq}>Vale para os treinos enviados com essa opção.</span></label>
            <label className={e.campo}>Aviso &quot;A seguir&quot; no EMOM<select className={e.fld} value={v.aSeguir} onChange={(ev) => mudar({ aSeguir: Number(ev.target.value) })}>{A_SEGUIR.map((n) => <option key={n} value={n}>{n ? `${n} segundos antes` : "Não mostrar"}</option>)}</select><span className={e.peq}>Mostra o próximo exercício antes de o minuto acabar, quando o bloco tem MIN 1, MIN 2.</span></label>
            <label className={e.op}><input type="checkbox" checked={v.qrTreino} onChange={(ev) => mudar({ qrTreino: ev.target.checked })} /><span className={e.quem} style={{ flexBasis: 0 }}><b>QR code do treino</b><span className={`${e.mut} ${e.peq}`}>O aluno abre no celular o treino que está na TV. Quem tiver o link vê sem conta</span></span></label>
          </>
        )}
        <p role="status" className={status.tipo === "erro" ? e.erro : `${e.mut} ${e.peq}`}>{textoStatus(status)}</p>
      </section>
    </div>
  );
}
