"use client";

import { mudarUnidade } from "../acoes";
import { usePedido } from "../(dentro)/pedido";
import e from "../sistema.module.css";

// Uma unidade em pausa não prende a pessoa: as outras seguem (UNI-05).
export default function Unidades({ lista }) {
  const { pede, erro, indo } = usePedido();
  return (
    <section className={e.cx}>
      <h2>Suas outras unidades</h2>
      {lista.map((u) => <div key={u.id} className={e.linha}><div className={e.quem}><b>{u.nome}</b></div><button type="button" className={e.btn} disabled={indo} aria-label={`Abrir: ${u.nome}`} onClick={() => pede(() => mudarUnidade(u.id), () => location.assign("/sistema"))}>Abrir</button></div>)}
      <p className={e.erro} role="alert">{erro}</p>
    </section>
  );
}
