import { notFound } from "next/navigation";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerPlanos } from "../../../../../lib/servidor/cobranca.js";
import { listarAcademias } from "../../../../../lib/servidor/equipe.js";
import { listarDominios } from "../../../../../lib/servidor/site.js";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { quando } from "../../treinos/quando";
import { dataBR, fimDoTeste } from "../../../../../lib/cobranca.js";
import { endereco } from "../../../../../lib/servidor/correio.js";
import Dominios from "./dominios";
import { Abrir, Academia, Senha } from "./academia";
import e from "../../../sistema.module.css";

// COB-12: a mensagem pronta de cada momento do teste, ou null.
function recadoDe({ nome, situacao: s }) {
  const oi = `Oi! Aqui é do Treino na TV, sobre a ${nome}.`, onde = `${endereco()}/sistema/plano`;
  if (s.tipo === "teste" && !s.espera && s.faltam <= 5) return `${oi} ${fimDoTeste(s.faltam)} (${dataBR(s.ate)}). Como está sendo o uso? Para continuar sem parar, escolha um plano aqui: ${onde}`;
  if (s.tipo === "acabou") return `${oi} O teste grátis acabou em ${dataBR(s.ate)}.${s.pausaEm ? ` O sistema segue funcionando até a pausa, em ${dataBR(s.pausaEm)}.` : ""} Para continuar, escolha um plano aqui: ${onde}`;
  if (s.tipo === "pausada") return `${oi} O sistema está em pausa porque o teste acabou, mas seus treinos e TVs estão guardados. Ele volta na hora quando você escolhe um plano: ${onde}`;
  return null;
}

// UNI-11 e 12, COB-02
export default async function Academias() {
  const conta = await exigirConta(), banco = obterBanco();
  const l = await listarAcademias(banco, conta);
  if (!l) notFound();
  const { planos: todos, regra } = await lerPlanos(banco, conta), planos = todos.map(({ id, nome, reservadoId }) => ({ id, nome, reservadoId }));
  const nomes = l.map(({ id, nome }) => ({ id, nome })), dominios = await listarDominios(banco, conta);
  return (
    <>
      <div className={`${e.cab} ${e.entre}`}><div><h1>Academias</h1><p>{l.length === 1 ? "1 academia no sistema" : `${l.length} academias no sistema`}</p></div><Abrir academias={nomes} planos={planos} dias={regra.dias} diasIndicada={regra.diasIndicada} /></div>
      <div className={e.pilha}>
        <section className={e.cx}>
          <h2 className={e.sr}>Lista de academias</h2>
          {l.map(({ ultimaAula, ...a }) => <Academia key={a.id} a={a} academias={nomes} recado={recadoDe(a)} planos={planos} aula={ultimaAula ? `Última aula ${quando(ultimaAula)}` : "Nenhuma aula ainda"} />)}
        </section>
        {dominios.length > 0 && <Dominios lista={dominios} />}
        <Senha />
      </div>
    </>
  );
}
