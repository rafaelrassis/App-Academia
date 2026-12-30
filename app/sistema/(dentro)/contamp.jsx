"use client";

import { useRouter } from "next/navigation";
import { usePedido } from "./pedido";
import e from "../sistema.module.css";

// PAG-01 e 03. Serve à academia e à equipe: `guardar` é a ação de cada uma.
export default function ContaMP({ conta, cofre, guardar, quem }) {
  const router = useRouter(), { pede, erro, indo } = usePedido();
  const mandar = (ev) => { ev.preventDefault(); const f = ev.currentTarget; pede(() => guardar({ chave: new FormData(f).get("chave") }), () => { f.reset(); router.refresh(); }); };
  return (
    <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
      <div><h2>Pix e cartão que se confirmam sozinhos</h2><p className={`${e.mut} ${e.peq}`}>{conta ? <>Ligado à conta {conta.nome} do Mercado Pago. Antes de cobrar, pague um valor pequeno para testar.</> : `Pelo Mercado Pago. O dinheiro cai direto na conta ${quem}, e ele cobra uma taxa por pagamento.`}</p></div>
      {conta
        ? <div><button type="button" className={e.perigo} disabled={indo} onClick={() => pede(() => guardar({ desliga: true }), () => router.refresh())}>Desligar</button></div>
        : !cofre
          ? <p className={e.mut}>Ainda não disponível: falta a equipe do Treino na TV ligar o cofre que protege as chaves.</p>
          : (
            <form className={e.pilha} style={{ gap: 12 }} onSubmit={mandar}>
              <ol className={`${e.mut} ${e.peq}`} style={{ margin: 0, paddingLeft: 20 }}><li>Entre em <a className={e.lk} href="https://www.mercadopago.com.br/developers/panel/app" target="_blank" rel="noreferrer">Suas integrações</a> com a conta que vai receber.</li><li>Crie uma aplicação do tipo Checkout Pro.</li><li>Em Credenciais de produção, copie o Access Token e cole aqui.</li></ol>
              <label className={e.campo}>Access Token<input className={e.fld} name="chave" type="password" required maxLength={220} autoComplete="off" placeholder="APP_USR-…" /><span className={e.peq}>É como uma senha da conta. Fica cifrada, não aparece de novo e não deve ir por WhatsApp nem e-mail.</span></label>
              <div><button className={e.btn} disabled={indo}>{indo ? "Conferindo…" : "Ligar conta"}</button></div>
            </form>
          )}
      <p className={e.erro} role="alert">{erro}</p>
    </section>
  );
}
