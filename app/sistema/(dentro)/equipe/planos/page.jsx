import { notFound } from "next/navigation";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerPlanos } from "../../../../../lib/servidor/cobranca.js";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { dataBR, nomeDoMes, reais, zap } from "../../../../../lib/cobranca.js";
import { temCofre } from "../../../../../lib/servidor/pagamento.js";
import ContaMP from "../../contamp";
import { guardarConta } from "../acoes";
import { endereco } from "../../../../../lib/servidor/correio.js";
import { Apagar, EditarPlano, Nota, Marcar, Recebedor, Teste } from "./partes";
import e from "../../../sistema.module.css";

// COB-01, 06 e 07
export default async function Planos() {
  const r = await lerPlanos(obterBanco(), await exigirConta());
  if (!r) notFound();
  const nomeDa = new Map(r.academias.map((a) => [a.id, a.nome]));
  // COB-17
  const cobrar = (m) => zap(m.contato, `Oi! Aqui é do Treino na TV. A mensalidade de ${nomeDoMes(m.mes).toLowerCase()} da ${m.academia}, de ${reais(m.centavos)}, ${m.atrasada ? "venceu" : "vence"} em ${dataBR(m.venceEm)}. Para pagar: ${endereco()}/sistema/plano`);
  const abertas = r.mensalidades.filter((m) => !m.paga), pagas = r.mensalidades.filter((m) => m.paga).reverse();
  const linha = (m) => (
    <div key={m.id} className={e.linha}>
      <div className={e.quem}><b>{m.academia}</b><span className={`${e.mut} ${e.peq}`}>{nomeDoMes(m.mes)}, {m.gratis ? "grátis por indicação" : reais(m.centavos)}, plano {m.plano}{m.forma === "online" && ", pelo Mercado Pago"}{!m.paga && m.cartao === "ligado" && ", no cartão automático"}{!m.paga && m.cartao === "falhou" && <><br /><b className={e.ruim}>O cartão automático não passou</b></>}{m.dobro && <><br /><b className={e.ruim}>Também há um pagamento no Mercado Pago. Confira se pagou duas vezes.</b></>}</span></div>
      <span className={m.paga ? e.ok : m.atrasada ? e.ruim : e.selo}>{m.gratis ? "Grátis" : m.paga ? "Paga" : `${m.atrasada ? "Venceu" : "Vence"} em ${dataBR(m.venceEm)}`}</span>
      {!m.paga && m.cartao !== "ligado" && <a className={e.btn} href={cobrar(m)} target="_blank" rel="noreferrer" aria-label={`Cobrar no WhatsApp: ${m.academia}, ${nomeDoMes(m.mes)}`}>Cobrar no WhatsApp</a>}
      {m.paga && !m.gratis && <Nota m={m} nome={`${m.academia}, ${nomeDoMes(m.mes)}`} />}
      {!m.gratis && <Marcar id={m.id} paga={m.paga} nome={`${m.academia}, ${nomeDoMes(m.mes)}`} />}
    </div>
  );
  return (
    <>
      <div className={`${e.cab} ${e.entre}`}><div><h1>Planos e pagamentos</h1><p>{abertas.length ? `${reais(abertas.reduce((s, m) => s + m.centavos, 0))} em aberto` : "Nada em aberto"}</p></div><EditarPlano academias={r.academias} /></div>
      <div className={e.pilha}>
        <section className={e.cx}>
          <h2>Planos</h2>
          {r.planos.map((p) => (
            <div key={p.id} className={e.linha}>
              <div className={e.quem}><b>{p.nome}, {reais(p.centavos)} por mês</b><span className={`${e.mut} ${e.peq}`}>Até {p.tvs} {p.tvs === 1 ? "TV" : "TVs"}, {p.professores ? `até ${p.professores} ${p.professores === 1 ? "professor" : "professores"}` : "professores sem limite"}<br />{p.reservadoId && <>Só para {nomeDa.get(p.reservadoId)}. </>}{p._count.academias ? `${p._count.academias} ${p._count.academias === 1 ? "academia" : "academias"}` : "Nenhuma academia"}</span></div>
              <div className={e.lin}><EditarPlano academias={r.academias} plano={{ reservado: p.reservadoId ?? "", id: p.id, nome: p.nome, valor: (p.centavos / 100).toFixed(2).replace(".", ","), tvs: p.tvs, professores: p.professores ?? "" }} />{!p._count.academias && <Apagar id={p.id} nome={p.nome} />}</div>
            </div>
          ))}
          {!r.planos.length && <p className={e.mut} style={{ marginTop: 8 }}>Nenhum plano ainda. Sem um, a academia em teste não tem o que escolher no fim.</p>}
        </section>
        <Teste regra={r.regra} />
        <section className={e.cx}><h2>Em aberto</h2>{abertas.map(linha)}{!abertas.length && <p className={e.mut} style={{ marginTop: 8 }}>Nenhuma mensalidade em aberto.</p>}</section>
        {pagas.length > 0 && <section className={e.cx}><h2>Pagas nos últimos 40 dias</h2>{pagas.map(linha)}</section>}
        <Recebedor atual={r.recebedor && { chave: r.recebedor.chave, nome: r.recebedor.nome, cidade: r.recebedor.cidade }} />
        <ContaMP conta={r.mp} cofre={temCofre()} guardar={guardarConta} quem="do Treino na TV" />
      </div>
    </>
  );
}
