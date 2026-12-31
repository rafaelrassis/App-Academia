import { notFound } from "next/navigation";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerPlanos } from "../../../../../lib/servidor/cobranca.js";
import { listarAcademias } from "../../../../../lib/servidor/equipe.js";
import { listarDominios } from "../../../../../lib/servidor/site.js";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { quando } from "../../treinos/quando";
import Dominios from "./dominios";
import { Abrir, Academia, Senha } from "./academia";
import e from "../../../sistema.module.css";

// UNI-11 e 12, COB-02
export default async function Academias() {
  const conta = await exigirConta(), banco = obterBanco();
  const l = await listarAcademias(banco, conta);
  if (!l) notFound();
  const { planos: todos, regra } = await lerPlanos(banco, conta), planos = todos.map(({ id, nome }) => ({ id, nome }));
  const dominios = await listarDominios(banco, conta);
  return (
    <>
      <div className={`${e.cab} ${e.entre}`}><div><h1>Academias</h1><p>{l.length === 1 ? "1 academia no sistema" : `${l.length} academias no sistema`}</p></div><Abrir planos={planos} dias={regra.dias} /></div>
      <div className={e.pilha}>
        <section className={e.cx}>
          <h2 className={e.sr}>Lista de academias</h2>
          {l.map(({ ultimaAula, ...a }) => <Academia key={a.id} a={a} planos={planos} aula={ultimaAula ? `Última aula ${quando(ultimaAula)}` : "Nenhuma aula ainda"} />)}
        </section>
        {dominios.length > 0 && <Dominios lista={dominios} />}
        <Senha />
      </div>
    </>
  );
}
