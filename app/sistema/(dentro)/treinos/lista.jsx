"use client";

import { useState } from "react";
import Link from "next/link";
import { chaveBusca, contarBlocos } from "../../../../lib/treino.js";
import e from "../../sistema.module.css";

const COR = { "Em aula": "ok", "Na TV": "ok", "Mudanças não enviadas": "atento" };

// TRE-01 e TRE-23
export default function Lista({ treinos, modalidades }) {
  const [busca, setBusca] = useState("");
  const [mod, setMod] = useState("");
  const chave = chaveBusca(busca.trim());
  const vistos = treinos.filter((t) => (!mod || t.modalidade === mod) && chaveBusca(t.nome).includes(chave));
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
      </div>
      <section className={e.cx}>
        <h2 className={e.sr}>Lista de treinos</h2>
        {vistos.map((t) => (
          <div key={t.id} className={e.linha}>
            <div className={e.quem}><b>{t.nome}</b><span className={`${e.mut} ${e.peq}`}>{t.modalidade}, {contarBlocos(t.blocos)}<br />{t.mudou}</span></div>
            <span className={e[COR[t.estado]] ?? e.selo}>{t.estado}</span>
            <div className={e.lin}>
              <Link className={e.btn} href={`/sistema/treinos/${t.id}`} aria-label={`Editar: ${t.nome}`}>Editar</Link>
              <Link className={e.btn} href={`/sistema/treinos/${t.id}/revisar`} aria-label={`Enviar para a TV: ${t.nome}`}>Enviar para a TV</Link>
              <Link className={e.btn} href={`/sistema/aulas/nova?treino=${t.id}`} aria-label={`Iniciar aula: ${t.nome}`}>Iniciar aula</Link>
            </div>
          </div>
        ))}
        {!vistos.length && <p className={e.mut} role="status">Nenhum treino encontrado.</p>}
      </section>
    </>
  );
}
