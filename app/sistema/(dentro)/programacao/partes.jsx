"use client";

import { useRef, useState, useTransition } from "react";
import { texto } from "../../../../lib/horario.js";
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

const Conteudo = ({ treinos, ...p }) => (
  <select className={e.fld} {...p}>
    <option value="">Tela da academia</option>
    <option value="propaganda">Propaganda</option>
    {treinos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
  </select>
);

export function Horario({ h, treinos, agora }) {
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
      <label className={e.campo}>{agora ? "Mostra agora" : "Mostra"}<Conteudo treinos={treinos} {...campo("treino")} /></label>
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

export function Padrao({ tv, atual, treinos }) {
  const [v, setV] = useState(atual);
  const { erro, indo, fazer } = useMudar();
  return (
    <form className={e.pilha} style={{ gap: 12 }} onSubmit={(ev) => { ev.preventDefault(); fazer("padrao", { tv, treino: v }, (r) => { if (r.erro) setV(atual); }); }}>
      <label className={e.campo}>Fora dos horários, a TV mostra<Conteudo treinos={treinos} value={v} disabled={indo} onChange={(ev) => setV(ev.target.value)} /></label>
      {v !== atual && <div className={e.lin}><button className={e.pri} disabled={indo}>{indo ? "Salvando…" : "Salvar"}</button><button type="button" className={e.btn} disabled={indo} onClick={() => setV(atual)}>Cancelar</button></div>}
      <p className={e.erro} role="alert">{erro}</p>
    </form>
  );
}
