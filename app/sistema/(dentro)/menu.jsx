"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconeMenu } from "./icones";
import e from "../sistema.module.css";

export default function Menu({ nome, papel, gestao, equipe }) {
  const dlg = useRef(null);
  const aqui = usePathname();
  const fecha = () => dlg.current.close();
  const item = (href, texto) => (
    <Link className={e.nav} href={href} onClick={fecha} aria-current={aqui === href ? "page" : undefined}><IconeMenu nome={href} />{texto}</Link>
  );
  return (
    <>
      <button type="button" className={e.riscos} aria-label="Menu" aria-haspopup="dialog" onClick={() => dlg.current.showModal()}>
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
      <dialog ref={dlg} className={e.gaveta} aria-labelledby="menu-t">
        <div className={e.lin}><h2 id="menu-t">Menu</h2><button type="button" className={e.btn} onClick={fecha}>Fechar</button></div>
        <nav aria-label="Principal">
          <h3>Dia a dia</h3>
          {item("/sistema", "Início")}
          {item("/sistema/treinos", "Treinos")}
          {item("/sistema/calendario", "Calendário")}
          {item("/sistema/exercicios", "Exercícios")}
          {item("/sistema/tvs", "TVs")}
          {gestao && <><h3>Gestão</h3>{item("/sistema/programacao", "Programação")}{item("/sistema/propaganda", "Propaganda")}{item("/sistema/aparencia", "Aparência")}{item("/sistema/equipamentos", "Equipamentos")}{item("/sistema/funcionamento", "Horário de funcionamento")}{item("/sistema/relatorio", "Relatório de uso")}{item("/sistema/contas", "Contas")}</>}
          {equipe && <><h3>Equipe</h3>{item("/sistema/equipe", "Formatos novos")}</>}
          <h3>{nome}, {papel}</h3>
          {item("/sistema/conta", "Minha conta")}
        </nav>
      </dialog>
    </>
  );
}
