"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { LIMITE } from "../../../../lib/treino.js";
import { lerPdf } from "../../../../lib/pdf.js";
import { criar } from "./acoes";
import e from "../../sistema.module.css";

export default function Novo({ treinos, modalidades, abrir }) {
  const tentativa = useRef(0); // fechar a janela cancela a leitura (PDF-10)
  const [r, enviar, enviando] = useActionState(async (antes, form) => {
    if (form.get("base") === "pdf") {
      const minha = tentativa.current;
      const parou = () => minha !== tentativa.current;
      const arquivo = form.get("arquivo");
      const lido = await lerPdf(arquivo, parou);
      if (parou()) return null;
      if (lido.erro) return lido;
      form.delete("arquivo"); // o arquivo não sai do aparelho (PDF-02)
      if (!form.get("nome").trim()) form.set("nome", lido.nome);
      form.set("pdf", JSON.stringify({ arquivo: arquivo.name, blocos: lido.blocos, texto: lido.texto }));
    }
    return criar(antes, form);
  }, null);
  const [base, setBase] = useState("branco");
  const [de, setDe] = useState("");
  const [nome, setNome] = useState("");
  const [mod, setMod] = useState("");
  const dlg = useRef(null);
  // Sem `action`: o React limparia o formulário a cada erro, e a pessoa escolheria o arquivo de novo.
  const mandar = (ev) => { ev.preventDefault(); const form = new FormData(ev.currentTarget); startTransition(() => enviar(form)); };
  useEffect(() => { if (abrir && !dlg.current.open) dlg.current.showModal(); }, [abrir]);
  const escolheDe = (id) => { setDe(id); setMod(treinos.find((t) => t.id === id)?.modalidade ?? ""); };
  return (
    <>
      <button type="button" className={e.pri} onClick={() => dlg.current.showModal()}>Novo treino</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby="novo-t" onClose={() => { tentativa.current++; }}>
        <form onSubmit={mandar}>
          <h2 id="novo-t">Novo treino</h2>
          <div className={e.opcoes} role="radiogroup" aria-label="Como começar">
            {[["branco", "Em branco"], ["pdf", "Importar um PDF"], ...(treinos.length ? [["copia", "Copiar um treino"]] : [])].map(([v, t]) => (
              <label key={v} className={e.op}><input type="radio" name="base" value={v} checked={base === v} onChange={() => setBase(v)} />{t}</label>
            ))}
          </div>
          {base === "copia" && (
            <label className={e.campo}>Treino
              <select className={e.fld} name="copiaDe" required value={de} onChange={(ev) => escolheDe(ev.target.value)}>
                <option value="">Escolha</option>
                {treinos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </label>
          )}
          {base === "pdf" && (
            <label className={e.campo}>Arquivo PDF<input className={e.fld} style={{ padding: 10 }} type="file" name="arquivo" accept="application/pdf,.pdf" /><span className={e.peq}>O PDF é lido só neste aparelho.</span></label>
          )}
          <label className={e.campo}>{base === "pdf" ? "Nome (se vazio, vale o título do PDF)" : "Nome"}<input className={e.fld} name="nome" required={base !== "pdf"} maxLength={LIMITE.nome} autoComplete="off" placeholder="Treino A · Peito e tríceps" value={nome} onChange={(ev) => setNome(ev.target.value)} /></label>
          <label className={e.campo}>Modalidade<input className={e.fld} name="modalidade" list="novo-mods" maxLength={LIMITE.modalidade} autoComplete="off" placeholder="Geral" value={mod} onChange={(ev) => setMod(ev.target.value)} /></label>
          <datalist id="novo-mods">{modalidades.map((m) => <option key={m} value={m} />)}</datalist>
          <p className={e.erro} role="alert">{r?.erro}</p>
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button>
            <button className={e.pri} disabled={enviando}>{enviando ? (base === "pdf" ? "Lendo o PDF…" : "Aguarde…") : "Criar treino"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
