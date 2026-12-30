import { obterBanco } from "../../../lib/servidor/banco.js";
import { abrirCobranca } from "../../../lib/servidor/mensalidades.js";
import { hexDa } from "../../../lib/aparencia.js";
import { dataBR, reais } from "../../../lib/cobranca.js";
import { Copiar, Online, Volta } from "./pagar";
import a from "../../t/[codigo]/aluno.module.css";

export const metadata = { title: "Mensalidade", robots: { index: false }, referrer: "no-referrer" };

// MEN-06
export default async function Cobranca({ params, searchParams }) {
  const { codigo } = await params, q = await searchParams, c = await abrirCobranca(obterBanco(), codigo);
  if (!c) return <main className={a.pg}><h1>Cobrança não encontrada</h1><p className={a.mut}>Peça o link de novo para a sua academia.</p></main>;
  const deve = c.situacao === "aberta" || c.situacao === "atrasada", voltou = typeof q.payment_id === "string" || typeof q.collection_id === "string" || "preference_id" in q;
  return (
    <main className={a.pg} style={{ "--acc": hexDa(c.cor) }}>
      <p className={a.mut}>{c.academia}, para {c.nome}</p>
      <h1>{c.titulo}</h1>
      <p className={a.valor}>{reais(c.centavos)}</p>
      {c.situacao === "paga" && <p role="status"><b>Paga.</b> Obrigado! Não precisa fazer mais nada.</p>}
      {c.situacao === "dispensada" && <p role="status">A academia dispensou esta cobrança. Não precisa pagar.</p>}
      {deve && <p>{c.situacao === "atrasada" ? "Venceu" : "Vence"} em {dataBR(c.venceEm)}</p>}
      {deve && voltou && <Volta id={c.id} pagamento={String(q.payment_id ?? q.collection_id ?? "")} />}
      {deve && c.online && <section className={`${a.bloco} ${a.fim}`}><Online id={c.id} /></section>}
      {c.pix && <section className={`${a.bloco} ${a.fim}`}><h2>{c.online ? "Ou Pix direto" : "Pagar com Pix"}</h2><svg className={a.qr} viewBox={`-3 -3 ${c.qr.n + 6} ${c.qr.n + 6}`} shapeRendering="crispEdges" role="img" aria-label="QR code do Pix"><path fill="#fff" d={`M-3-3h${c.qr.n + 6}v${c.qr.n + 6}H-3z`} /><path d={c.qr.d} /></svg><Copiar pix={c.pix} /></section>}
      {deve && !c.pix && !c.online && <p className={a.mut}>Combine o pagamento direto com a academia.</p>}
    </main>
  );
}
