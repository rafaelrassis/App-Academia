"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePedido } from "../../sistema/(dentro)/pedido";
import { terminar } from "./acoes";
import a from "../../t/[codigo]/aluno.module.css";

// ARE-06
export default function Terminei({ publico, treino, feitos }) {
  const [feito, setFeito] = useState(feitos.hoje.includes(treino)), router = useRouter();
  const { pede, erro, indo } = usePedido();
  const dias = feitos.mes;
  const mandar = () => pede(() => terminar({ publico, treino, desfaz: feito }), () => { setFeito(!feito); router.refresh(); });
  return (
    <section className={a.fim}>
      <p role="status">{feito ? `Treino de hoje guardado.${dias > 1 ? ` Você treinou em ${dias} dias neste mês.` : ""}` : "Acabou? Guarde este treino no seu histórico."}</p>
      <button type="button" className={feito ? a.zerar : a.pri} disabled={indo} onClick={mandar}>{indo ? "Aguarde…" : feito ? "Desfazer" : "Terminei o treino"}</button>
      {erro && <p role="alert" className={a.falha}>{erro}</p>}
    </section>
  );
}
