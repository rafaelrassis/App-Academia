"use client";

import { mostraTelefone } from "../../../../lib/aluno.js";
import Janela from "../janela";
import e from "../../sistema.module.css";

export function CamposDeDados({ atual }) {
  return (
    <>
      <label className={e.campo}>WhatsApp de quem cuida do plano<input className={e.fld} name="contato" type="tel" maxLength={25} autoComplete="off" placeholder="(11) 99999-8888" defaultValue={mostraTelefone(atual.contato)} /></label>
      <label className={e.campo}>CPF ou CNPJ<input className={e.fld} name="documento" maxLength={20} autoComplete="off" defaultValue={atual.documento} /></label>
      <label className={e.campo}>Nome completo ou razão social<input className={e.fld} name="razao" maxLength={120} autoComplete="off" defaultValue={atual.razao} /></label>
      <label className={e.campo}>E-mail para a nota fiscal<input className={e.fld} name="emailNota" type="email" maxLength={254} autoComplete="off" defaultValue={atual.emailNota} /></label>
    </>
  );
}
// COB-18
export default function Dados({ atual, guardar }) {
  return (
    <section className={e.cx}>
      <h2>Dados da contratação</h2>
      <div className={e.linha}>
        <div className={e.quem}><b>{atual.razao || "Nome e CNPJ não informados"}</b><span className={`${e.mut} ${e.peq}`}>{[atual.documento, mostraTelefone(atual.contato), atual.emailNota].filter(Boolean).join(", ") || "Servem para a nota fiscal e para a equipe falar com você"}</span></div>
        <Janela botao={atual.razao ? "Mudar" : "Preencher"} titulo="Dados da contratação" mandar={guardar}><p className={e.mut}>Só você e a equipe do Treino na TV veem.</p><CamposDeDados atual={atual} /></Janela>
      </div>
    </section>
  );
}
