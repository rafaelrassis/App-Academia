"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { apagarPlano, emitir, guardarPlano, verNota, guardarRecebedor, guardarRegra, marcar } from "../acoes";
import { usePedido } from "../../pedido";
import e from "../../../sistema.module.css";

const dadosDe = (form) => Object.fromEntries(new FormData(form));

export function EditarPlano({ plano, academias }) {
  const dlg = useRef(null), router = useRouter();
  const { pede, erro, indo } = usePedido();
  const mandar = (ev) => { ev.preventDefault(); const form = ev.currentTarget; pede(() => guardarPlano({ ...dadosDe(form), id: plano?.id }), () => { dlg.current.close(); if (!plano) form.reset(); router.refresh(); }); };
  const t = `plano-${plano?.id ?? "novo"}`;
  return (
    <>
      <button type="button" className={plano ? e.btn : e.pri} aria-label={plano ? `Mudar: ${plano.nome}` : undefined} onClick={() => dlg.current.showModal()}>{plano ? "Mudar" : "Novo plano"}</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby={t}>
        <form onSubmit={mandar}>
          <h2 id={t}>{plano ? "Mudar plano" : "Novo plano"}</h2>
          {plano && <p className={e.mut}>O valor novo vale para as próximas mensalidades.</p>}
          <label className={e.campo}>Nome<input className={e.fld} name="nome" required maxLength={40} autoComplete="off" defaultValue={plano?.nome} /></label>
          <label className={e.campo}>Valor por mês, em reais<input className={e.fld} name="valor" required inputMode="decimal" autoComplete="off" placeholder="149,90" defaultValue={plano?.valor} /></label>
          <div className={e.agendar}>
            <label className={e.campo}>TVs<input className={e.fld} name="tvs" type="number" min="1" max="20" required defaultValue={plano?.tvs ?? 2} /></label>
            <label className={e.campo}>Professores<input className={e.fld} name="professores" type="number" min="1" max="999" placeholder="Sem limite" defaultValue={plano?.professores} /></label>
          </div>
          <label className={e.campo}>Quem pode contratar<select className={e.fld} name="reservado" defaultValue={plano?.reservado ?? ""}><option value="">Todas as academias</option>{academias.map((a) => <option key={a.id} value={a.id}>Só {a.nome}</option>)}</select></label>
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button><button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : "Salvar"}</button></div>
        </form>
      </dialog>
    </>
  );
}

function Botao({ texto, rotulo, classe, fazer }) {
  const router = useRouter();
  const { pede, erro, indo } = usePedido();
  return <><button type="button" className={classe} disabled={indo} aria-label={rotulo} onClick={() => pede(fazer, () => router.refresh())}>{texto}</button>{erro && <p className={e.erro} role="alert">{erro}</p>}</>;
}
export const Apagar = ({ id, nome }) => <Botao texto="Tirar" rotulo={`Tirar: ${nome}`} classe={e.perigo} fazer={() => apagarPlano({ id })} />;
// NOT-02 e 04
export function Nota({ m, nome }) {
  const n = m.nota;
  if (!n || n.situacao === "erro_autorizacao" || n.teste) return <>{n && <span className={e.quem}><span className={`${e.mut} ${e.peq}`}>{n.situacao === "erro_autorizacao" ? `Nota recusada: ${n.erro}` : "Nota de teste, sem valor fiscal"}</span></span>}{n?.url && <a className={e.btn} href={n.url} target="_blank" rel="noreferrer">Ver teste</a>}{n?.situacao === "processando_autorizacao" && <Botao texto="Conferir nota" rotulo={`Conferir nota: ${nome}`} classe={e.btn} fazer={() => verNota({ id: m.id })} />}{m.semDocumento ? <span className={`${e.mut} ${e.peq}`}>Falta o CNPJ para a nota</span> : <Botao texto="Emitir nota" rotulo={`Emitir nota: ${nome}`} classe={e.btn} fazer={() => emitir({ id: m.id })} />}</>;
  if (n.situacao === "processando_autorizacao") return <Botao texto="Conferir nota" rotulo={`Conferir nota: ${nome}`} classe={e.btn} fazer={() => verNota({ id: m.id })} />;
  if (n.situacao === "cancelado") return <span className={e.selo}>Nota cancelada</span>;
  return n.url ? <a className={e.btn} href={n.url} target="_blank" rel="noreferrer" aria-label={`Nota ${n.numero}: ${nome}`}>Nota {n.numero}</a> : <span className={e.selo}>Nota {n.numero}</span>;
}
export const Marcar = ({ id, paga, nome }) => <Botao texto={paga ? "Desfazer" : "Marcar como paga"} rotulo={`${paga ? "Desfazer" : "Marcar como paga"}: ${nome}`} classe={e.btn} fazer={() => marcar({ id, paga: !paga })} />;

// COB-11
export function Teste({ regra }) {
  const router = useRouter();
  const { pede, erro, indo } = usePedido();
  const mandar = (ev) => { ev.preventDefault(); const form = ev.currentTarget; pede(() => guardarRegra(dadosDe(form)), () => router.refresh()); };
  return (
    <form key={`${regra.dias}-${regra.tolerancia}-${regra.diasIndicada}`} className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }} onSubmit={mandar}>
      <div><h2>Teste grátis</h2><p className={`${e.mut} ${e.peq}`}>Os dias de teste valem para as próximas academias. O prazo da pausa vale para todas, também as que já estão em teste.</p></div>
      <div className={e.agendar}>
        <label className={e.campo}>Dias de teste<input className={e.fld} name="dias" type="number" min="1" max="365" required defaultValue={regra.dias} /></label>
        <label className={e.campo}>Dias se for indicada<input className={e.fld} name="diasIndicada" type="number" min="1" max="365" required defaultValue={regra.diasIndicada} /></label>
        <label className={e.campo}>Dias até pausar<input className={e.fld} name="tolerancia" type="number" min="0" max="365" placeholder="Nunca pausa" defaultValue={regra.tolerancia ?? ""} /></label>
      </div>
      <p className={e.erro} role="alert">{erro}</p>
      <div><button className={e.btn} disabled={indo}>{indo ? "Aguarde…" : "Salvar"}</button></div>
    </form>
  );
}

export function Recebedor({ atual }) {
  const router = useRouter();
  const { pede, erro, indo } = usePedido();
  const mandar = (ev) => { ev.preventDefault(); const form = ev.currentTarget; pede(() => guardarRecebedor(dadosDe(form)), () => router.refresh()); };
  return (
    <form key={atual?.chave ?? ""} className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }} onSubmit={mandar}>
      <div><h2>Quem recebe o Pix</h2><p className={`${e.mut} ${e.peq}`}>{atual ? "Antes de cobrar, pague um valor pequeno pelo código para conferir que cai na sua conta." : "Sem isto, a academia vê a mensalidade, mas não o código para pagar."}</p></div>
      <label className={e.campo}>Chave Pix<input className={e.fld} name="chave" required maxLength={80} autoComplete="off" placeholder="E-mail, celular com DDD, CPF, CNPJ ou aleatória" defaultValue={atual?.chave} />{atual && <span className={e.peq}>Em uso: {atual.chave}. Celular aparece com +55 na frente; CPF, só com números.</span>}</label>
      <div className={e.agendar}>
        <label className={e.campo}>Nome de quem recebe<input className={e.fld} name="nome" required maxLength={25} autoComplete="off" defaultValue={atual?.nome} /></label>
        <label className={e.campo}>Cidade<input className={e.fld} name="cidade" required maxLength={15} autoComplete="off" defaultValue={atual?.cidade} /></label>
      </div>
      <p className={e.erro} role="alert">{erro}</p>
      <div><button className={e.btn} disabled={indo}>{indo ? "Aguarde…" : "Salvar"}</button></div>
    </form>
  );
}
