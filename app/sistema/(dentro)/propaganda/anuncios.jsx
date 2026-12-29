"use client";

import { useRef, useState, useTransition } from "react";
import { LIMITE_ANUNCIO as L } from "../../../../lib/anuncio.js";
import Icone from "../treinos/icone";
import { mudar } from "./acoes";
import e from "../../sistema.module.css";

const NOVO = { titulo: "", texto: "", segundos: L.padrao, validade: "" };

// ADS-01 a 03, 05 e 09
export default function Anuncios({ lista, hoje }) {
  const [erro, setErro] = useState("");
  const [indo, comecar] = useTransition();
  const [form, setForm] = useState(NOVO);
  const [tirando, setTirando] = useState(null);
  const dlgForm = useRef(null);
  const dlgTirar = useRef(null);
  const fazer = (acao, dados, depois) => comecar(async () => {
    setErro("");
    let r;
    try { r = await mudar(acao, dados); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    if (r.erro) setErro(r.erro); else depois?.();
  });
  const abrir = (a) => { setErro(""); setForm(a); dlgForm.current.showModal(); };
  const campo = (nome) => ({ className: e.fld, autoComplete: "off", value: form[nome], onChange: (ev) => { const v = ev.target.value; setErro(""); setForm((f) => ({ ...f, [nome]: v })); } });
  return (
    <section className={e.cx}>
      <div className={e.entre} style={{ alignItems: "center", marginBottom: 8 }}>
        <h2>Anúncios</h2>
        <button type="button" className={e.pri} onClick={() => abrir(NOVO)}>Novo anúncio</button>
      </div>
      {!lista.length && <p className={e.mut}>Nenhum anúncio ainda.</p>}
      {lista.map((a, n) => (
        <div key={a.id} className={e.linha}>
          <div className={e.quem}>
            <b>{a.titulo}</b>
            <span className={`${e.mut} ${e.peq}`}>{a.texto && <>{a.texto}<br /></>}{a.segundos} segundos{a.prazo && <span className={a.vencido ? e.alerta : undefined}>. {a.prazo}</span>}</span>
          </div>
          <label className={e.marcar}><input type="checkbox" checked={a.ativo} disabled={indo} aria-label={`Ativo: ${a.titulo}`} onChange={(ev) => fazer("ativar", { id: a.id, ativo: ev.target.checked })} />Ativo</label>
          <div className={e.lin} style={{ gap: 2 }}>
            <button type="button" className={e.btn} aria-label={`Editar: ${a.titulo}`} onClick={() => abrir({ id: a.id, titulo: a.titulo, texto: a.texto, segundos: a.segundos, validade: a.validade })}>Editar</button>
            <button type="button" className={e.ico} aria-label={`Subir ${a.titulo}`} disabled={indo || n === 0} onClick={() => fazer("mover", { id: a.id, para: -1 })}><Icone nome="cima" /></button>
            <button type="button" className={e.ico} aria-label={`Descer ${a.titulo}`} disabled={indo || n === lista.length - 1} onClick={() => fazer("mover", { id: a.id, para: 1 })}><Icone nome="baixo" /></button>
            <button type="button" className={e.ico} aria-label={`Remover ${a.titulo}`} disabled={indo} onClick={() => { setErro(""); setTirando(a); dlgTirar.current.showModal(); }}><Icone nome="tirar" /></button>
          </div>
        </div>
      ))}
      <p className={e.erro} role="alert">{erro}</p>

      <dialog ref={dlgForm} className={e.dlg} aria-labelledby="ad-t">
        <form onSubmit={(ev) => { ev.preventDefault(); fazer("salvar", form, () => dlgForm.current.close()); }}>
          <h2 id="ad-t">{form.id ? "Editar anúncio" : "Novo anúncio"}</h2>
          <label className={e.campo}>Título<input {...campo("titulo")} maxLength={L.titulo} placeholder="Plano anual com 20% de desconto" /></label>
          <label className={e.campo}>Texto (opcional)<input {...campo("texto")} maxLength={L.texto} placeholder="Fale com a recepção" /></label>
          <div className={e.agendar}>
            <label className={e.campo}>Segundos na tela<input {...campo("segundos")} type="number" inputMode="numeric" min={L.min} max={L.max} /></label>
            <label className={e.campo}>Vale até (opcional)<input {...campo("validade")} type="date" min={form.id ? undefined : hoje} /></label>
          </div>
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlgForm.current.close()}>Cancelar</button><button className={e.pri} disabled={indo}>{indo ? "Salvando…" : "Salvar"}</button></div>
        </form>
      </dialog>
      <dialog ref={dlgTirar} className={e.dlg} aria-labelledby="tira-t">
        <form onSubmit={(ev) => { ev.preventDefault(); fazer("remover", { id: tirando.id }, () => dlgTirar.current.close()); }}>
          <h2 id="tira-t">Remover {tirando?.titulo}?</h2>
          <p className={e.mut}>Ele sai das TVs agora e não dá para desfazer. Para parar por um tempo, desmarque Ativo.</p>
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlgTirar.current.close()}>Cancelar</button><button className={e.perigo} disabled={indo}>Remover</button></div>
        </form>
      </dialog>
    </section>
  );
}
