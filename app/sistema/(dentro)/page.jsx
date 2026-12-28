import Link from "next/link";
import { exigirConta } from "../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { contarPedidos, SO_GESTAO } from "../../../lib/servidor/contas.js";
import e from "../sistema.module.css";

const FUSO = { timeZone: "America/Sao_Paulo" };

export default async function Inicio({ searchParams }) {
  const conta = await exigirConta();
  const { aviso } = await searchParams;
  const pedidos = await contarPedidos(obterBanco(), conta);
  const agora = new Date();
  const h = Number(agora.toLocaleString("en-US", { ...FUSO, hour: "numeric", hourCycle: "h23" }));
  return (
    <>
      {aviso === "gestao" && <p className={e.aviso} role="status">{SO_GESTAO}</p>}
      <div className={e.cab}>
        <h1>{h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"}, {conta.nome.split(" ")[0]}</h1>
        <p>{agora.toLocaleDateString("pt-BR", { ...FUSO, weekday: "long", day: "numeric", month: "long" })}</p>
      </div>
      <section className={e.cx}>
        <h2>Precisa de atenção</h2>
        {pedidos > 0 ? (
          <div className={e.linha}>
            <div className={e.quem}>
              <b>{pedidos === 1 ? "1 pedido de acesso" : `${pedidos} pedidos de acesso`}</b>
              <span className={`${e.mut} ${e.peq}`}>Esperando a sua resposta</span>
            </div>
            <Link className={e.btn} href="/sistema/contas">Ver</Link>
          </div>
        ) : <p className={e.mut} style={{ marginTop: 8 }}>Tudo em ordem.</p>}
      </section>
    </>
  );
}
