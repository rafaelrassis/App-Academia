"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { LIMITE } from "../../../../lib/treino.js";
import { useRouter } from "next/navigation";
import { lerLinhas, lerMeses, lerPaginas } from "../../../../lib/pdf.js";
import { andamento } from "./andamento";
import { passagem } from "./passagem";
import { TIPOS_DOC } from "../../../../lib/documento.js";
import FormatoNovo from "./formato-novo";
import AjudaPdf from "./ajuda-pdf";
import { criar } from "./acoes";
import e from "../../sistema.module.css";

export default function Novo({ treinos, modalidades, abrir, hoje }) {
  const tentativa = useRef(0); // fechar a janela cancela a leitura (PDF-10)
  const [r, enviar, enviando] = useActionState(async (antes, form) => {
    if (form.get("base") === "pdf") {
      const minha = tentativa.current;
      const parou = () => minha !== tentativa.current;
      const arquivo = form.get("arquivo");
      const paginas = await lerPaginas(arquivo, parou, hoje, (n, de, k) => !parou() && setPasso(andamento(n, de, k)));
      setPasso("");
      if (parou()) return null;
      // PDF-11: vários dias no mesmo PDF. A pessoa decide.
      const muitos = paginas.erro ? 0 : lerMeses(paginas.linhas, hoje).treinos?.length;
      if (muitos > 1 && form.get("so") !== arquivo.name) { passagem.arquivo = arquivo; return { muitos, arquivo: arquivo.name }; }
      form.delete("so");
      const lido = paginas.erro ? paginas : lerLinhas(paginas.linhas);
      if (lido.erro) return lido.novo ? { ...lido, doc: arquivo } : lido;
      form.delete("arquivo"); // o arquivo não sai do aparelho (PDF-02)
      if (!form.get("nome").trim()) form.set("nome", lido.nome);
      form.set("pdf", JSON.stringify({ arquivo: arquivo.name, blocos: lido.blocos, texto: lido.texto }));
    }
    return criar(antes, form);
  }, null);
  const [passo, setPasso] = useState("");
  const [base, setBase] = useState("branco");
  const [de, setDe] = useState("");
  const [nome, setNome] = useState("");
  const [mod, setMod] = useState("");
  const dlg = useRef(null);
  const router = useRouter();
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
            {[["branco", "Em branco"], ["pdf", "PDF, Excel ou foto"], ...(treinos.length ? [["copia", "Copiar um treino"]] : [])].map(([v, t]) => (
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
            <label className={e.campo}>PDF, Excel ou foto<input className={e.fld} style={{ padding: 10 }} type="file" name="arquivo" accept={TIPOS_DOC.join()} /><span className={e.peq}>O arquivo é lido só neste aparelho. Foto: de frente, com luz, texto impresso. Letra de mão quase nunca é lida.</span></label>
          )}
          {base === "pdf" && <AjudaPdf />}
          {base === "pdf" && r?.doc && <FormatoNovo key={`${r.doc.name}-${r.doc.lastModified}`} arquivo={r.doc} />}
          <label className={e.campo}>{base === "pdf" ? "Nome (se vazio, vale o título do arquivo)" : "Nome"}<input className={e.fld} name="nome" required={base !== "pdf"} maxLength={LIMITE.nome} autoComplete="off" placeholder="Treino A · Peito e tríceps" value={nome} onChange={(ev) => setNome(ev.target.value)} /></label>
          <label className={e.campo}>Modalidade<input className={e.fld} name="modalidade" list="novo-mods" maxLength={LIMITE.modalidade} autoComplete="off" placeholder="Geral" value={mod} onChange={(ev) => setMod(ev.target.value)} /></label>
          <datalist id="novo-mods">{modalidades.map((m) => <option key={m} value={m} />)}</datalist>
          <p className={e.erro} role="alert">{r?.erro}</p>
          {base === "pdf" && r?.muitos && (
            <div className={e.pilha} style={{ gap: 12 }} role="status">
              <input type="hidden" name="so" value={r.arquivo} />
              <p>Este arquivo tem {r.muitos} treinos. Quer um para cada dia?</p>
              <button type="button" className={e.pri} onClick={() => router.push("/sistema/treinos/importar")}>Separar em {r.muitos} treinos</button>
            </div>
          )}
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button>
            <button className={base === "pdf" && r?.muitos ? e.btn : e.pri} disabled={enviando}>{enviando ? (base === "pdf" ? passo || "Lendo o arquivo…" : "Aguarde…") : base === "pdf" && r?.muitos ? "Criar um treino só" : "Criar treino"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
