import { notFound } from "next/navigation";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerPainel } from "../../../../../lib/servidor/vendas.js";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { reais, zap } from "../../../../../lib/cobranca.js";
import Link from "next/link";
import e from "../../../sistema.module.css";

const n = (q, um, varios) => `${q} ${q === 1 ? um : varios}`;

// VEN-05 e 06
export default async function Painel() {
  const p = await lerPainel(obterBanco(), await exigirConta());
  if (!p) notFound();
  const linha = (nome, valor, texto) => <div className={e.linha}><div className={e.quem}><b>{nome}</b>{texto && <span className={`${e.mut} ${e.peq}`}>{texto}</span>}</div><b>{valor}</b></div>;
  return (
    <>
      <div className={e.cab}><h1>Painel</h1><p>{reais(p.porMes)} por mês, de {n(p.pagantes, "academia pagante", "academias pagantes")}</p></div>
      <div className={e.pilha}>
        <section className={e.cx}>
          <h2>Dinheiro</h2>
          {linha("Recebido neste mês", reais(p.recebido), "Tudo o que foi pago desde o dia 1")}
          {linha("Atrasado", reais(p.atrasado.centavos), p.atrasado.quantas ? n(p.atrasado.quantas, "mensalidade vencida", "mensalidades vencidas") : "Nada vencido")}
          <p style={{ marginTop: 10 }}><Link className={e.lk} href="/sistema/equipe/planos">Ver planos e pagamentos</Link></p>
        </section>
        <section className={e.cx}>
          <h2>Testes</h2>
          {linha("Em teste agora", p.testes, p.esperando ? `Mais ${n(p.esperando, "espera", "esperam")} a primeira TV` : "")}
          {linha("Acabou, sem plano", p.acabaram, "Ainda funcionando, antes da pausa")}
          {linha("Em pausa", p.pausadas)}
          {linha("Viraram plano", p.encerrados ? `${p.viraram} de ${p.encerrados}` : "0", p.encerrados ? "Dos testes que já terminaram" : "Nenhum teste terminou ainda")}
          {linha("Isentas", p.isentas)}
          <p style={{ marginTop: 10 }}><Link className={e.lk} href="/sistema/equipe/academias">Ver academias</Link></p>
        </section>
        <section className={e.cx}>
          <h2>Pararam de usar</h2>
          <p className={`${e.mut} ${e.peq}`}>Sem TV ligada, aula ou treino mudado há mais de 14 dias.</p>
          {p.paradas.map((a) => <div key={a.id} className={e.linha}><div className={e.quem}><b>{a.nome}</b><span className={`${e.mut} ${e.peq}`}>Há {a.dias} dias</span></div><a className={e.btn} href={zap(a.contato, `Oi! Aqui é do Treino na TV. Vi que a ${a.nome} não usa o sistema há alguns dias. Aconteceu algo? Posso ajudar?`)} target="_blank" rel="noreferrer" aria-label={`Chamar no WhatsApp: ${a.nome}`}>Chamar no WhatsApp</a></div>)}
          {!p.paradas.length && <p style={{ marginTop: 8 }}>Todas estão usando.</p>}
        </section>
      </div>
    </>
  );
}
