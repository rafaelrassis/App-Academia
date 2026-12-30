"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { dataCurta, DIAS } from "../../../../lib/horario.js";
import { juntar } from "../../../../lib/treino.js";
import { mudarDia } from "./acoes";
import e from "../../sistema.module.css";

// CAL-01 a 11. `aberto`: { livre: true, data } para o feriado, { data } para pôr, ou { data, t } para o treino de um dia; `ocupado` pergunta o que fazer (CAL-03).
const quantos = (n) => (n === 1 ? "1 treino" : `${n} treinos`);
function contar(f) {
  if (f.abre) return `Certo: a academia abre em ${dataCurta(f.abre)}, e o treino fica no dia.`;
  if (f.feriado) return `${dataCurta(f.feriado)} é feriado.${f.treinos ? ` ${quantos(f.treinos)} ${f.treinos === 1 ? "mudou" : "mudaram"} de dia. O último ficou em ${dataCurta(f.ate)}.` : ""}`;
  if (f.desmarcou) return `${dataCurta(f.desmarcou)} não é mais feriado.${f.treinos ? ` ${quantos(f.treinos)} ${f.treinos === 1 ? "voltou" : "voltaram"} de dia.` : ""}`;
  return f.tirou ? `${f.nome} saiu de ${dataCurta(f.data)}.` : `${f.nome} ficou em ${dataCurta(f.data)}${f.trocou?.length ? `, no lugar de ${juntar(f.trocou)}` : ""}.`;
}

export default function Mes({ envia, dias, hoje, treinos, gestao, marcar }) {
  const [aberto, setAberto] = useState(gestao && marcar ? { livre: true, data: marcar } : null);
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
    if (r.previsto) return setAberto({ livre: true, data: dados.data, previsto: r.previsto });
    dlg.current?.close();
    setFeito(r);
  }
  const mover = (data, t, para, modo) => fazer("mover", { treino: t.id, de: data, para, modo }, { data, t });
  const soltar = (para) => { const a = arrasta.current; setSobre(null); arrasta.current = null; if (a && a.data !== para) mover(a.data, a.t, para); };

  const nacional = aberto?.livre && !aberto.marcado ? dias.find((d) => d.data === aberto.data)?.nacional : null;
  const temAlgum = dias.some((d) => !d.fora && d.treinos.length);
  return (
    <>
      <div className={e.lin} style={{ marginBottom: 12 }}><button type="button" className={e.pri} onClick={() => abrir({ data: "" })}>Pôr treino em um dia</button>{gestao && <button type="button" className={e.btn} onClick={() => abrir({ livre: true, data: "" })}>Marcar feriado</button>}</div>
      <div role="status" style={feito ? { marginBottom: 12 } : undefined}>{feito && <p className={e.aviso}>{contar(feito)}</p>}</div>
      {!aberto && <p className={e.erro} role="alert">{erro}</p>}
      <div className={e.semana7} aria-hidden="true">{DIAS.map((d) => <span key={d}>{d}</span>)}</div>
      <div className={e.mes}>
        {dias.map((d) => {
          const passou = d.data < hoje;
          return (
            <section
              key={d.data} aria-label={`${dataCurta(d.data)}${d.data === hoje ? ", hoje" : ""}`}
              className={[e.casaDia, d.fora && e.outroMes, passou && e.passou, d.data === hoje && e.hoje, !d.treinos.length && !d.feriado && !d.nacional && e.vazio, sobre === d.data && e.sobre].filter(Boolean).join(" ")}
              onDragOver={(ev) => { if (!passou && arrasta.current) { ev.preventDefault(); setSobre(d.data); } }} onDragLeave={(ev) => { if (!ev.currentTarget.contains(ev.relatedTarget)) setSobre(null); }} onDrop={(ev) => { ev.preventDefault(); soltar(d.data); }}
            >
              <h3><span className={e.num}>{Number(d.data.slice(8))}</span><span className={e.extenso}>{d.data === hoje ? "Hoje, " : ""}{dataCurta(d.data)}</span></h3>
              {d.feriado && (gestao && !passou ? <button type="button" className={`${e.ficha} ${e.livre}`} onClick={() => abrir({ livre: true, data: d.data, marcado: true, mudou: d.mudou })}>Feriado{d.nacional && <span>{d.nacional.nome}</span>}</button> : <span className={`${e.mut} ${e.peq}`}>Feriado{d.nacional && `, ${d.nacional.nome}`}</span>)}
              {!d.feriado && d.nacional && (gestao && !passou
                ? <button type="button" className={`${e.ficha} ${e.livre}`} aria-label={`Marcar ${d.nacional.nome}, ${dataCurta(d.data)}, como feriado`} onClick={() => abrir({ livre: true, data: d.data })}>{d.nacional.nome}<span>{d.nacional.facultativo ? "Facultativo. Marcar feriado" : "Marcar feriado"}</span></button>
                : <span className={`${e.mut} ${e.peq}`}>{d.nacional.nome}</span>)}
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
        {aberto?.marcado ? (
          <form method="dialog">
            <h2 id="dia-t">{dataCurta(aberto.data)} é feriado</h2>
            <p className={e.mut}>{aberto.mudou ? `${quantos(aberto.mudou)} ${aberto.mudou === 1 ? "mudou" : "mudaram"} de dia por causa dele.` : "Nenhum treino mudou de dia por causa dele."}</p>
            <div className={e.pilha} style={{ gap: 8 }}>
              {aberto.mudou > 0 && <button type="button" className={e.pri} disabled={indo} onClick={() => fazer("desmarcar", { data: aberto.data, trazer: true })}>{indo ? "Aguarde…" : "Desmarcar e trazer os treinos de volta"}</button>}
              <button type="button" className={e.btn} disabled={indo} onClick={() => fazer("desmarcar", { data: aberto.data })}>Só desmarcar</button>
              <button className={e.btn}>Cancelar</button>
            </div>
            <p className={e.erro} role="alert">{erro}</p>
          </form>
        ) : aberto?.livre ? (
          <form onSubmit={(ev) => { ev.preventDefault(); fazer("feriado", { data: aberto.data, certo: !!aberto.previsto }); }}>
            <h2 id="dia-t">Marcar feriado</h2>
            {nacional && <p className={e.mut}>{nacional.nome}, {dataCurta(nacional.data)}{nacional.facultativo ? ". Ponto facultativo" : ""}</p>}
            <label className={e.campo}>Dia<input type="date" required className={e.fld} min={hoje} value={aberto.data} onChange={(ev) => { const data = ev.target.value; setErro(""); setAberto({ livre: true, data }); }} /></label>
            {aberto.previsto
              ? <p role="status">{aberto.previsto.treinos ? `O treino desse dia vai para ${dataCurta(aberto.previsto.volta)}, e os seguintes andam junto. ${quantos(aberto.previsto.treinos)} ${aberto.previsto.treinos === 1 ? "muda" : "mudam"} de dia, com o horário das TVs. O último fica em ${dataCurta(aberto.previsto.ate)}.` : "Não há treino nesse dia. Ele só fica marcado."}</p>
              : <p className={`${e.mut} ${e.peq}`}>O treino do feriado vai para o próximo dia de treino, e os seguintes andam junto.</p>}
            <p className={e.erro} role="alert">{erro}</p>
            <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button><button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : aberto.previsto ? "Confirmar feriado" : "Ver o que muda"}</button></div>
            {nacional && !aberto.previsto && <button type="button" className={e.btn} disabled={indo} onClick={() => fazer("abre", { data: aberto.data })}>A academia abre nesse dia</button>}
          </form>
        ) : aberto?.ocupado ? (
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
            <div className={e.lin}><Link className={e.btn} href={`/sistema/treinos/${aberto.t.id}`}>Ver treino</Link>{envia && <Link className={e.btn} href={`/sistema/aulas/nova?treino=${aberto.t.id}`}>Iniciar aula</Link>}</div>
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
