import { notFound } from "next/navigation";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { filaDaEquipe } from "../../../../lib/servidor/documentos.js";
import { quando } from "../treinos/quando";
import Liberar from "./liberar";
import e from "../../sistema.module.css";

const tamanho = (n) => (n < 100_000 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1e6).toFixed(1).replace(".", ",")} MB`);

// PDF-23
export default async function Equipe() {
  const fila = await filaDaEquipe(obterBanco(), await exigirConta());
  if (!fila) notFound();
  return (
    <>
      <div className={e.cab}><h1>Formatos novos</h1><p>Documentos que as academias enviaram porque o sistema não leu</p></div>
      <section className={e.cx}>
        <h2 className={e.sr}>Documentos</h2>
        {fila.map((d) => (
          <div key={d.id} className={e.linha}>
            <div className={e.quem}><b>{d.arquivo}</b><span className={`${e.mut} ${e.peq}`}>{d.academia.nome}, {tamanho(d.tamanho)}<br />{d.por.nome} ({d.por.email}), {quando(d.em)}</span></div>
            {d.liberadoEm ? <span className={e.ok}>Liberado {quando(d.liberadoEm)}</span> : <div className={e.lin}><a className={e.btn} href={`/sistema/documento/${d.id}`} aria-label={`Baixar: ${d.arquivo}`}>Baixar</a><Liberar id={d.id} arquivo={d.arquivo} /></div>}
          </div>
        ))}
        {!fila.length && <p className={e.mut}>Nenhum documento enviado.</p>}
      </section>
    </>
  );
}
