"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FORMATOS, LIMITE, novoBloco, novoExercicio, problema, resumoBloco } from "../../../../../lib/treino.js";
import { arquivar } from "../acoes";
import { useSalvamento } from "./salvamento";
import e from "../../../sistema.module.css";

const trocar = (l, n, d) => { const c = [...l]; c.splice(n + d, 0, ...c.splice(n, 1)); return c; };
const mudarEm = (l, id, dados) => l.map((x) => (x.id === id ? { ...x, ...dados } : x));

const DESENHO = { cima: "M6 15l6-6 6 6", baixo: "M6 9l6 6 6-6", tirar: "M6 6l12 12M18 6L6 18" };
function Icone({ nome }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={DESENHO[nome]} />
    </svg>
  );
}

export default function Editor({ inicial, contaId, mudouInicial, modalidades }) {
  const { doc, mudar, status, mudou, escolher, tentarJa } = useSalvamento(inicial, contaId, mudouInicial);
  const [aberto, setAberto] = useState(inicial.blocos.length === 1 ? inicial.blocos[0].id : null); // TRE-08
  const [aviso, setAviso] = useState(null);
  const [tirando, setTirando] = useState(null);
  const [mod, setMod] = useState(null); // texto da modalidade enquanto a pessoa digita
  const focar = useRef(null);
  const dlgTirar = useRef(null);
  const dlgArquivar = useRef(null);
  const emConflito = status.tipo === "conflito";

  // Depois de mover, adicionar ou validar, o foco vai para o lugar certo.
  useEffect(() => {
    if (!focar.current) return;
    const alvos = focar.current.map((id) => document.getElementById(id));
    focar.current = null;
    alvos.find((x) => x && !x.disabled)?.focus();
  });

  const mudarBlocos = (fn) => { setAviso(null); mudar((d) => ({ ...d, blocos: fn(d.blocos) })); };
  const mudarBloco = (id, dados) => mudarBlocos((bs) => mudarEm(bs, id, dados));
  const mudarExs = (id, fn) => mudarBlocos((bs) => bs.map((b) => (b.id === id ? { ...b, exercicios: fn(b.exercicios) } : b)));
  const setas = (id, n, total, nome, mover) => [["cima", -1, "Subir"], ["baixo", 1, "Descer"]].map(([icone, d, verbo]) => (
    <button
      key={icone} type="button" id={`${icone}-${id}`} className={e.ico} aria-label={`${verbo} ${nome}`} disabled={d < 0 ? n === 0 : n === total - 1}
      onClick={() => { focar.current = [`${icone}-${id}`, `${d < 0 ? "baixo" : "cima"}-${id}`]; mover((l) => trocar(l, n, d)); }}
    ><Icone nome={icone} /></button>
  ));

  function novoBlocoNoFim() {
    const b = novoBloco();
    mudarBlocos((bs) => [...bs, b]);
    setAberto(b.id);
    focar.current = [`nome-${b.id}`];
  }
  function confirmarTirar() {
    const n = doc.blocos.findIndex((b) => b.id === tirando.id);
    focar.current = [`abre-${doc.blocos[n + 1]?.id}`, `abre-${doc.blocos[n - 1]?.id}`, "novo-bloco"];
    mudarBlocos((bs) => bs.filter((b) => b.id !== tirando.id));
    dlgTirar.current.close();
  }
  // TRE-14 e TRE-15
  function revisar() {
    const p = problema(doc);
    if (!p) return setAviso({ ok: true, texto: "Tudo certo com este treino. O envio para a TV ainda está em construção." });
    const b = doc.blocos[p.bloco];
    if (b) setAberto(b.id);
    focar.current = [p.exercicio !== undefined ? `nome-${b.exercicios[p.exercicio].id}` : b ? (b.nome.trim() ? `novo-ex-${b.id}` : `nome-${b.id}`) : p.erro.includes("bloco") ? "novo-bloco" : "nome-treino"];
    setAviso({ texto: p.erro });
  }

  const quem = emConflito && status.por.split(" ")[0];
  const SITUACAO = { salvo: "Salvo automaticamente", salvando: "Salvando…", falha: "Não salvou. Vamos tentar de novo, e o texto está guardado neste aparelho.", erro: status.texto, conflito: "Outra versão deste treino foi salva. Escolha no alto da tela qual fica." };

  return (
    <div className={e.editor}>
      <p><Link className={e.lk} href="/sistema/treinos">Voltar para Treinos</Link></p>
      <h1 className={e.sr}>Editar treino</h1>
      {emConflito && (
        <section className={e.conflito} role="alert">
          <h2>{status.eu ? "Você mudou este treino em outro lugar" : `${quem} mudou este treino`}</h2>
          <p>O que você digitou continua aqui, mas ainda não foi salvo. Escolha qual versão fica. A outra se perde.</p>
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => { setMod(null); escolher(false); }}>{status.eu ? "Usar a outra versão" : `Usar a versão de ${quem}`}</button>
            <button type="button" className={e.btn} onClick={() => escolher(true)}>Ficar com a minha</button>
          </div>
        </section>
      )}
      <section className={`${e.cx} ${e.duplo}`}>
        <label className={e.campo}>Nome<input id="nome-treino" className={e.fld} maxLength={LIMITE.nome} autoComplete="off" value={doc.nome} onChange={(ev) => { const nome = ev.target.value; setAviso(null); mudar((d) => ({ ...d, nome })); }} /></label>
        <label className={e.campo}>Modalidade
          <input
            className={e.fld} list="mods" maxLength={LIMITE.modalidade} autoComplete="off" value={mod ?? doc.modalidade}
            onChange={(ev) => setMod(ev.target.value)}
            onBlur={() => { if (mod !== null && mod !== doc.modalidade) { const modalidade = mod.trim() || "Geral"; mudar((d) => ({ ...d, modalidade })); } setMod(null); }}
          />
        </label>
        <datalist id="mods">{modalidades.map((m) => <option key={m} value={m} />)}</datalist>
      </section>

      {doc.blocos.map((b, n) => {
        const nome = b.nome.trim() || `bloco ${n + 1}`;
        const ab = aberto === b.id;
        return (
          <section key={b.id} className={e.bloco}>
            <div className={e.blocoTopo}>
              <button type="button" id={`abre-${b.id}`} className={e.abre} aria-expanded={ab} aria-controls={`corpo-${b.id}`} onClick={() => setAberto(ab ? null : b.id)}>
                <b>{b.nome.trim() || "Bloco sem nome"}</b><span className={`${e.mut} ${e.peq}`}>{resumoBloco(b)}</span>
              </button>
              {setas(b.id, n, doc.blocos.length, nome, mudarBlocos)}
              <button type="button" className={e.ico} aria-label={`Remover ${nome}`} onClick={() => { setTirando({ id: b.id, nome }); dlgTirar.current.showModal(); }}><Icone nome="tirar" /></button>
            </div>
            {ab && (
              <div id={`corpo-${b.id}`} className={e.corpo}>
                <div className={e.trio}>
                  <label className={e.campo}>Nome do bloco<input id={`nome-${b.id}`} className={e.fld} maxLength={LIMITE.bloco} autoComplete="off" value={b.nome} onChange={(ev) => mudarBloco(b.id, { nome: ev.target.value })} /></label>
                  <label className={e.campo}>Formato<select className={e.fld} value={b.formato} onChange={(ev) => mudarBloco(b.id, { formato: ev.target.value })}>{FORMATOS.map((f) => <option key={f}>{f}</option>)}</select></label>
                  <label className={e.campo}>Minutos
                    <input className={e.fld} inputMode="numeric" autoComplete="off" placeholder="Livre" value={b.minutos ?? ""} onChange={(ev) => mudarBloco(b.id, { minutos: Math.min(Number(ev.target.value.replace(/\D/g, "").slice(0, 3)), LIMITE.minutos) || null })} />
                  </label>
                </div>
                {b.exercicios.map((x, k) => (
                  <div key={x.id} className={e.ex} role="group" aria-label={`Exercício ${k + 1}`}>
                    <input id={`nome-${x.id}`} className={e.fld} aria-label="Exercício" placeholder="Exercício" maxLength={LIMITE.exercicio} autoComplete="off" value={x.nome} onChange={(ev) => mudarExs(b.id, (l) => mudarEm(l, x.id, { nome: ev.target.value }))} />
                    <input className={e.fld} aria-label="Séries, repetições e carga" placeholder="4 × 10 · 90s" maxLength={LIMITE.prescricao} autoComplete="off" value={x.prescricao} onChange={(ev) => mudarExs(b.id, (l) => mudarEm(l, x.id, { prescricao: ev.target.value }))} />
                    <div className={e.setas}>
                      {setas(x.id, k, b.exercicios.length, x.nome || `exercício ${k + 1}`, (fn) => mudarExs(b.id, fn))}
                      <button type="button" className={e.ico} aria-label={`Remover ${x.nome || `exercício ${k + 1}`}`} onClick={() => { focar.current = [`novo-ex-${b.id}`]; mudarExs(b.id, (l) => l.filter((y) => y.id !== x.id)); }}><Icone nome="tirar" /></button>
                    </div>
                  </div>
                ))}
                <button
                  type="button" id={`novo-ex-${b.id}`} className={e.btn} disabled={b.exercicios.length >= LIMITE.exercicios}
                  onClick={() => { const x = novoExercicio(); focar.current = [`nome-${x.id}`]; mudarExs(b.id, (l) => [...l, x]); }}
                >Adicionar exercício</button>
              </div>
            )}
          </section>
        );
      })}
      <div className={e.lin}>
        <button type="button" id="novo-bloco" className={e.btn} disabled={doc.blocos.length >= LIMITE.blocos} onClick={novoBlocoNoFim}>Adicionar bloco</button>
        <button type="button" className={e.btn} onClick={() => dlgArquivar.current.showModal()}>Arquivar treino</button>
      </div>

      <div className={e.barra}>
        <div className={e.quem}>
          {aviso && <p role="alert" className={aviso.ok ? undefined : e.erro}>{aviso.texto}</p>}
          <p role="status" className={`${e.peq} ${["falha", "erro"].includes(status.tipo) ? e.erro : e.mut}`}>{SITUACAO[status.tipo]}{status.tipo === "salvo" && mudou ? `. ${mudou}` : ""}</p>
        </div>
        {status.tipo === "falha" && <button type="button" className={e.btn} onClick={tentarJa}>Tentar agora</button>}
        <button type="button" className={e.pri} disabled={emConflito} onClick={revisar}>Revisar</button>
      </div>

      <dialog ref={dlgTirar} className={e.dlg} aria-labelledby="tirar-t">
        <form method="dialog">
          <h2 id="tirar-t">Remover {tirando?.nome}?</h2>
          <p className={e.mut}>Os exercícios dele saem junto deste treino.</p>
          <div className={e.lin}><button className={e.btn}>Cancelar</button><button type="button" className={e.perigo} onClick={confirmarTirar}>Remover</button></div>
        </form>
      </dialog>
      <dialog ref={dlgArquivar} className={e.dlg} aria-labelledby="arq-t">
        <form action={arquivar}>
          <h2 id="arq-t">Arquivar este treino?</h2>
          <p className={e.mut}>Ele sai da lista e fica em Arquivados. Dá para recuperar quando quiser.</p>
          <input type="hidden" name="id" value={inicial.id} />
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => dlgArquivar.current.close()}>Cancelar</button>
            <button className={e.pri} disabled={status.tipo !== "salvo"}>Arquivar</button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
