"use client";

import { useRef, useState, useTransition } from "react";
import { LIMITE_ANUNCIO as L } from "../../../../lib/anuncio.js";
import { juntar } from "../../../../lib/treino.js";
import Icone from "../treinos/icone";
import { mudar } from "./acoes";
import { reduzir } from "../reduzir";
import e from "../../sistema.module.css";

const NOVO = { titulo: "", texto: "", link: "", segundos: L.padrao, validade: "", foto: null, menosTvs: [] };
const daImagem = (id) => (id ? `/sistema/tv/imagem/${id}` : null);

// ADS-01 a 03, 05 e 09 a 11. No formulário, `foto` é o que aparece e `imagem` é o que muda.
export default function Anuncios({ lista, hoje, tvs }) {
  // ADS-19
  const onde = (a) => {
    const l = tvs.filter((t) => !a.menosTvs.includes(t.id));
    return l.length === tvs.length ? null : l.length ? `Só em ${juntar(l.map((t) => t.nome))}` : "Em nenhuma TV";
  };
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
  const [lendo, setLendo] = useState(false);
  const escolher = async (ev) => {
    const arquivo = ev.target.files[0];
    ev.target.value = "";
    if (!arquivo) return;
    setErro("");
    setLendo(true);
    const r = await reduzir(arquivo, { largura: 1920, altura: 1080, bytes: L.imagem });
    setLendo(false);
    if (r.erro) setErro(r.erro); else setForm((f) => ({ ...f, foto: r.url, imagem: r.dados }));
  };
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
          {a.imagem && <img className={e.mini} src={daImagem(a.imagem)} alt="" loading="lazy" />}
          <div className={e.quem}>
            <b>{a.titulo}</b>
            <span className={`${e.mut} ${e.peq}`}>{a.texto && <>{a.texto}<br /></>}{a.segundos} segundos{a.link && ", com QR code"}{onde(a) && <>. {onde(a)}</>}{a.prazo && <span className={a.vencido ? e.alerta : undefined}>. {a.prazo}</span>}</span>
          </div>
          <label className={e.marcar}><input type="checkbox" checked={a.ativo} disabled={indo} aria-label={`Ativo: ${a.titulo}`} onChange={(ev) => fazer("ativar", { id: a.id, ativo: ev.target.checked })} />Ativo</label>
          <div className={e.lin} style={{ gap: 2 }}>
            <button type="button" className={e.btn} aria-label={`Editar: ${a.titulo}`} onClick={() => abrir({ id: a.id, titulo: a.titulo, texto: a.texto, link: a.link, segundos: a.segundos, validade: a.validade, menosTvs: a.menosTvs, foto: daImagem(a.imagem) })}>Editar</button>
            <button type="button" className={e.ico} aria-label={`Subir ${a.titulo}`} disabled={indo || n === 0} onClick={() => fazer("mover", { id: a.id, para: -1 })}><Icone nome="cima" /></button>
            <button type="button" className={e.ico} aria-label={`Descer ${a.titulo}`} disabled={indo || n === lista.length - 1} onClick={() => fazer("mover", { id: a.id, para: 1 })}><Icone nome="baixo" /></button>
            <button type="button" className={e.ico} aria-label={`Remover ${a.titulo}`} disabled={indo} onClick={() => { setErro(""); setTirando(a); dlgTirar.current.showModal(); }}><Icone nome="tirar" /></button>
          </div>
        </div>
      ))}
      <p className={e.erro} role="alert">{erro}</p>

      <dialog ref={dlgForm} className={e.dlg} aria-labelledby="ad-t">
        <form onSubmit={(ev) => { ev.preventDefault(); fazer("salvar", { ...form, foto: undefined }, () => dlgForm.current.close()); }}>
          <h2 id="ad-t">{form.id ? "Editar anúncio" : "Novo anúncio"}</h2>
          <label className={e.campo}>Título<input {...campo("titulo")} maxLength={L.titulo} placeholder="Plano anual com 20% de desconto" /></label>
          <label className={e.campo}>Texto (opcional)<input {...campo("texto")} maxLength={L.texto} placeholder="Fale com a recepção" /></label>
          <div className={e.campo}>
            <span>Imagem (opcional)</span>
            {form.foto && <div className={e.foto}><img src={form.foto} alt="Imagem do anúncio" /></div>}
            <div className={e.arquivo}>
              <label className={e.btn}><input type="file" accept="image/*" disabled={lendo} onChange={escolher} />{lendo ? "Preparando…" : form.foto ? "Trocar imagem" : "Escolher imagem"}</label>
              {form.foto && <button type="button" className={e.btn} onClick={() => setForm((f) => ({ ...f, foto: null, imagem: null }))}>Tirar imagem</button>}
            </div>
            <span className={e.peq}>{form.foto ? "Na TV aparece a imagem inteira, sem o título e o texto." : "Deitada, em 1920 × 1080, ocupa a TV toda."}</span>
          </div>
          <label className={e.campo}>QR code (opcional)<input {...campo("link")} maxLength={L.link} inputMode="url" autoCapitalize="none" placeholder="Link ou WhatsApp com DDD" /></label>
          <div className={e.agendar}>
            <label className={e.campo}>Segundos na tela<input {...campo("segundos")} type="number" inputMode="numeric" min={L.min} max={L.max} /></label>
            <label className={e.campo}>Vale até (opcional)<input {...campo("validade")} type="date" min={form.id ? undefined : hoje} /></label>
          </div>
          {(tvs.length > 1 || (tvs.length > 0 && onde(form))) && (
            <fieldset className={e.quando}>
              <legend>Em quais TVs?</legend>
              {tvs.map((t) => <label key={t.id} className={e.op}><input type="checkbox" checked={!form.menosTvs.includes(t.id)} onChange={(ev) => { const sim = ev.target.checked; setErro(""); setForm((f) => ({ ...f, menosTvs: sim ? f.menosTvs.filter((x) => x !== t.id) : [...f.menosTvs, t.id] })); }} />{t.nome}</label>)}
            </fieldset>
          )}
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlgForm.current.close()}>Cancelar</button><button className={e.pri} disabled={indo || lendo}>{indo ? "Salvando…" : "Salvar"}</button></div>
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
