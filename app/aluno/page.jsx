import Link from "next/link";
import { lerArea } from "../../lib/servidor/area.js";
import { obterBanco } from "../../lib/servidor/banco.js";
import { faltaAceitar } from "../../lib/servidor/legal.js";
import { exigirAluno } from "../../lib/servidor/sessaodoaluno.js";
import { MEDIDAS, mostraPeso } from "../../lib/aluno.js";
import { hexDa } from "../../lib/aparencia.js";
import { dataBR, reais } from "../../lib/cobranca.js";
import { GraficosDeMedidas } from "../sistema/(dentro)/alunos/evolucao";
import Grafico from "../sistema/grafico";
import Treino from "../t/[codigo]/treino";
import Leia from "../termos/leia";
import Rodape from "../termos/rodape";
import { aceitarTermos, sair } from "./acoes";
import Autorizar from "./autorizar";
import a from "../t/[codigo]/aluno.module.css";

export const metadata = { title: "Área do aluno", robots: { index: false } };
const ABAS = [["ficha", "Ficha"], ["historico", "Histórico"], ["medidas", "Medidas"], ["mensalidades", "Mensalidades"]];

// Spec 23
export default async function Area({ searchParams }) {
  const aluno = await exigirAluno(), falta = await faltaAceitar(obterBanco(), { alunoId: aluno.id }), { ver } = await searchParams, r = await lerArea(obterBanco(), aluno), aba = ABAS.some(([k]) => k === ver) ? ver : "ficha";
  const meses = Object.entries(r.feitos.reduce((m, f) => { (m[f.dia.slice(0, 7)] ??= []).push(f); return m; }, {}));
  return (
    <main className={a.pg} style={{ "--acc": hexDa(aluno.academia.cor) }}>
      <div className={a.topo}><p className={a.mut}>{aluno.academia.nome}, {aluno.nome.split(" ")[0]}</p><form action={sair}><button className={a.zerar}>Sair</button></form></div>
      {falta && <Leia fazer={aceitarTermos} classe={a.bloco} botao={a.pri} />}
      <nav className={`${a.abas} ${a.todas}`} aria-label="Área do aluno">{ABAS.map(([k, n]) => <Link key={k} href={k === "ficha" ? "/aluno" : `/aluno?ver=${k}`} aria-current={aba === k ? "page" : undefined}>{n}</Link>)}</nav>
      {aba === "ficha" && (r.ficha?.treinos.length
        ? <Treino academia="Sua ficha" treinos={r.ficha.treinos} publico={aluno.publico} cargas={r.ficha.cargas} feitosHoje={r.ficha.feitos} rodape="As marcas de feito ficam só neste celular. As cargas ficam guardadas, e o seu professor vê." limpar />
        : <><h1>Sua ficha ainda está vazia</h1><p className={a.mut}>Quando o professor puser um treino, ele aparece aqui.</p></>)}
      {aba === "historico" && (
        <>
          <h1>Histórico</h1>
          {r.evolucao.some((x) => x.pontos.length > 1) && <section className={a.bloco}><h2>Evolução das cargas</h2>{r.evolucao.filter((x) => x.pontos.length > 1).map((x) => <div key={x.nome}><h3>{x.nome}</h3><Grafico nome={x.nome} pontos={x.pontos} /></div>)}</section>}
          {meses.map(([m, l]) => <section key={m} className={a.bloco}><h2>{m.slice(5)}/{m.slice(0, 4)}</h2><p className={a.mut}>{l.length === 1 ? "1 treino" : `${l.length} treinos`}</p>{l.map((f, i) => <div key={i} className={a.par}><b>{f.nome}</b><span className={a.mut}>{dataBR(f.dia)}</span></div>)}</section>)}
          {!r.feitos.length && <p className={a.mut}>Nenhum treino guardado ainda. No fim da ficha, toque em Terminei o treino.</p>}
        </>
      )}
      {aba === "medidas" && (
        <>
          <h1>Medidas</h1>
          {r.medidas.length > 0 && <section className={a.bloco}><GraficosDeMedidas medidas={r.medidas} />{r.medidas.map((m) => <div key={m.dia} className={a.par}><span>{Object.entries(MEDIDAS).filter(([k]) => m[k] != null).map(([k, x]) => `${x.nome} ${mostraPeso(m[k])} ${x.un}`).join(", ")}</span><span className={a.mut}>{dataBR(m.dia)}</span></div>)}</section>}
          {r.autorizou && !r.medidas.length && <p className={a.mut}>Nada anotado ainda. Peça para o professor na próxima avaliação.</p>}
          <Autorizar sim={r.autorizou} academia={aluno.academia.nome} />
        </>
      )}
      {aba === "mensalidades" && (
        <>
          <h1>Mensalidades</h1>
          {r.parcelas.length > 0 && <section className={a.bloco}>{r.parcelas.map((p) => <div key={p.id} className={a.par}><div><b>{p.titulo}</b><br /><span className={a.mut}>{reais(p.centavos)}. {p.paga ? "Paga" : `${p.atrasada ? "Venceu" : "Vence"} em ${dataBR(p.venceEm)}`}</span></div>{!p.paga && <a className={a.pri} href={`/m/${p.id}`} aria-label={`Pagar: ${p.titulo}`}>Pagar</a>}</div>)}</section>}
          {!r.parcelas.length && <p className={a.mut}>Nenhuma mensalidade por aqui.</p>}
        </>
      )}
      <Rodape><a href="/aluno/dados" download>Baixar meus dados</a></Rodape>
    </main>
  );
}
