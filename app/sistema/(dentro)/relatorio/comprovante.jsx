"use client";

import { useEffect, useRef, useState } from "react";
import { comprovante } from "./acoes";
import { desenhar, textoDe } from "./desenho";
import e from "../../sistema.module.css";

const PERIODOS = [["mes", "Este mês"], ["passado", "Mês passado"], ["7", "Últimos 7 dias"], ["30", "Últimos 30 dias"], ["90", "Últimos 90 dias"]];

// REL-09
export default function Comprovante({ nome, dias, cor }) {
  const dlg = useRef(null), pedido = useRef(0);
  const [periodo, setPeriodo] = useState(String(dias));
  const [c, setC] = useState(null); // { dados, arquivo, url }
  const [erro, setErro] = useState("");
  const ultimo = c?.url;
  useEffect(() => () => { if (ultimo) URL.revokeObjectURL(ultimo); }, [ultimo]);
  async function montar(qual) {
    const vez = ++pedido.current;
    setPeriodo(qual); setC(null); setErro("");
    try {
      const dados = await comprovante({ nome, periodo: Number(qual) || qual });
      if (dados.erro) throw new Error(dados.erro);
      const estilo = getComputedStyle(dlg.current);
      const arquivo = dados.vezes ? await desenhar(dados, cor, { titulo: estilo.getPropertyValue("--cond").trim() || "sans-serif", texto: estilo.fontFamily }) : null;
      if (vez === pedido.current) setC({ dados, arquivo, url: arquivo && URL.createObjectURL(arquivo) });
    } catch { if (vez === pedido.current) setErro("Não deu para montar o comprovante. Confira a internet e tente de novo."); }
  }
  const partilha = c?.arquivo && navigator.canShare?.({ files: [c.arquivo] });
  // O texto não vai junto da imagem: há aparelho que, com os dois, manda só o texto.
  const mandar = async () => { try { await navigator.share({ files: [c.arquivo] }); } catch (x) { if (x.name !== "AbortError") setErro("Este aparelho não compartilhou a imagem. Baixe e mande pelo WhatsApp."); } };
  return (
    <>
      <button type="button" className={e.btn} aria-label={`Comprovante: ${nome}`} onClick={() => { dlg.current.showModal(); montar(periodo); }}>Comprovante</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby={`c-${nome}`}>
        <form method="dialog">
          <h2 id={`c-${nome}`}>Comprovante de {nome}</h2>
          <label className={e.campo}>Período<select className={e.fld} value={periodo} onChange={(ev) => montar(ev.target.value)}>{PERIODOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
          {!c && !erro && <p role="status" className={e.mut}>Montando…</p>}
          {c && !c.arquivo && <p role="status">Nenhum anúncio de {nome} passou neste período.</p>}
          {c?.url && <img className={e.recibo} src={c.url} alt={textoDe(c.dados).replace(/\*/g, "")} />}
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}>
            <button className={e.btn}>Fechar</button>
            {c?.arquivo && <a className={e.btn} href={`https://wa.me/?text=${encodeURIComponent(textoDe(c.dados))}`} target="_blank" rel="noreferrer">Mandar só o texto</a>}
            {c?.arquivo && <a className={partilha ? e.btn : e.pri} href={c.url} download={c.arquivo.name}>Baixar imagem</a>}
            {partilha && <button type="button" className={e.pri} onClick={mandar}>Mandar imagem</button>}
          </div>
        </form>
      </dialog>
    </>
  );
}
