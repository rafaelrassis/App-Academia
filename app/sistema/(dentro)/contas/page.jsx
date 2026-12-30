import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { listarContas } from "../../../../lib/servidor/contas.js";
import { endereco } from "../../../../lib/servidor/correio.js";
import Cadastro from "./cadastro";
import Convidar from "./convidar";
import Linha from "./linha";
import e from "../../sistema.module.css";

export default async function Contas() {
  const conta = await exigirGestao();
  const todas = (await listarContas(obterBanco(), conta)).map((c) => ({
    id: c.id, nome: c.nome, email: c.email, papel: c.papel, situacao: c.situacao, soEdita: c.soEdita, cref: c.cref, foto: c.foto, eu: c.id === conta.id, equipe: c.equipe,
    data: c.criadaEm.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }),
  }));
  const grupo = (titulo, situacao, vazio) => {
    const l = todas.filter((c) => c.situacao === situacao);
    if (!l.length && !vazio) return null;
    return (
      <section className={e.cx}>
        <h2>{titulo}</h2>
        {l.map((c) => <Linha key={c.id} c={c} />)}
        {!l.length && <p className={e.mut} style={{ marginTop: 8 }}>{vazio}</p>}
      </section>
    );
  };
  return (
    <>
      <div className={`${e.cab} ${e.entre}`}><div><h1>Contas</h1><p>Quem pode entrar e o que cada pessoa pode fazer</p></div><Convidar /></div>
      <div className={e.pilha}>
        {grupo("Pedidos de acesso", "AGUARDANDO", "Nenhum pedido esperando.")}
        {grupo("Contas ativas", "ATIVA")}
        <p className={`${e.mut} ${e.peq}`}>Quem só edita monta treinos e o calendário, mas não envia para a TV nem dá aula.</p>
        {grupo("Desativadas", "DESATIVADA")}
        {grupo("Pedidos recusados", "RECUSADA")}
        <Cadastro link={`${endereco()}/sistema/criar-conta?a=${conta.academia.publico}`} />
      </div>
    </>
  );
}
