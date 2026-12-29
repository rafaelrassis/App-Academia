"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { dataCurta, DIAS } from "../../../../lib/horario.js";
import { juntar } from "../../../../lib/treino.js";
import { mudarDia } from "./acoes";
import e from "../../sistema.module.css";

// CAL-01 a 06. `aberto`: { data } para pôr, ou { data, t } para o treino de um dia; `ocupado` pergunta o que fazer (CAL-03).
export default function Mes({ dias, hoje, treinos }) {
  const [aberto, setAberto] = useState(null);
  const [feito, setFeito] = useState(null);
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const [sobre, setSobre] = useState(null); // dia embaixo do treino arrastado
  const arrasta = useRef(null);
  const dlg = useRef(null);
  useEffect(() => { if (aberto && !dlg.current.open) dlg.current.showModal(); }, [aberto]);
  const abrir = (x) => { setErro(""); setFeito(null); setAberto(x); };

  async function fazer(acao, dados, se) {
    setIndo(true); setErro(""); setFeito(null);
    let r;
    try { r = await mudarDia(acao, dados); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r.ocupado) return setAberto({ ...se, para: dados.para, ocupado: r.ocupado });
    if (r.erro) { setErro(r.erro); return; }
    dlg.current?.close();
    setFeito(r);
  }
  const mover = (data, t, para, modo) => fazer("mover", { treino: t.id, de: data, para, modo }, { data, t });
  const soltar = (para) => { const a = arrasta.current; setSobre(null); arrasta.current = null; if (a && a.data !== para) mover(a.data, a.t, para); };

  const temAlgum = dias.some((d) => !d.fora && d.treinos.length);
  return (
    <>
      <div className={e.lin} style={{ marginBottom: 12 }}><button type="button" className={e.pri} onClick={() => abrir({ data: "" })}>Pôr treino em um dia</button></div>
      <div role="status" style={feito ? { marginBottom: 12 } : undefined}>{feito && <p className={e.aviso}>{feito.tirou ? `${feito.nome} saiu de ${dataCurta(feito.data)}.` : `${feito.nome} ficou em ${dataCurta(feito.data)}${feito.trocou?.length ? `, no lugar de ${juntar(feito.trocou)}` : ""}.`}</p>}</div>
      {!aberto && <p className={e.erro} role="alert">{erro}</p>}
      <div className={e.semana7} aria-hidden="true">{DIAS.map((d) => <span key={d}>{d}</span>)}</div>
      <div className={e.mes}>
        {dias.map((d) => {
          const passou = d.data < hoje;
          return (
            <section
              key={d.data} aria-label={`${dataCurta(d.data)}${d.data === hoje ? ", hoje" : ""}`}
              className={[e.casaDia, d.fora && e.outroMes, passou && e.passou, d.data === hoje && e.hoje, !d.treinos.length && e.vazio, sobre === d.data && e.sobre].filter(Boolean).join(" ")}
              onDragOver={(ev) => { if (!passou && arrasta.current) { ev.preventDefault(); setSobre(d.data); } }} onDragLeave={(ev) => { if (!ev.currentTarget.contains(ev.relatedTarget)) setSobre(null); }} onDrop={(ev) => { ev.preventDefault(); soltar(d.data); }}
            >
              <h3><span className={e.num}>{Number(d.data.slice(8))}</span><span className={e.extenso}>{d.data === hoje ? "Hoje, " : ""}{dataCurta(d.data)}</span></h3>
              {d.treinos.map((t) => (
                <button
                  key={t.id} type="button" className={e.ficha} draggable={!passou} disabled={indo}
                  onDragStart={(ev) => { ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", t.nome); arrasta.current = { data: d.data, t }; }} onDragEnd={() => { arrasta.current = null; setSobre(null); }}
                  onClick={() => abrir({ data: d.data, t, passou })}
                ><b>{t.nome}</b>{t.tvs.map((x) => <span key={x}>{x}</span>)}{t.conferir && !passou && <span className={e.alerta}>Falta conferir</span>}</button>
              ))}
              {!passou && <button type="button" className={e.mais} aria-label={`Pôr treino em ${dataCurta(d.data)}`} onClick={() => abrir({ data: d.data })}>+</button>}
            </section>
          );
        })}
      </div>
      {!temAlgum && <p className={e.mut} style={{ marginTop: 12 }}>Nenhum treino neste mês. Ponha um em um dia, ou use <Link className={e.lk} href="/sistema/treinos/importar">Importar meses</Link>.</p>}
      <p className={`${e.mut} ${e.peq}`} style={{ marginTop: 16 }}>O que as TVs repetem toda semana fica em Programação.</p>

      <dialog ref={dlg} className={e.dlg} aria-labelledby="dia-t" onClose={() => { setAberto(null); setErro(""); }}>
        {aberto?.ocupado ? (
          <form method="dialog">
            <h2 id="dia-t">{dataCurta(aberto.para)} já tem treino</h2>
            <p className={e.mut}>Lá está {juntar(aberto.ocupado)}. O que fazer com {aberto.t.nome}?</p>
            <div className={e.pilha} style={{ gap: 8 }}>
              <button type="button" className={e.pri} disabled={indo} onClick={() => mover(aberto.data, aberto.t, aberto.para, "trocar")}>Trocar os dias entre eles</button>
              <button type="button" className={e.btn} disabled={indo} onClick={() => mover(aberto.data, aberto.t, aberto.para, "juntar")}>Deixar todos nesse dia</button>
              <button className={e.btn}>Cancelar</button>
            </div>
            <p className={e.erro} role="alert">{erro}</p>
          </form>
        ) : aberto?.t ? (
          <form key={`${aberto.t.id}-${aberto.data}`} onSubmit={(ev) => { ev.preventDefault(); mover(aberto.data, aberto.t, new FormData(ev.currentTarget).get("para")); }}>
            <h2 id="dia-t">{aberto.t.nome}</h2>
            <p className={e.mut}>{dataCurta(aberto.data)}{aberto.t.tvs.length ? `. Na TV ${juntar(aberto.t.tvs)}` : ""}</p>
            <div className={e.lin}><Link className={e.btn} href={`/sistema/treinos/${aberto.t.id}`}>Ver treino</Link><Link className={e.btn} href={`/sistema/aulas/nova?treino=${aberto.t.id}`}>Iniciar aula</Link></div>
            {!aberto.passou && <label className={e.campo}>Mudar para<input type="date" name="para" required className={e.fld} min={hoje} defaultValue={aberto.data} /></label>}
            <p className={e.erro} role="alert">{erro}</p>
            <div className={e.lin}>
              <button type="button" className={e.btn} onClick={() => dlg.current.close()}>Fechar</button>
              {!aberto.passou && <button type="button" className={e.perigo} disabled={indo} onClick={() => fazer("tirar", { treino: aberto.t.id, data: aberto.data })}>Tirar deste dia</button>}
              {!aberto.passou && <button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : "Mudar o dia"}</button>}
            </div>
          </form>
        ) : aberto && (
          <form key={aberto.data} onSubmit={(ev) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); fazer("por", { treino: f.get("treino"), data: f.get("data") }); }}>
            <h2 id="dia-t">Pôr treino em um dia</h2>
            <label className={e.campo}>Treino<select className={e.fld} name="treino" required defaultValue=""><option value="">Escolha</option>{treinos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></label>
            <label className={e.campo}>Dia<input type="date" name="data" required className={e.fld} min={hoje} defaultValue={aberto.data} /></label>
            <p className={`${e.mut} ${e.peq}`}>Ele aparece no Início nesse dia. Para ir sozinho para a TV, abra o treino, toque em Enviar para a TV e escolha Agendar um horário.</p>
            <p className={e.erro} role="alert">{erro}</p>
            <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button><button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : "Pôr no dia"}</button></div>
          </form>
        )}
      </dialog>
    </>
  );
}
