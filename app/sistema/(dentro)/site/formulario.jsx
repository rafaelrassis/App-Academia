"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LIMITE_SITE as L } from "../../../../lib/site.js";
import { usePedido } from "../pedido";
import { salvar } from "./acoes";
import e from "../../sistema.module.css";

// SIT-01 a 05. Com botão de salvar, porque o site é público: nada vai ao ar no meio da digitação.
export default function Formulario({ inicial, existe, base, fundos, contas, semHorario }) {
  const [v, setV] = useState(inicial);
  const [salvo, setSalvo] = useState(existe ? inicial : null);
  const { pede, erro, indo } = usePedido();
  const router = useRouter();
  const muda = (parte) => setV({ ...v, ...parte });
  const mudou = JSON.stringify(v) !== JSON.stringify(salvo);
  const grava = (novo) => pede(() => salvar(novo), () => { setV(novo); setSalvo(novo); router.refresh(); });
  const texto = (k, rotulo, resto = {}) => <label className={e.campo}>{rotulo}<input className={e.fld} autoComplete="off" value={v[k]} onChange={(ev) => muda({ [k]: ev.target.value })} {...resto} /></label>;
  const marca = (k, titulo, dica) => <label className={e.op}><input type="checkbox" checked={v[k]} onChange={(ev) => muda({ [k]: ev.target.checked })} /><span className={e.quem} style={{ flexBasis: 0 }}><b>{titulo}</b>{dica && <span className={`${e.mut} ${e.peq}`}>{dica}</span>}</span></label>;
  return (
    <form className={`${e.pilha} ${e.editor}`} onSubmit={(ev) => { ev.preventDefault(); grava(v); }}>
      <section className={`${e.cx} ${e.pilha}`}>
        <h2>Textos</h2>
        <label className={e.campo}>Endereço da página<input className={e.fld} required maxLength={40} autoComplete="off" autoCapitalize="none" spellCheck={false} value={v.endereco} onChange={(ev) => muda({ endereco: ev.target.value.toLowerCase().replace(/\s+/g, "-") })} /><span className={e.peq} style={{ overflowWrap: "anywhere" }}>{base}/s/{v.endereco || "sua-academia"}</span></label>
        {texto("frase", "Frase de abertura (opcional)", { maxLength: L.frase, placeholder: "Treino bom, perto de casa" })}
        <label className={e.campo}>Sobre a academia (opcional)<textarea className={e.area} maxLength={L.sobre} value={v.sobre} onChange={(ev) => muda({ sobre: ev.target.value })} /></label>
        {texto("onde", "Endereço físico (opcional)", { maxLength: L.onde, placeholder: "Rua das Flores, 100, Centro" })}
        {texto("whatsapp", "WhatsApp (opcional)", { type: "tel", maxLength: 25, placeholder: "(11) 99999-8888" })}
        {texto("instagram", "Instagram (opcional)", { maxLength: 80, placeholder: "@suaacademia" })}
      </section>
      <fieldset className={`${e.cx} ${e.cores}`} style={{ padding: 18, border: "1px solid var(--line)" }}>
        <legend className={e.sr}>Foto de capa</legend>
        <h2 style={{ flexBasis: "100%" }}>Foto de capa</h2>
        <label className={e.cor}><input type="radio" name="capa" checked={!v.capaId} onChange={() => muda({ capaId: null })} />Sem foto</label>
        {fundos.map((id, i) => <label key={id} className={`${e.cor} ${e.retratinho}`}><input type="radio" name="capa" aria-label={`Imagem ${i + 1}`} checked={v.capaId === id} onChange={() => muda({ capaId: id })} /><img src={`/sistema/tv/imagem/${id}`} alt="" /></label>)}
        <p className={`${e.mut} ${e.peq}`} style={{ flexBasis: "100%" }}>São as imagens de fundo da <Link className={e.lk} href="/sistema/aparencia">Aparência</Link>. Ponha novas por lá.</p>
      </fieldset>
      <section className={`${e.cx} ${e.pilha}`} style={{ gap: 10 }}>
        <h2>O que mais aparece</h2>
        {marca("horario", "Horário de funcionamento", semHorario ? "Falta preencher em Horário de funcionamento" : "")}
        {marca("treino", "Treino de hoje", "Os treinos marcados no Calendário para o dia. Qualquer pessoa vê")}
        {marca("interesse", "Quero treinar aqui", "Um formulário com nome e WhatsApp. Os pedidos chegam em Interessados")}
        <h3 className={e.peq} style={{ marginTop: 8 }}>Professores que aparecem, com nome, foto e CREF</h3>
        {contas.map((c) => <label key={c.id} className={e.op}><input type="checkbox" checked={v.professores.includes(c.id)} onChange={(ev) => muda({ professores: ev.target.checked ? [...v.professores, c.id] : v.professores.filter((x) => x !== c.id) })} />{c.nome}</label>)}
        <p className={`${e.mut} ${e.peq}`}>Combine com cada pessoa antes de mostrar a foto dela.</p>
      </section>
      <div className={e.barra}>
        <div className={e.quem}><span className={v.noAr ? e.ok : e.selo}>{v.noAr ? "No ar" : "Fora do ar"}</span><p className={`${e.mut} ${e.peq}`} role="status">{indo ? "Salvando…" : mudou ? "Há mudanças para salvar" : "Tudo salvo"}</p><p className={e.erro} role="alert">{erro}</p></div>
        {salvo && <a className={e.btn} href={`/s/${salvo.endereco}`} target="_blank" rel="noreferrer">{salvo.noAr ? "Abrir site" : "Ver prévia"}</a>}
        <button type="button" className={e.btn} disabled={indo} onClick={() => grava({ ...v, noAr: !v.noAr })}>{v.noAr ? "Tirar do ar" : "Salvar e colocar no ar"}</button>
        <button className={e.pri} disabled={indo || !mudou}>Salvar</button>
      </div>
    </form>
  );
}
