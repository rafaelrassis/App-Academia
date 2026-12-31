import { notFound } from "next/navigation";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerNotas } from "../../../../../lib/servidor/nota.js";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import Config from "./config";
import e from "../../../sistema.module.css";

// NOT-01
export default async function NotaFiscal() {
  const r = await lerNotas(obterBanco(), await exigirConta());
  if (!r) notFound();
  const c = r.config;
  return <><div className={e.cab}><h1>Nota fiscal</h1><p>{!c ? "Desligada" : !c.producao ? "Em teste, sem valor fiscal" : c.automatica ? "Ligada, sai sozinha depois do pagamento" : "Ligada, você emite uma por uma"}</p></div><Config atual={c} cofre={r.cofre} /></>;
}
