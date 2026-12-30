"use client";

import { useRef, useState, useTransition } from "react";
import { texto } from "../../../../lib/horario.js";
import { RODIZIO } from "../../../../lib/anuncio.js";
import { textoStatus, useAutoSalvar } from "../autosalvar";
import Escolha from "../escolha";
import { mudar } from "./acoes";
import e from "../../sistema.module.css";

function useMudar() {
  const [erro, setErro] = useState("");
  const [indo, comecar] = useTransition();
  const fazer = (acao, dados, depois) => comecar(async () => {
    setErro("");
    let r;
    try { r = await mudar(acao, dados); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    if (r.erro) setErro(r.erro);
    depois?.(r);
  });
  return { erro, setErro, indo, fazer };
}

export function Horario({ h, treinos, agora, semAds }) {
  const antes = { ini: texto(h.ini), fim: texto(h.fim), treino: h.conteudo };
  const [v, setV] = useState(antes);
  const { erro, setErro, indo, fazer } = useMudar();
  const campo = (nome) => ({ value: v[nome], disabled: indo, onChange: (ev) => { const x = ev.target.value; setErro(""); setV((a) => ({ ...a, [nome]: x })); } });
  const mudou = Object.keys(antes).some((k) => antes[k] !== v[k]);
  const salvar = (ev) => {
    ev.preventDefault();
    if (mudou) fazer("mudar", { id: h.id, ...v }, (r) => { if (r.erro) setV(antes); }); // PRO-06
  };
  return (
    <form className={e.horario} onSubmit={salvar}>
      <label className={e.campo}>Início<input type="time" className={e.fld} {...campo("ini")} /></label>
      <label className={e.campo}>Fim<input type="time" className={e.fld} {...campo("fim")} /></label>
      <Escolha rotulo={agora ? "Mostra agora" : "Mostra"} semAds={semAds} treinos={treinos} valor={v.treino} disabled={indo} mudar={(x) => { setErro(""); setV((a) => ({ ...a, treino: x })); }} />
      {mudou
        ? <div className={e.lin}><button className={e.pri} disabled={indo}>{indo ? "Salvando…" : "Salvar"}</button><button type="button" className={e.btn} disabled={indo} onClick={() => setV(antes)}>Cancelar</button></div>
        : <button type="button" className={e.perigo} disabled={indo} aria-label={`Remover das ${antes.ini} às ${antes.fim}`} onClick={() => fazer("remover", { id: h.id })}>Remover</button>}
      <p className={e.erro} role="alert">{erro}</p>
    </form>
  );
}

export function Remover({ id, rotulo }) {
  const { erro, indo, fazer } = useMudar();
  return <><button type="button" className={e.perigo} disabled={indo} aria-label={`Remover: ${rotulo}`} onClick={() => fazer("remover", { id })}>Remover</button><p className={e.erro} role="alert">{erro}</p></>;
}

export function Acoes({ tv, dia, nomeDia, copiavel }) {
  const { erro, indo, fazer } = useMudar();
  const dlg = useRef(null);
  return (
    <>
      <div className={e.lin}>
        <button type="button" className={e.pri} disabled={indo} onClick={() => fazer("adicionar", { tv, dia })}>Adicionar horário</button>
        {copiavel && <button type="button" className={e.btn} disabled={indo} onClick={() => dlg.current.showModal()}>Copiar para segunda a sexta</button>}
      </div>
      <p className={e.erro} role="alert">{erro}</p>
      <dialog ref={dlg} className={e.dlg} aria-labelledby="copiar-t">
        <div className={e.pilha}>
          <h2 id="copiar-t">Copiar {nomeDia.toLowerCase()} para segunda a sexta?</h2>
          <p className={e.mut}>Os horários que já existem nesses dias, nesta TV, são substituídos.</p>
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button>
            <button type="button" className={e.pri} disabled={indo} onClick={() => fazer("copiar", { tv, dia }, () => dlg.current?.close())}>{indo ? "Copiando…" : "Copiar"}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}

const salvarTempo = (v) => mudar("rodizio", v);
// PRO-21
export function Tempo({ inicial }) {
  const { valor, mudar: por, status } = useAutoSalvar({ segundos: String(inicial) }, salvarTempo);
  return (
    <>
      <label className={e.campo}>Segundos de cada treino, quando um de cada vez<input className={e.fld} type="number" inputMode="numeric" min={RODIZIO.min} max={RODIZIO.max} value={valor.segundos} onChange={(ev) => por({ segundos: ev.target.value }, 1000)} /></label>
      <p role="status" className={status.tipo === "erro" ? e.erro : `${e.mut} ${e.peq}`}>{textoStatus(status)}</p>
    </>
  );
}

// PRO-19
export function CopiarTV({ tv, nome, outras }) {
  const { erro, setErro, indo, fazer } = useMudar();
  const [para, setPara] = useState(null);
  const [feito, setFeito] = useState("");
  const dlg = useRef(null);
  const abrir = (o) => { setErro(""); setFeito(""); setPara(o); dlg.current.showModal(); };
  return (
    <>
      <div className={e.lin}>{outras.map((o) => <button key={o.id} type="button" className={e.btn} disabled={indo} onClick={() => abrir(o)}>Copiar para {o.nome}</button>)}</div>
      {feito && <p role="status" className={e.peq}>{feito}</p>}
      <dialog ref={dlg} className={e.dlg} aria-labelledby="copiar-tv-t">
        <div className={e.pilha}>
          <h2 id="copiar-tv-t">Copiar a semana de {nome} para {para?.nome}?</h2>
          <p className={e.mut}>Os horários da semana e o conteúdo padrão de {para?.nome} são substituídos, e não dá para desfazer. Os horários de uma data só continuam como estão.</p>
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button>
            <button type="button" className={e.pri} disabled={indo} onClick={() => fazer("copiarTV", { tv, para: para.id }, (r) => { if (r.ok) { setFeito(`Pronto: ${para.nome} tem a mesma semana.`); dlg.current?.close(); } })}>{indo ? "Copiando…" : "Copiar"}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}

export function Padrao({ tv, atual, treinos, semAds }) {
  const [v, setV] = useState(atual);
  const { erro, indo, fazer } = useMudar();
  return (
    <form className={e.pilha} style={{ gap: 12 }} onSubmit={(ev) => { ev.preventDefault(); fazer("padrao", { tv, treino: v }, (r) => { if (r.erro) setV(atual); }); }}>
      <Escolha rotulo="Fora dos horários, a TV mostra" semAds={semAds} treinos={treinos} valor={v} disabled={indo} mudar={setV} />
      {v !== atual && <div className={e.lin}><button className={e.pri} disabled={indo}>{indo ? "Salvando…" : "Salvar"}</button><button type="button" className={e.btn} disabled={indo} onClick={() => setV(atual)}>Cancelar</button></div>}
      <p className={e.erro} role="alert">{erro}</p>
    </form>
  );
}
