"use client";

import { useRouter } from "next/navigation";
import { guardarDominio } from "../acoes";
import { usePedido } from "../../pedido";
import e from "../../../sistema.module.css";

// SIT-09 e 10
export default function Dominios({ lista }) {
  return <section className={e.cx}><h2>Domínios próprios</h2><p className={`${e.mut} ${e.peq}`}>Ponha o domínio, com e sem www, em Settings, Domains, no projeto da Vercel. Cole aqui os registros que ela mostrar e, quando ficar válido, marque como ligado.</p>{lista.map((s) => <Dominio key={s.academiaId + s.dominio} s={s} />)}</section>;
}
function Dominio({ s }) {
  const router = useRouter(), { pede, erro, indo } = usePedido();
  return (
    <form className={e.linha} onSubmit={(ev) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); pede(() => guardarDominio({ academia: s.academiaId, dominio: s.dominio, dns: f.get("dns"), noAr: f.get("noAr") === "on" }), () => router.refresh()); }}>
      <div className={e.quem}><b>{s.dominio}</b><span className={`${e.mut} ${e.peq}`}>{s.academia.nome}</span></div>
      <label className={e.campo} style={{ flex: "1 1 260px" }}>Registros de DNS<textarea className={e.area} name="dns" maxLength={600} defaultValue={s.dominioDns} /></label>
      <label className={e.op}><input type="checkbox" name="noAr" defaultChecked={s.dominioNoAr} />Ligado</label>
      <button className={e.btn} disabled={indo} aria-label={`Salvar: ${s.dominio}`}>Salvar</button>
      <p className={e.erro} role="alert">{erro}</p>
    </form>
  );
}
