import { notFound } from "next/navigation";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { daEquipe } from "../../../../../lib/servidor/cobranca.js";
import { lerLegal } from "../../../../../lib/servidor/legal.js";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import Dados from "./dados";
import e from "../../../sistema.module.css";

// LEG-01 e 02
export default async function Legal() {
  const conta = await exigirConta(), banco = obterBanco();
  if (!(await daEquipe(banco, conta))) notFound();
  const d = await lerLegal(banco);
  return <><div className={e.cab}><h1>Termos e privacidade</h1><p>{d?.noAr ? "No ar" : d ? "Prévia, só a equipe vê" : "Faltam os dados de quem responde"}</p></div><Dados atual={d} /></>;
}
