"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LIMITE_ALUNO as L, mostraTelefone } from "../../../../lib/aluno.js";
import { chaveBusca } from "../../../../lib/treino.js";
import { usePedido } from "../pedido";
import { apagar, arquivar, salvar } from "./acoes";
import e from "../../sistema.module.css";

// ALN-01, 03 e 06
export default function Editar({ aluno, treinos, gestao }) {
  const dlg = useRef(null), router = useRouter();
  const [aberto, setAberto] = useState(false);
  const abrir = () => { setAberto(true); dlg.current.showModal(); };
  const pronto = () => { dlg.current.close(); router.refresh(); };
  const t = `aluno-${aluno?.id ?? "novo"}`;
  return (
    <>
      <button type="button" className={aluno ? e.btn : e.pri} aria-label={aluno ? `Editar: ${aluno.nome}` : undefined} onClick={abrir}>{aluno ? "Editar" : "Novo aluno"}</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby={t} onClose={() => setAberto(false)}>
        {aberto && <Ficha t={t} aluno={aluno} treinos={treinos} gestao={gestao} pronto={pronto} fechar={() => dlg.current.close()} />}
      </dialog>
    </>
  );
}

function Ficha({ t, aluno, treinos, gestao, pronto, fechar }) {
  const [ids, setIds] = useState(aluno?.treinos.map((x) => x.id) ?? []);
  const [busca, setBusca] = useState("");
  const [certeza, setCerteza] = useState(false);
  const { pede, erro, indo } = usePedido();
  const nomes = new Map(treinos.map((x) => [x.id, x.nome])), chave = chaveBusca(busca.trim());
  const sobram = treinos.filter((x) => !ids.includes(x.id) && chaveBusca(`${x.nome} ${x.modalidade}`).includes(chave)).slice(0, 8);
  const sobe = (i) => setIds(ids.map((x, k) => (k === i - 1 ? ids[i] : k === i ? ids[i - 1] : x)));
  const mandar = (ev) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); pede(() => salvar({ id: aluno?.id, nome: f.get("nome"), telefone: f.get("telefone"), nota: f.get("nota"), treinos: ids }), pronto); };
  if (certeza) {
    return (
      <form onSubmit={(ev) => { ev.preventDefault(); pede(() => apagar({ id: aluno.id }), pronto); }}>
        <h2 id={t}>Apagar {aluno.nome} de vez?</h2>
        <p className={e.mut}>Nome, telefone, anotação, cargas, medidas, login, link e todas as mensalidades dele, até as pagas, somem e não voltam. Se for só uma pausa, use Arquivar.</p>
        <p className={e.erro} role="alert">{erro}</p>
        <div className={e.lin}><button type="button" className={e.btn} onClick={() => setCerteza(false)}>Cancelar</button><button className={e.perigo} disabled={indo}>Apagar</button></div>
      </form>
    );
  }
  return (
    <form onSubmit={mandar}>
      <h2 id={t}>{aluno ? aluno.nome : "Novo aluno"}</h2>
      <label className={e.campo}>Nome<input className={e.fld} name="nome" required maxLength={L.nome} autoComplete="off" defaultValue={aluno?.nome} /></label>
      <label className={e.campo}>WhatsApp (opcional)<input className={e.fld} name="telefone" type="tel" maxLength={25} autoComplete="off" placeholder="(11) 99999-8888" defaultValue={aluno && mostraTelefone(aluno.telefone)} /></label>
      <label className={e.campo}>Anotação (opcional)<input className={e.fld} name="nota" maxLength={L.nota} autoComplete="off" placeholder="Treina de manhã" defaultValue={aluno?.nota} /><span className={e.peq}>Todos os professores veem. Não anote doenças nem dados de saúde.</span></label>
      <div className={e.campo}>
        <span>Treinos, na ordem em que aparecem</span>
        {ids.map((id, i) => (
          <div key={id} className={e.salvo}>
            <span className={e.quem} style={{ flexBasis: 0, color: "var(--text)" }}>{nomes.get(id)}</span>
            {i > 0 && <button type="button" className={e.ico} aria-label={`Subir: ${nomes.get(id)}`} onClick={() => sobe(i)}>↑</button>}
            <button type="button" className={e.ico} aria-label={`Tirar: ${nomes.get(id)}`} onClick={() => setIds(ids.filter((x) => x !== id))}>×</button>
          </div>
        ))}
        {ids.length < L.treinos && treinos.length > 0 && (
          <>
            {treinos.length > 8 && <input className={e.fld} type="search" aria-label="Buscar treino para pôr" placeholder="Buscar treino" value={busca} onChange={(ev) => setBusca(ev.target.value)} />}
            <div className={e.lin} style={{ justifyContent: "flex-start", gap: 8 }}>{sobram.map((x) => <button key={x.id} type="button" className={e.btn} style={{ whiteSpace: "normal" }} aria-label={`Pôr: ${x.nome}`} onClick={() => setIds([...ids, x.id])}>+ {x.nome}</button>)}</div>
          </>
        )}
        {!treinos.length && <span className={e.peq}>Crie um treino primeiro para pôr aqui.</span>}
      </div>
      <p className={e.erro} role="alert">{erro}</p>
      <div className={e.lin}>
        {aluno && <button type="button" className={e.btn} disabled={indo} onClick={() => pede(() => arquivar({ id: aluno.id, volta: aluno.arquivado }), pronto)}>{aluno.arquivado ? "Voltar para ativos" : "Arquivar"}</button>}
        {aluno && gestao && <button type="button" className={e.perigo} disabled={indo} onClick={() => setCerteza(true)}>Apagar</button>}
        <button type="button" className={e.btn} onClick={fechar}>Cancelar</button>
        <button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : "Salvar"}</button>
      </div>
    </form>
  );
}
