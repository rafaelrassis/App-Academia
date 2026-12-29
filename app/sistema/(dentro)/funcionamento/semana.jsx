"use client";

import { useState, useTransition } from "react";
import { DIAS } from "../../../../lib/horario.js";
import { salvar } from "./acoes";
import e from "../../sistema.module.css";

export default function Semana({ inicial, definido }) {
  const [dias, setDias] = useState(inicial);
  const [r, setR] = useState(null);
  const [indo, comecar] = useTransition();
  const mudar = (i, campo, v) => { setR(null); setDias((l) => l.map((d, k) => (k === i ? { ...d, [campo]: v } : d))); };
  const mudou = !definido || JSON.stringify(dias) !== JSON.stringify(inicial);
  const enviar = (dados) => comecar(async () => {
    setR(null);
    try { setR(await salvar(dados)); } catch { setR({ erro: "Sem resposta do servidor. Confira a internet e tente de novo." }); }
  });
  return (
    <form className={`${e.pilha} ${e.estreita}`} onSubmit={(ev) => { ev.preventDefault(); enviar(dias); }}>
      {!definido && <p className={e.alerta}>Ainda não há horário definido: a academia conta como sempre aberta. Ajuste a sugestão e salve.</p>}
      <section className={e.cx}>
        {DIAS.map((nome, i) => (
          <fieldset key={nome} className={e.dia} disabled={indo}>
            <legend className={e.sr}>{nome}</legend>
            <label className={e.marcar}><input type="checkbox" checked={dias[i].aberta} onChange={(ev) => mudar(i, "aberta", ev.target.checked)} />{nome}</label>
            {dias[i].aberta ? (
              <div className={e.horas2}>
                <input type="time" className={e.fld} aria-label={`${nome}, abre`} value={dias[i].ini} onChange={(ev) => mudar(i, "ini", ev.target.value)} />
                <span className={e.mut}>às</span>
                <input type="time" className={e.fld} aria-label={`${nome}, fecha`} value={dias[i].fim} onChange={(ev) => mudar(i, "fim", ev.target.value)} />
              </div>
            ) : <span className={e.mut}>Fechada</span>}
          </fieldset>
        ))}
        <button type="button" className={e.btn} style={{ marginTop: 14 }} disabled={indo} onClick={() => { setR(null); setDias((l) => l.map((d, i) => (i < 5 ? { ...l[0] } : d))); }}>Repetir segunda até sexta</button>
      </section>
      <p className={e.erro} role="alert">{r?.erro}</p>
      <div className={e.lin}>
        <button className={e.pri} disabled={indo || !mudou}>{indo ? "Salvando…" : "Salvar"}</button>
        {definido && <button type="button" className={e.btn} disabled={indo} onClick={() => enviar(null)}>Deixar sempre aberta</button>}
        {definido && !mudou && <span role="status" className={e.mut}>Salvo</span>}
      </div>
    </form>
  );
}
