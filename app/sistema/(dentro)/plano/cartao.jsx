"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import Janela from "../janela";
import { usePedido } from "../pedido";
import { ligarCartao, olharCartao, tirarCartao } from "./acoes";
import e from "../../sistema.module.css";

// PAG-08 a 11
export default function Cartao({ cartao, voltou, confere, valor, dia, online }) {
  const { pede, erro, indo } = usePedido(), router = useRouter(), uma = useRef(false), s = cartao?.situacao;
  useEffect(() => {
    if (uma.current || !cartao || !(voltou || confere)) return;
    uma.current = true;
    pede(olharCartao, () => router.refresh());
  });
  const [titulo, texto] = !cartao ? ["Pague no cartão, sem lembrar todo mês", `${valor} por mês, no dia ${dia}. O cartão fica só no Mercado Pago. Se o valor do plano mudar, a cobrança muda junto, com aviso antes. Desligue quando quiser.`]
    : s === "authorized" && !cartao.falhou ? ["Cartão automático ligado", `${valor} no dia ${dia} de cada mês, pelo Mercado Pago (${cartao.email}).`]
      : s === "authorized" ? ["O cartão não passou", "O Mercado Pago pode tentar de novo. Troque o cartão por lá, ou pague esta mensalidade por aqui."]
        : s === "paused" ? ["Cartão automático em pausa", "O Mercado Pago parou de cobrar. Desligue e ligue de novo, com um cartão que funcione."]
          : ["Falta terminar no Mercado Pago", "O cartão ainda não foi confirmado. Continue de onde parou."];
  const ligar = online && (!cartao || s === "pending");
  return (
    <section className={e.cx}>
      <h2>{titulo}</h2>
      <p className={`${e.mut} ${e.peq}`}>{indo ? "Conferindo com o Mercado Pago…" : texto}</p>
      <div className={e.lin} style={{ marginTop: 12 }}>
        {ligar && (
          <Janela botao={cartao ? "Continuar" : "Ligar cartão automático"} titulo="Cartão automático" enviar="Ir para o Mercado Pago" mandar={async (d) => { const r = await ligarCartao(d); if (r.ok) location.assign(r.url); return r; }}>
            <p className={e.mut}>Você autoriza {valor} por mês, no dia {dia}, a partir da próxima mensalidade em aberto. A que já venceu continua para pagar à parte.</p>
            <label className={e.campo}>E-mail da sua conta no Mercado Pago<input className={e.fld} name="email" type="email" required maxLength={254} autoComplete="email" defaultValue={cartao?.email} /><span className={e.peq}>Precisa ser o mesmo que você usa lá, senão o pagamento é recusado.</span></label>
          </Janela>
        )}
        {cartao && <Janela botao="Desligar" classe={e.btn} titulo="Desligar o cartão automático?" enviar="Desligar" mandar={tirarCartao}><p className={e.mut}>As próximas mensalidades voltam a ser pagas por Pix ou pela página do Mercado Pago. O plano continua.</p></Janela>}
      </div>
      {erro && <p className={e.erro} role="alert">{erro}</p>}
    </section>
  );
}
