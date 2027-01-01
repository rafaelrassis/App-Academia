import { notFound } from "next/navigation";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerPronto } from "../../../../../lib/servidor/pronto.js";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import Marcar from "./marcar";
import e from "../../../sistema.module.css";

const PARTES = [["ligar", "1. Ligar"], ["testar", "2. Testar de verdade"], ["vender", "3. Abrir a venda"], ["depois", "Pode esperar"]];

// VEN-07 e 08
export default async function Pronto() {
  const r = await lerPronto(obterBanco(), await exigirConta());
  if (!r) notFound();
  const fora = (href) => href.startsWith("https://") && { target: "_blank", rel: "noreferrer" };
  return (
    <>
      <div className={e.cab}><h1>Pronto para vender</h1><p>{r.faltam ? (r.faltam === 1 ? "Falta 1 item" : `Faltam ${r.faltam} itens`) : "Tudo certo. Pode vender"}</p></div>
      <div className={e.pilha}>
        {PARTES.map(([parte, nome]) => (
          <section key={parte} className={e.cx}>
            <h2>{nome}</h2>
            {r.itens.filter((i) => i.parte === parte).map((i) => (
              <div key={i.chave} className={e.linha}>
                <div className={e.quem}><b>{i.titulo}</b><span className={`${e.mut} ${e.peq}`}>{i.texto}</span></div>
                <span className={i.feito ? e.ok : parte === "depois" ? e.selo : e.atento}>{i.feito ? "Feito" : "Falta"}</span>
                <div className={e.lin}>
                  {!i.feito && i.href && <a className={e.btn} href={i.href} aria-label={`Abrir: ${i.titulo}`} {...fora(i.href)}>Abrir</a>}
                  {i.mao && <Marcar chave={i.chave} feito={i.feito} titulo={i.titulo} />}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
