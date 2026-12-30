import Link from "next/link";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { lerRelatorio, PERIODOS } from "../../../../lib/servidor/relatorio.js";
import { dataCurta, DIAS } from "../../../../lib/horario.js";
import e from "../../sistema.module.css";

const aulas = (n) => (n === 1 ? "1 aula" : `${n} aulas`);
const vezes = (n) => (n === 1 ? "1 vez" : `${n.toLocaleString("pt-BR")} vezes`);
const naTela = (s) => (s < 60 ? `${s} s` : tempo(Math.round(s / 60)));
const tempo = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);

export default async function Relatorio({ searchParams }) {
  const conta = await exigirGestao();
  const r = await lerRelatorio(obterBanco(), conta, Number((await searchParams).dias));
  const lista = (titulo, l) => (
    <section className={e.cx}>
      <h2>{titulo}</h2>
      {l.map((x, i) => <div key={i} className={e.linha}><div className={e.quem}><b>{x.nome}</b><span className={`${e.mut} ${e.peq}`}>{tempo(x.minutos)}</span></div><b>{aulas(x.aulas)}</b></div>)}
    </section>
  );
  return (
    <>
      <div className={e.cab}><h1>Relatório de uso</h1><p>Aulas e anúncios de {dataCurta(r.de).toLowerCase()} até hoje</p></div>
      <nav className={e.lin} aria-label="Período" style={{ marginBottom: 20 }}>
        {PERIODOS.map((n) => <Link key={n} className={n === r.dias ? e.pri : e.btn} href={`/sistema/relatorio?dias=${n}`} aria-current={n === r.dias ? "page" : undefined}>{n} dias</Link>)}
      </nav>
      {r.aulas ? (
        <div className={e.pilha}>
          <section className={e.cx}><h2>{aulas(r.aulas)}, {tempo(r.minutos)}</h2><p className={e.mut}>{r.professores.length === 1 ? "1 professor deu aula" : `${r.professores.length} professores deram aula`} no período.</p></section>
          {lista("Por professor", r.professores)}
          {lista("Treinos mais usados", r.treinos)}
          <section className={e.cx}>
            <h2>Por dia da semana</h2>
            {DIAS.map((d, i) => <div key={d} className={e.linha}><div className={e.quem}>{d}</div><b>{r.porDia[i] ? aulas(r.porDia[i]) : "Nenhuma"}</b></div>)}
          </section>
        </div>
      ) : <section className={e.cx}><p className={e.mut}>Nenhuma aula neste período. As aulas iniciadas pelo app aparecem aqui.</p></section>}
      <section className={e.cx} style={{ marginTop: 20 }}>
        <h2>Anunciantes</h2>
        {r.anunciantes.map((a) => (
          <div key={a.nome} className={e.linha}>
            <div className={e.quem}><b>{a.nome}</b><span className={`${e.mut} ${e.peq}`}>{naTela(a.segundos)} na tela, em {a.dias === 1 ? "1 dia" : `${a.dias} dias`}{a.anuncios.length > 1 && <><br />{a.anuncios.map((x) => `${x.titulo}: ${vezes(x.vezes)}`).join(". ")}</>}</span></div>
            <b>{vezes(a.vezes)}</b>
          </div>
        ))}
        {!r.anunciantes.length && <p className={e.mut} style={{ marginTop: 8 }}>Nenhum anúncio passou neste período.</p>}
        <p className={`${e.mut} ${e.peq}`} style={{ marginTop: 12 }}>Soma todas as TVs, desde 30/12/2026. Cada TV manda a conta em até 30 minutos.</p>
      </section>
      <p className={`${e.mut} ${e.peq}`} style={{ marginTop: 16 }}>Conta as aulas iniciadas pelo app, com 5 minutos ou mais. O histórico começa em 29/12/2026.</p>
    </>
  );
}
