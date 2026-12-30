"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { guardarLayout, tirarLayout } from "./acoes";
import e from "../../sistema.module.css";

// APA-20
export default function Layouts({ lista, visual, aplicar }) {
  const [nome, setNome] = useState("");
  const [aviso, setAviso] = useState({});
  const [indo, setIndo] = useState(false);
  const router = useRouter();
  const pede = async (fazer, pronto) => {
    setIndo(true); setAviso({});
    let r;
    try { r = await fazer(); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setIndo(false);
    setAviso(r.erro ? { erro: r.erro } : { ok: pronto(r) });
    if (r.ok) router.refresh();
  };
  const guardar = (ev) => { ev.preventDefault(); pede(async () => { const r = await guardarLayout({ nome, visual }); if (r.ok) setNome(""); return r; }, (r) => (r.trocou ? "Layout trocado." : "Layout guardado.")); };
  return (
    <section className={e.cx}>
      <h2>Layouts guardados</h2>
      {lista.map((l) => (
        <div key={l.id} className={e.linha}>
          <div className={e.quem}><b>{l.nome}</b></div>
          <div className={e.lin}>
            <button type="button" className={e.btn} aria-label={`Aplicar: ${l.nome}`} onClick={() => { aplicar(l.dados); setAviso({ ok: `${l.nome} aplicado.` }); }}>Aplicar</button>
            <button type="button" className={e.perigo} disabled={indo} aria-label={`Apagar: ${l.nome}`} onClick={() => pede(() => tirarLayout(l.id), () => "Layout apagado.")}>Apagar</button>
          </div>
        </div>
      ))}
      <form className={e.duplo} style={{ alignItems: "end", marginTop: 12 }} onSubmit={guardar}>
        <label className={e.campo}>Guardar como está agora<input className={e.fld} required maxLength={40} autoComplete="off" placeholder="Verão" value={nome} onChange={(ev) => setNome(ev.target.value)} /></label>
        <button className={e.btn} disabled={indo}>Guardar layout</button>
      </form>
      <p className={e.erro} role="alert">{aviso.erro}</p>
      <p className={`${e.mut} ${e.peq}`} role="status">{aviso.ok}</p>
    </section>
  );
}
