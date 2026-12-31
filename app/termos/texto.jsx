import { notFound } from "next/navigation";
import { obterBanco } from "../../lib/servidor/banco.js";
import { daEquipe } from "../../lib/servidor/cobranca.js";
import { lerLegal } from "../../lib/servidor/legal.js";
import { contaAtual } from "../../lib/servidor/sessao.js";
import { VERSAO } from "../../lib/legal.js";
import { dataBR } from "../../lib/cobranca.js";
import a from "../t/[codigo]/aluno.module.css";
import t from "./termos.module.css";

// LEG-02 e 03: fora do ar, só a equipe vê a prévia.
export default async function Texto({ titulo, secoes, outro }) {
  const banco = obterBanco(), d = await lerLegal(banco), conta = d?.noAr ? null : await contaAtual();
  if (!d || (!d.noAr && !(conta && (await daEquipe(banco, conta))))) notFound();
  return (
    <main className={`${a.pg} ${t.pg}`} style={{ "--acc": "#ff5c1a" }}>
      {!d.noAr && <p role="status" className={a.bloco}><b>Prévia.</b> Só a equipe vê esta página até você colocar no ar.</p>}
      <h1>{titulo}</h1>
      <p className={a.mut}>Treino na TV. Versão de {dataBR(VERSAO)}. <a href={outro.href}>{outro.nome}</a></p>
      {secoes(d).map(([nome, ...partes]) => (
        <section key={nome}><h2>{nome}</h2>{partes.map((p, i) => (Array.isArray(p) ? <ul key={i}>{p.map((x) => <li key={x}>{x}</li>)}</ul> : <p key={i}>{p}</p>))}</section>
      ))}
    </main>
  );
}
