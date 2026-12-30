"use client";

import { useEffect, useRef, useState } from "react";
import { contarBlocos, resumoBloco } from "../../../../../lib/treino.js";
import { blocosSalvos, removerSalvo, restaurarSalvo, travarSalvo } from "../acoes";
import Icone from "../icone";
import { Cadeado, EscolherTrava } from "./travas";
import e from "../../../sistema.module.css";

const SEM_RESPOSTA = "Sem resposta do servidor. Confira a internet e tente de novo.";

// BLO-01, 03, 06 a 08 e 17
export default function Salvos({ gestao, cabem, usar, atualizar, fechar }) {
  const [lista, setLista] = useState(null);
  const [fora, setFora] = useState([]); // removidos com a lista aberta, para desfazer
  const [marcados, setMarcados] = useState([]);
  const [travando, setTravando] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const dlg = useRef(null);
  const focar = useRef(null);

  async function carregar() {
    setErro("");
    try { setLista(await blocosSalvos()); } catch { setErro(SEM_RESPOSTA); }
  }
  useEffect(() => { dlg.current.showModal(); carregar(); }, []);
  useEffect(() => {
    if (!focar.current || ocupado) return;
    document.getElementById(focar.current)?.focus();
    focar.current = null;
  });

  async function pedir(acao, dados, foco, feito) {
    setErro("");
    setOcupado(true);
    let r;
    try { r = await acao(dados); } catch { r = { erro: SEM_RESPOSTA }; }
    focar.current = foco;
    setOcupado(false);
    if (r.erro) setErro(r.erro); else feito(r);
  }
  function adicionar() {
    const escolhidos = lista.filter((b) => marcados.includes(b.id) && !fora.includes(b.id));
    if (!escolhidos.length) return setErro("Escolha pelo menos um bloco.");
    if (escolhidos.length > cabem) return setErro(cabem ? `Neste treino só ${cabem === 1 ? "cabe" : "cabem"} mais ${contarBlocos(cabem)}.` : "Este treino já está no limite de blocos.");
    usar(escolhidos);
    dlg.current.close();
  }

  return (
    <dialog ref={dlg} className={e.dlg} aria-labelledby="salvos-t" onClose={fechar}>
      <form method="dialog">
        <h2 id="salvos-t">Usar bloco salvo</h2>
        <p className={e.mut}>Entra uma cópia no fim do treino.{gestao ? " No cadeado, escolha o que o professor pode mudar." : ""}</p>
        {lista?.length === 0 && <p>Nenhum bloco salvo ainda. Abra um bloco do treino e toque em Salvar bloco.</p>}
        {!lista && !erro && <p role="status" className={e.mut}>Carregando…</p>}
        {lista?.length > 0 && <div className={e.salvos}>
          {lista.map((b) => (fora.includes(b.id) ? (
            <div key={b.id} className={e.salvo}>
              <span className={`${e.quem} ${e.mut}`}>{b.nome} foi removido</span>
              <button type="button" id={`s-volta-${b.id}`} className={e.btn} disabled={ocupado} aria-label={`Desfazer: ${b.nome}`} onClick={() => pedir(restaurarSalvo, { id: b.id }, `s-tira-${b.id}`, () => setFora((l) => l.filter((x) => x !== b.id)))}>Desfazer</button>
            </div>
          ) : (
            <div key={b.id} className={e.salvo}>
              <label className={e.op}>
                <input type="checkbox" checked={marcados.includes(b.id)} onChange={(ev) => { const sim = ev.target.checked; setErro(""); setMarcados((l) => (sim ? [...l, b.id] : l.filter((x) => x !== b.id))); }} />
                <span className={e.quem} style={{ flexBasis: 0 }}>
                  <b>{b.nome}{!gestao && <Cadeado nivel={b.trava} />}</b>
                  <span className={`${e.mut} ${e.peq}`}>{resumoBloco(b)}<br />{b.quem}</span>
                </span>
              </label>
              {gestao && <button type="button" className={`${e.ico} ${b.trava ? e.travou : ""}`} aria-expanded={travando === b.id} aria-label={`O que o professor pode fazer com ${b.nome}`} onClick={() => setTravando(travando === b.id ? null : b.id)}><Icone nome={b.trava ? "cadeado" : "aberto"} /></button>}
              {b.pode && <button type="button" id={`s-tira-${b.id}`} className={e.ico} disabled={ocupado} aria-label={`Remover ${b.nome} dos blocos salvos`} onClick={() => pedir(removerSalvo, { id: b.id }, `s-volta-${b.id}`, () => setFora((l) => [...l, b.id]))}><Icone nome="tirar" /></button>}
              {b.pode && b.mudou && <button type="button" className={e.btn} style={{ flexBasis: "100%" }} disabled={ocupado} onClick={() => { dlg.current.close(); atualizar(b); }} aria-label={`Atualizar ${b.nome} nos treinos que usam`}>Atualizar nos treinos que usam</button>}
              {travando === b.id && <EscolherTrava id={`s-trava-${b.id}`} nivel={b.trava} disabled={ocupado} mudar={(trava) => pedir(travarSalvo, { id: b.id, trava }, `s-trava-${b.id}`, (r) => setLista((l) => l.map((x) => (x.id === b.id ? { ...x, trava, quem: r.quem ?? x.quem } : x))))} />}
            </div>
          )))}
        </div>}
        <p className={e.erro} role="alert">{erro}</p>
        <div className={e.lin}>
          <button className={e.btn}>Cancelar</button>
          {!lista && erro ? <button type="button" className={e.pri} onClick={carregar}>Tentar de novo</button>
            : <button type="button" className={e.pri} disabled={!lista?.length || ocupado} onClick={adicionar}>Adicionar</button>}
        </div>
      </form>
    </dialog>
  );
}
