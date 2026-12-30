"use client";

import { useState } from "react";
import { chaveBusca, juntar } from "../../../../lib/treino.js";
import { mostraTelefone } from "../../../../lib/aluno.js";
import Evolucao from "./evolucao";
import Editar from "./editar";
import Link from "./link";
import e from "../../sistema.module.css";

const POR_VEZ = 50;

// ALN-02
export default function Alunos({ alunos, treinos, gestao, academia }) {
  const [busca, setBusca] = useState("");
  const [quais, setQuais] = useState("");
  const [ate, setAte] = useState(POR_VEZ);
  const chave = chaveBusca(busca.trim());
  const vistos = alunos.filter((a) => a.arquivado === (quais === "arquivados") && chaveBusca(a.nome).includes(chave));
  const ativos = alunos.filter((a) => !a.arquivado).length;
  return (
    <>
      <div className={`${e.cab} ${e.entre}`}><div><h1>Alunos</h1><p>{ativos === 1 ? "1 aluno ativo" : `${ativos} alunos ativos`}</p></div><Editar treinos={treinos} /></div>
      {alunos.length > 0 && (
        <div className={e.filtros}>
          <label className={e.campo}>Buscar por nome<input className={e.fld} type="search" value={busca} onChange={(ev) => { setBusca(ev.target.value); setAte(POR_VEZ); }} /></label>
          <label className={e.campo}>Mostrar<select className={e.fld} value={quais} onChange={(ev) => { setQuais(ev.target.value); setAte(POR_VEZ); }}><option value="">Ativos</option><option value="arquivados">Arquivados</option></select></label>
        </div>
      )}
      <section className={e.cx}>
        <h2 className={e.sr}>Lista de alunos</h2>
        {vistos.slice(0, ate).map((a) => (
          <div key={a.id} className={e.linha}>
            <div className={e.quem}>
              <b>{a.nome}</b>
              <span className={`${e.mut} ${e.peq}`}>{a.treinos.length ? juntar(a.treinos.map((t) => t.nome)) : "Sem treino ainda"}{a.telefone && <><br />{mostraTelefone(a.telefone)}</>}{a.nota && <><br />{a.nota}</>}</span>
            </div>
            <div className={e.lin}>{!a.arquivado && <Link aluno={a} academia={academia} />}<Evolucao aluno={a} /><Editar aluno={a} treinos={treinos} gestao={gestao} /></div>
          </div>
        ))}
        {vistos.length > ate && <button type="button" className={e.btn} onClick={() => setAte(ate + POR_VEZ)}>Mostrar mais {Math.min(POR_VEZ, vistos.length - ate)}</button>}
        {!vistos.length && <p className={e.mut} role="status">{alunos.length ? "Nenhum aluno encontrado." : "Nenhum aluno ainda. Cadastre o primeiro e mande a ficha dele pelo WhatsApp."}</p>}
      </section>
    </>
  );
}
