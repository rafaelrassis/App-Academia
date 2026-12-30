"use client";

import { useRef, useState, useTransition } from "react";
import { LIMITE_ANUNCIO as L, LIMITE_VIDEO } from "../../../../lib/anuncio.js";
import { juntar } from "../../../../lib/treino.js";
import Icone from "../treinos/icone";
import { mudar } from "./acoes";
import Comprovante from "../relatorio/comprovante";
import { reduzir } from "../reduzir";
import { mandarVideo, prepararVideo } from "./video";
import e from "../../sistema.module.css";

const NOVO = { titulo: "", texto: "", anunciante: "", link: "", segundos: L.padrao, validade: "", foto: null, temVideo: false, menosTvs: [], unidades: [] };
const daImagem = (id) => (id ? `/sistema/tv/imagem/${id}` : null);

// ADS-01 a 03, 05 e 09 a 11. No formulário, `foto` é o que aparece e `imagem` é o que muda; com vídeo (ADS-20), a imagem é a capa dele e `blob` é o que vai ser enviado.
export default function Anuncios({ lista, hoje, tvs, unidades, aqui, cor }) {
  // ADS-19
  const onde = (a) => {
    const l = tvs.filter((t) => !a.menosTvs.includes(t.id));
    return l.length === tvs.length ? null : l.length ? `Só em ${juntar(l.map((t) => t.nome))}` : "Em nenhuma TV";
  };
  const [erro, setErro] = useState("");
  const [indo, comecar] = useTransition();
  const [form, setForm] = useState(NOVO);
  const nomesDe = (ids) => juntar(unidades.filter((u) => ids.includes(u.id)).map((u) => u.nome));
  const [todas, setTodas] = useState(false); // ADS-26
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
  const [passo, setPasso] = useState(""); // preparando ou enviando o vídeo
  const vez = useRef(0); // fechar o formulário abandona o vídeo que estava sendo preparado
  const porcento = (o) => (x) => setPasso(`${o} ${Math.round(x * 100)}%`);
  const largar = (f) => { if (f.filme) URL.revokeObjectURL(f.filme); };
  const escolherVideo = async (ev) => {
    const arquivo = ev.target.files[0], minha = ++vez.current;
    ev.target.value = "";
    if (!arquivo) return;
    setErro(""); setLendo(true); setPasso("Abrindo o vídeo…");
    const r = await prepararVideo(arquivo, (x) => minha === vez.current && porcento("Preparando o vídeo,")(x));
    if (minha !== vez.current) return largar({ filme: r.url });
    setLendo(false); setPasso(r.cortou ? `Ficaram os primeiros ${LIMITE_VIDEO.segundos} segundos.` : "");
    if (r.erro) return setErro(r.erro);
    setForm((f) => { largar(f); return { ...f, foto: r.capa.url, imagem: r.capa.dados, temVideo: true, blob: r.blob, filme: r.url, segundos: r.segundos }; });
  };
  const tirarMidia = () => { setPasso(""); setForm((f) => { largar(f); return { ...f, foto: null, imagem: null, temVideo: false, video: null, blob: null, filme: null }; }); };
  const salvar = () => comecar(async () => {
    setErro("");
    const { foto, temVideo, blob, filme, ...dados } = form;
    if (!unidades.length) delete dados.unidades;
    try {
      if (blob) {
        const v = await mandarVideo(blob, porcento("Enviando o vídeo,"));
        if (v.erro) { setPasso(""); return setErro(v.erro); }
        dados.video = v.id;
      }
      const r = await mudar("salvar", dados);
      setPasso("");
      if (r.erro) setErro(r.erro); else dlgForm.current.close();
    } catch { setPasso(""); setErro("Sem resposta do servidor. Confira a internet e tente de novo."); }
  });
  const escolher = async (ev) => {
    const arquivo = ev.target.files[0];
    ev.target.value = "";
    if (!arquivo) return;
    setErro("");
    setLendo(true);
    const r = await reduzir(arquivo, { largura: 1920, altura: 1080, bytes: L.imagem });
    setLendo(false);
    if (r.erro) setErro(r.erro); else { setPasso(""); setForm((f) => { largar(f); return { ...f, foto: r.url, imagem: r.dados, temVideo: false, video: null, blob: null, filme: null }; }); }
  };
  const abrir = (a) => { setErro(""); setPasso(""); setForm(a); dlgForm.current.showModal(); };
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
            <span className={`${e.mut} ${e.peq}`}>{a.anunciante && <>{a.anunciante}<br /></>}{a.texto && <>{a.texto}<br /></>}{a.video && "Vídeo, "}{a.segundos} segundos{a.link && ", com QR code"}{onde(a) && <>. {onde(a)}</>}{a.unidades.length > 0 && <>. Também em {nomesDe(a.unidades)}</>}{a.prazo && <span className={a.vencido ? e.alerta : undefined}>. {a.prazo}</span>}</span>
          </div>
          {(a.vencido || a.fim !== null) && <Comprovante nome={a.anunciante || a.titulo} dias={30} cor={cor} />}
          <label className={e.marcar}><input type="checkbox" checked={a.ativo} disabled={indo} aria-label={`Ativo: ${a.titulo}`} onChange={(ev) => fazer("ativar", { id: a.id, ativo: ev.target.checked })} />Ativo</label>
          <div className={e.lin} style={{ gap: 2 }}>
            <button type="button" className={e.btn} aria-label={`Editar: ${a.titulo}`} onClick={() => abrir({ id: a.id, titulo: a.titulo, texto: a.texto, link: a.link, anunciante: a.anunciante, temVideo: a.video, segundos: a.segundos, validade: a.validade, menosTvs: a.menosTvs, unidades: a.unidades, foto: daImagem(a.imagem) })}>Editar</button>
            <button type="button" className={e.ico} aria-label={`Subir ${a.titulo}`} disabled={indo || n === 0} onClick={() => fazer("mover", { id: a.id, para: -1 })}><Icone nome="cima" /></button>
            <button type="button" className={e.ico} aria-label={`Descer ${a.titulo}`} disabled={indo || n === lista.length - 1} onClick={() => fazer("mover", { id: a.id, para: 1 })}><Icone nome="baixo" /></button>
            <button type="button" className={e.ico} aria-label={`Remover ${a.titulo}`} disabled={indo} onClick={() => { setErro(""); setTodas(false); setTirando(a); dlgTirar.current.showModal(); }}><Icone nome="tirar" /></button>
          </div>
        </div>
      ))}
      <p className={e.erro} role="alert">{erro}</p>

      <dialog ref={dlgForm} className={e.dlg} aria-labelledby="ad-t" onClose={() => { vez.current++; setLendo(false); setPasso(""); largar(form); setForm(NOVO); }}>
        <form onSubmit={(ev) => { ev.preventDefault(); salvar(); }}>
          <h2 id="ad-t">{form.id ? "Editar anúncio" : "Novo anúncio"}</h2>
          <label className={e.campo}>Título<input {...campo("titulo")} maxLength={L.titulo} placeholder="Plano anual com 20% de desconto" /></label>
          <label className={e.campo}>Texto (opcional)<input {...campo("texto")} maxLength={L.texto} placeholder="Fale com a recepção" /></label>
          <div className={e.campo}>
            <span>Imagem ou vídeo (opcional)</span>
            {form.foto && <div className={e.foto}>{form.filme ? <video src={form.filme} poster={form.foto} muted autoPlay loop playsInline aria-label="Vídeo do anúncio" /> : <img src={form.foto} alt={form.temVideo ? "Capa do vídeo" : "Imagem do anúncio"} />}</div>}
            <div className={e.arquivo}>
              <label className={e.btn}><input type="file" accept="image/*" disabled={lendo} onChange={escolher} />{form.foto && !form.temVideo ? "Trocar imagem" : "Escolher imagem"}</label>
              <label className={e.btn}><input type="file" accept="video/*" disabled={lendo} onChange={escolherVideo} />{form.temVideo ? "Trocar vídeo" : "Escolher vídeo"}</label>
              {form.foto && <button type="button" className={e.btn} disabled={lendo || indo} onClick={tirarMidia}>{form.temVideo ? "Tirar vídeo" : "Tirar imagem"}</button>}
            </div>
            <span className={e.peq}>{form.temVideo ? "Na TV o vídeo ocupa a tela inteira, sem som e sem o título e o texto." : form.foto ? "Na TV aparece a imagem inteira, sem o título e o texto." : `Deitada, em 1920 × 1080, ocupa a TV toda. Vídeo de até ${LIMITE_VIDEO.segundos} segundos, sem som.`}</span>
            <span role="status" className={e.peq}>{passo}{lendo && passo.startsWith("Preparando") && ". Deixe esta tela aberta"}</span>
          </div>
          <label className={e.campo}>Anunciante (opcional)<input {...campo("anunciante")} maxLength={L.anunciante} placeholder="Quem paga o anúncio" /><span className={e.peq}>Aparece na lista. Na TV, só nos anúncios sem imagem nem vídeo.</span></label>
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
          {unidades.length > 0 && (
            <fieldset className={e.quando}>
              <legend>Passar também em outra unidade?</legend>
              {unidades.map((u) => <label key={u.id} className={e.op}><input type="checkbox" checked={form.unidades.includes(u.id)} onChange={(ev) => { const sim = ev.target.checked; setErro(""); setForm((f) => ({ ...f, unidades: sim ? [...f.unidades, u.id] : f.unidades.filter((x) => x !== u.id) })); }} />{u.nome}</label>)}
              <p className={`${e.mut} ${e.peq}`} style={{ gridColumn: "1 / -1" }}>Fica o mesmo anúncio em todas: o que você mudar aqui muda lá. Desmarcar tira de lá.</p>
            </fieldset>
          )}
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlgForm.current.close()}>Cancelar</button><button className={e.pri} disabled={indo || lendo}>{indo ? passo || "Salvando…" : "Salvar"}</button></div>
        </form>
      </dialog>
      <dialog ref={dlgTirar} className={e.dlg} aria-labelledby="tira-t">
        <form onSubmit={(ev) => { ev.preventDefault(); fazer("remover", { id: tirando.id, todas }, () => dlgTirar.current.close()); }}>
          <h2 id="tira-t">Remover {tirando?.titulo}?</h2>
          <p className={e.mut}>Ele sai das TVs agora e não dá para desfazer. Para parar por um tempo, desmarque Ativo.</p>
          {tirando?.unidades.length > 0 && <label className={e.op}><input type="checkbox" checked={todas} onChange={(ev) => setTodas(ev.target.checked)} />Tirar também de {nomesDe(tirando.unidades)}</label>}
          {tirando?.unidades.length > 0 && !todas && <p className={`${e.mut} ${e.peq}`}>Sai só de {aqui}.</p>}
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlgTirar.current.close()}>Cancelar</button><button className={e.perigo} disabled={indo}>Remover</button></div>
        </form>
      </dialog>
    </section>
  );
}
