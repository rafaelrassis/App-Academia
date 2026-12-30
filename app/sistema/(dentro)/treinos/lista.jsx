"use client";

import { useState } from "react";
import Link from "next/link";
import { chaveBusca, contarBlocos } from "../../../../lib/treino.js";
import e from "../../sistema.module.css";

const COR = { "Em aula": "ok", "Na TV": "ok", "Mudanças não enviadas": "atento" };

// TRE-01 e TRE-23
export default function Lista({ treinos, modalidades, envia }) {
  const [busca, setBusca] = useState("");
  const [mod, setMod] = useState("");
  const [per, setPer] = useState("");
  const chave = chaveBusca(busca.trim());
  // PDF-17: com meses importados, o padrão esconde os dias que já passaram.
  const comDia = treinos.some((t) => t.data);
  const noPeriodo = (t) => (!comDia || per === "todos" ? true : per === "dias" ? t.data && !t.passou : per === "sem" ? !t.data : !t.passou);
  const ordem = (l) => (per === "dias" ? [...l].sort((a, b) => a.data.localeCompare(b.data)) : l);
  const vistos = ordem(treinos.filter((t) => noPeriodo(t) && (!mod || t.modalidade === mod) && chaveBusca(t.nome).includes(chave)));
  if (!treinos.length) return <section className={e.cx}><p className={e.mut}>Nenhum treino ainda. Toque em Novo treino para começar.</p></section>;
  return (
    <>
      <div className={e.filtros}>
        <label className={e.campo}>Buscar por nome<input className={e.fld} type="search" value={busca} onChange={(ev) => setBusca(ev.target.value)} /></label>
        <label className={e.campo}>Modalidade
          <select className={e.fld} value={modalidades.includes(mod) ? mod : ""} onChange={(ev) => setMod(ev.target.value)}>
            <option value="">Todas</option>
            {modalidades.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        {comDia && (
          <label className={e.campo}>Dia
            <select className={e.fld} value={per} onChange={(ev) => setPer(ev.target.value)}><option value="">Sem os que já passaram</option><option value="dias">Com dia marcado, em ordem</option><option value="sem">Sem dia marcado</option><option value="todos">Todos</option></select>
          </label>
        )}
      </div>
      <section className={e.cx}>
        <h2 className={e.sr}>Lista de treinos</h2>
        {vistos.map((t) => (
          <div key={t.id} className={e.linha}>
            <div className={e.quem}><b>{t.nome}</b>{t.dia && <span className={e.peq}>{t.dia}<br /></span>}<span className={`${e.mut} ${e.peq}`}>{t.modalidade}, {contarBlocos(t.blocos)}<br />{t.mudou}</span></div>
            <span className={e[COR[t.estado]] ?? e.selo}>{t.estado}</span>
            <div className={e.lin}>
              <Link className={e.btn} href={`/sistema/treinos/${t.id}`} aria-label={`Editar: ${t.nome}`}>Editar</Link>
              {envia && <Link className={e.btn} href={`/sistema/treinos/${t.id}/revisar`} aria-label={`Enviar para a TV: ${t.nome}`}>Enviar para a TV</Link>}
              {envia && <Link className={e.btn} href={`/sistema/aulas/nova?treino=${t.id}`} aria-label={`Iniciar aula: ${t.nome}`}>Iniciar aula</Link>}
            </div>
          </div>
        ))}
        {!vistos.length && <p className={e.mut} role="status">Nenhum treino encontrado.</p>}
      </section>
    </>
  );
}
