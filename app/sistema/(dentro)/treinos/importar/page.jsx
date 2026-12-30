import Link from "next/link";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { diasOcupados, lerParaRepetir, listarImportacoes } from "../../../../../lib/servidor/meses.js";
import { feriadosMarcados } from "../../../../../lib/servidor/calendario.js";
import { listarDocumentos } from "../../../../../lib/servidor/documentos.js";
import { casaDa } from "../../../../../lib/servidor/noar.js";
import { listarModalidades } from "../../../../../lib/servidor/treinos.js";
import { noFuso, texto } from "../../../../../lib/horario.js";
import { quando } from "../quando";
import Desfazer from "./desfazer";
import Importar from "./importar";
import e from "../../../sistema.module.css";

export default async function Pagina({ searchParams }) {
  const { de } = await searchParams;
  const conta = await exigirConta();
  const banco = obterBanco();
  const casa = await casaDa(banco, conta.academiaId);
  const hoje = noFuso(new Date(), casa.fuso).data;
  const [reuso, docs, ocupados, feitas, modalidades, tvs, feriados] = await Promise.all([
    de ? lerParaRepetir(banco, conta, de) : null,
    listarDocumentos(banco, conta), diasOcupados(banco, conta, hoje), listarImportacoes(banco, conta), listarModalidades(banco, conta),
    conta.papel === "GESTAO" ? banco.tV.findMany({ where: { academiaId: conta.academiaId }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }) : [],
    feriadosMarcados(banco, conta, hoje),
  ]);
  const abertos = (casa.funcionamento ?? []).filter(Boolean);
  const horario = abertos.length ? [Math.min(...abertos.map((d) => d.ini)), Math.max(...abertos.map((d) => d.fim))].map(texto) : ["06:00", "22:00"];
  return (
    <>
      <p style={{ marginBottom: 12 }}><Link className={e.lk} href="/sistema/treinos">Voltar para Treinos</Link></p>
      <div className={e.cab}><h1>Importar meses</h1><p>Um PDF ou uma planilha com vários dias vira um treino para cada dia</p></div>
      <div className={e.pilha}>
        <Importar key={reuso ? de : ""} reuso={reuso} hoje={hoje} ocupados={ocupados} tvs={tvs} modalidades={modalidades} horario={horario} feriados={feriados} />
        {docs.length > 0 && (
          <section className={e.cx}>
            <h2>Documentos enviados</h2>
            {docs.map((d) => (
              <div key={d.id} className={e.linha}>
                <div className={e.quem}><b>{d.arquivo}</b><span className={`${e.mut} ${e.peq}`}>{d.liberadoEm ? "Formato liberado. Escolha o arquivo de novo para importar" : `A equipe vai liberar em breve. Enviado por ${d.por.nome} ${quando(d.em)}`}</span></div>
                <span className={d.liberadoEm ? e.ok : e.atento}>{d.liberadoEm ? "Liberado" : "Em análise"}</span>
              </div>
            ))}
          </section>
        )}
        {feitas.length > 0 && (
          <section className={e.cx}>
            <h2>Importações feitas</h2>
            {feitas.map((i) => (
              <div key={i.id} className={e.linha}>
                <div className={e.quem}><b>{i.arquivo}</b><span className={`${e.mut} ${e.peq}`}>{i.treinos} {i.treinos === 1 ? "treino" : "treinos"}, por {i.por} {quando(i.em)}</span></div>
                <Link className={e.btn} href={`/sistema/treinos/importar?de=${i.id}`} aria-label={`Usar de novo ${i.arquivo}`}>Usar de novo</Link>
                {i.pode && <Desfazer id={i.id} arquivo={i.arquivo} treinos={i.treinos} />}
              </div>
            ))}
          </section>
        )}
      </div>
    </>
  );
}
