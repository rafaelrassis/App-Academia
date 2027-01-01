"use client";

import { useEffect, useRef } from "react";
import { mudarUnidade } from "../acoes";
import { usePedido } from "./pedido";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconeMenu } from "./icones";
import e from "../sistema.module.css";

export default function Menu({ nome, papel, gestao, equipe, unidades, atual }) {
  const dlg = useRef(null);
  const aqui = usePathname();
  const fecha = () => dlg.current.close();
  // UNI-05: as outras abas deste navegador vão junto, para ninguém editar uma unidade achando que é outra.
  const canal = useRef(null);
  const { pede, erro, indo } = usePedido();
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const c = canal.current = new BroadcastChannel("treino-unidade");
    c.onmessage = (ev) => { if (ev.data !== atual) location.replace("/sistema"); };
    return () => c.close();
  }, [atual]);
  const troca = (id) => pede(() => mudarUnidade(id), () => { canal.current?.postMessage(id); location.assign("/sistema"); });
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
        {unidades.length > 1 && (
          <section>
            <h3 id="menu-u">Unidade</h3>
            <div role="group" aria-labelledby="menu-u">{unidades.map((u) => <button key={u.id} type="button" className={`${e.nav} ${e.unidade}`} aria-current={u.id === atual ? "true" : undefined} disabled={indo || u.id === atual} onClick={() => troca(u.id)}><span>{u.nome}</span><small>{u.papel}</small></button>)}</div>
            <p className={e.erro} role="alert">{erro}</p>
          </section>
        )}
        <nav aria-label="Principal">
          <h3>Dia a dia</h3>
          {item("/sistema", "Início")}
          {item("/sistema/treinos", "Treinos")}
          {item("/sistema/calendario", "Calendário")}
          {item("/sistema/exercicios", "Exercícios")}
          {item("/sistema/tvs", "TVs")}
          {item("/sistema/alunos", "Alunos")}
          {gestao && <><h3>Gestão</h3>{item("/sistema/programacao", "Programação")}{item("/sistema/propaganda", "Propaganda")}{item("/sistema/aparencia", "Aparência")}{item("/sistema/equipamentos", "Equipamentos")}{item("/sistema/funcionamento", "Horário de funcionamento")}{item("/sistema/relatorio", "Relatório de uso")}{item("/sistema/contas", "Contas")}{item("/sistema/site", "Site da academia")}{item("/sistema/interessados", "Interessados")}{item("/sistema/mensalidades", "Mensalidades")}{item("/sistema/plano", "Plano e cobrança")}</>}
          {equipe && <><h3>Equipe</h3>{item("/sistema/equipe/painel", "Painel")}{item("/sistema/equipe/pronto", "Pronto para vender")}{item("/sistema/equipe/vendas", "Página de venda e pedidos")}{item("/sistema/equipe/academias", "Academias")}{item("/sistema/equipe/planos", "Planos e pagamentos")}{item("/sistema/equipe/nota", "Nota fiscal")}{item("/sistema/equipe", "Formatos novos")}{item("/sistema/equipe/saude", "Backup e erros")}{item("/sistema/equipe/legal", "Termos e privacidade")}</>}
          <h3>{nome}, {papel}</h3>
          {item("/sistema/conta", "Minha conta")}
        </nav>
      </dialog>
    </>
  );
}
