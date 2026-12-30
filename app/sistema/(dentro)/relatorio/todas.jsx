import Link from "next/link";
import { dataCurta } from "../../../../lib/horario.js";
import { PERIODOS } from "../../../../lib/servidor/relatorio.js";
import { naTela, tempo, vezes } from "./textos.js";
import e from "../../sistema.module.css";

const aulas = (n) => (n === 1 ? "1 aula" : `${n} aulas`);

// REL-10
export default function Todas({ r }) {
  const lista = (titulo, l, texto, valor, vazio) => (
    <section className={e.cx}>
      <h2>{titulo}</h2>
      {l.map((x, i) => <div key={i} className={e.linha}><div className={e.quem}><b>{x.nome}</b><span className={`${e.mut} ${e.peq}`}>{texto(x)}{x.onde?.length > 0 && <><br />{x.onde.join(", ")}</>}</span></div><b>{valor(x)}</b></div>)}
      {!l.length && <p className={e.mut} style={{ marginTop: 8 }}>{vazio}</p>}
    </section>
  );
  return (
    <>
      <div className={e.cab}><h1>Todas as unidades</h1><p>Aulas e anúncios de {dataCurta(r.de).toLowerCase()} até hoje</p></div>
      <p style={{ marginBottom: 12 }}><Link className={e.lk} href={`/sistema/relatorio?dias=${r.dias}`}>Ver só esta unidade</Link></p>
      <nav className={e.lin} aria-label="Período" style={{ marginBottom: 20 }}>
        {PERIODOS.map((n) => <Link key={n} className={n === r.dias ? e.pri : e.btn} href={`/sistema/relatorio?todas=1&dias=${n}`} aria-current={n === r.dias ? "page" : undefined}>{n} dias</Link>)}
      </nav>
      <div className={e.pilha}>
        <section className={e.cx}><h2>{aulas(r.aulas)}, {tempo(r.minutos)}</h2><p className={e.mut}>Soma das {r.unidades.length} unidades em que você é gestão.</p></section>
        {lista("Por unidade", r.unidades, (x) => `${tempo(x.minutos)} de aula, anúncios ${x.vezes ? `${vezes(x.vezes)} na tela` : "não passaram"}`, (x) => aulas(x.aulas))}
        {lista("Por professor", r.professores, (x) => tempo(x.minutos), (x) => aulas(x.aulas), "Nenhuma aula neste período.")}
        {lista("Anunciantes", r.anunciantes, (x) => `${naTela(x.segundos)} na tela`, (x) => vezes(x.vezes), "Nenhum anúncio passou neste período.")}
        <p className={`${e.mut} ${e.peq}`}>Para mandar um comprovante, abra o relatório da unidade.</p>
      </div>
    </>
  );
}
