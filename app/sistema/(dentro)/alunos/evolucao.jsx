"use client";

import { useRef, useState } from "react";
import { MEDIDAS, mostraPeso } from "../../../../lib/aluno.js";
import { dataBR } from "../../../../lib/cobranca.js";
import { dataCurta } from "../../../../lib/horario.js";
import Grafico from "../../grafico";
import { usePedido } from "../pedido";
import { cargas, medidas, tirarMedida, anotarMedida } from "./acoes";
import e from "../../sistema.module.css";

// ALN-11 e 12, ARE-06 e 09
export default function Evolucao({ aluno }) {
  const dlg = useRef(null);
  const [r, setR] = useState(null), [m, setM] = useState(null), [aba, setAba] = useState("cargas");
  const { pede, erro, indo, setErro } = usePedido();
  const buscar = () => pede(async () => { const [c, md] = await Promise.all([cargas({ id: aluno.id }), aluno.arquivado ? { ok: true, medidas: [], fora: true } : medidas({ id: aluno.id })]); return c.erro ? c : md.erro ? md : { c, md }; }, ({ c, md }) => { setR(c); setM(md); });
  const abrir = () => { setR(null); setM(null); setAba("cargas"); dlg.current.showModal(); buscar(); };
  const t = `ev-${aluno.id}`;
  return (
    <>
      <button type="button" className={e.btn} aria-label={`Evolução: ${aluno.nome}`} onClick={abrir}>Evolução</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby={t}>
        <div className={e.pilha} style={{ gap: 14 }}>
          <h2 id={t}>Evolução de {aluno.nome}</h2>
          <div className={e.lin} style={{ justifyContent: "flex-start" }}>{[["cargas", "Cargas"], ["medidas", "Medidas"]].map(([k, n]) => <button key={k} type="button" className={aba === k ? e.pri : e.btn} aria-pressed={aba === k} onClick={() => { setErro(""); setAba(k); }}>{n}</button>)}</div>
          {!r && !erro && <p className={e.mut} role="status">Buscando…</p>}
          {r && aba === "cargas" && (
            <>
              <p className={e.mut}>{r.treinou ? `Treinou em ${r.treinou} ${r.treinou === 1 ? "dia" : "dias"} nos últimos 30.` : "Nenhum treino terminado nos últimos 30 dias."}</p>
              {r.cargas.map((c) => (
                <details key={c.nome}>
                  <summary className={e.linha} style={{ cursor: "pointer" }}><div className={e.quem}><b>{c.nome}</b><span className={`${e.mut} ${e.peq}`}>{dataCurta(c.dia)}{c.maior > c.ultima && `. Maior: ${mostraPeso(c.maior)} kg`}</span></div><b>{mostraPeso(c.ultima)} kg</b></summary>
                  {c.pontos.length > 1 ? <Grafico nome={c.nome} pontos={c.pontos} /> : <p className={`${e.mut} ${e.peq}`}>O gráfico aparece com 2 dias anotados.</p>}
                </details>
              ))}
              {!r.cargas.length && <p className={e.mut}>Nada anotado ainda. O aluno anota na própria ficha, pelo link.</p>}
            </>
          )}
          {m && aba === "medidas" && (m.autorizou
            ? <Medidas m={m} indo={indo} guardar={(d, foi) => pede(() => anotarMedida({ id: aluno.id, ...d }), () => { foi(); buscar(); })} tirar={(dia) => pede(() => tirarMedida({ id: aluno.id, dia }), buscar)} />
            : <p className={e.mut}>{m.fora ? "Volte o aluno para ativos para ver as medidas." : m.temLogin ? "Falta o aluno autorizar. Ele entra na área dele, abre Medidas e toca em Autorizar." : "Primeiro, mande o login ao aluno em Mandar ficha. Depois, ele autoriza na área dele, em Medidas."} Medidas do corpo são dado sensível na lei, por isso quem decide é o aluno.</p>)}
          <p className={e.erro} role="alert">{erro}</p>
          <button type="button" className={e.btn} onClick={() => dlg.current.close()}>Fechar</button>
        </div>
      </dialog>
    </>
  );
}

function Medidas({ m, indo, guardar, tirar }) {
  const campos = Object.entries(MEDIDAS);
  return (
    <>
      <form onSubmit={(ev) => { ev.preventDefault(); const f = ev.currentTarget; guardar(Object.fromEntries(new FormData(f)), () => f.reset()); }}>
        <label className={e.campo}>Data (vazio é hoje)<input className={e.fld} name="dia" type="date" /></label>
        <div className={e.agendar}>{campos.map(([k, x]) => <label key={k} className={e.campo}>{x.nome}, {x.un}<input className={e.fld} name={k} inputMode="decimal" maxLength={6} autoComplete="off" /></label>)}</div>
        <p className={`${e.mut} ${e.peq}`}>Preencha só o que mediu. A mesma data substitui a anterior.</p>
        <button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : "Guardar medidas"}</button>
      </form>
      <GraficosDeMedidas medidas={m.medidas} />
      {m.medidas.map((x) => <div key={x.dia} className={e.linha}><div className={e.quem}><b>{dataBR(x.dia)}</b><span className={`${e.mut} ${e.peq}`}>{campos.filter(([k]) => x[k] != null).map(([k, c]) => `${c.nome} ${mostraPeso(x[k])} ${c.un}`).join(", ")}</span></div><button type="button" className={e.perigo} disabled={indo} aria-label={`Apagar medidas de ${dataBR(x.dia)}`} onClick={() => tirar(x.dia)}>Apagar</button></div>)}
    </>
  );
}
export function GraficosDeMedidas({ medidas }) {
  return Object.entries(MEDIDAS).filter(([k]) => k !== "altura").map(([k, x]) => [k, x, medidas.filter((m) => m[k] != null).map((m) => [m.dia, m[k]]).reverse()]).filter(([, , p]) => p.length > 1)
    .map(([k, x, p]) => <details key={k} open={k === "peso"}><summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer", fontWeight: 600 }}>{x.nome}</summary><Grafico nome={x.nome} pontos={p} un={x.un} /></details>);
}
