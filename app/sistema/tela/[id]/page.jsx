import { notFound } from "next/navigation";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { verTV } from "../../../../lib/servidor/tvs.js";
import Atualiza from "../../atualiza";
import e from "../../sistema.module.css";

// CON-16: o que a TV mostra, para ver em outro aparelho. Não conta como TV conectada.
export default async function TelaCheia({ params }) {
  const conta = await exigirConta();
  if (!(await verTV(obterBanco(), conta, (await params).id))) notFound();
  return <main className={e.cheia}><Atualiza segundos={2} /><b>{conta.academia.nome}</b></main>;
}
