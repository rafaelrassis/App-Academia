"use client";

import { useRouter } from "next/navigation";
import { usePedido } from "../sistema/(dentro)/pedido";
import t from "./termos.module.css";

// LEG-05: avisa e não bloqueia.
export default function Leia({ fazer, classe, botao, gestao = false }) {
  const router = useRouter(), { pede, erro, indo } = usePedido();
  return (
    <section className={`${classe} ${t.leia}`} aria-label="Termos de uso">
      <p>Leia os <a href="/termos" target="_blank">termos de uso</a> e a <a href="/privacidade" target="_blank">política de privacidade</a>.{gestao && " Como gestão, você aceita também em nome da academia."}</p>
      <button type="button" className={botao} disabled={indo} onClick={() => pede(fazer, () => router.refresh())}>Li e aceito</button>
      {erro && <p role="alert">{erro}</p>}
    </section>
  );
}
