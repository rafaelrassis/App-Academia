import { redirect } from "next/navigation";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { lerCobranca } from "../../../lib/servidor/cobranca.js";
import { contaAtual, pausada } from "../../../lib/servidor/sessao.js";
import { dataBR } from "../../../lib/cobranca.js";
import Contratar from "../(dentro)/plano/contratar";
import { sair } from "../acoes";
import Marca from "../marca";
import Unidades from "./unidades";
import e from "../sistema.module.css";

// COB-14
export default async function Pausada() {
  const conta = await contaAtual();
  if (!conta) redirect("/sistema/entrar");
  if (conta.situacao !== "ATIVA" || !(await pausada(conta))) redirect("/sistema");
  const gestao = conta.papel === "GESTAO", c = gestao ? await lerCobranca(obterBanco(), conta) : null;
  const outras = conta.unidades.filter((u) => u.id !== conta.academiaId).map(({ id, nome }) => ({ id, nome }));
  return (
    <main className={e.main}>
      <div className={e.pilha}>
        <Marca />
        <div><h1>{conta.academia.nome} está em pausa</h1><p className={e.mut}>O teste grátis acabou em {dataBR(conta.academia.testeAte)}. Treinos, TVs e contas estão guardados. {gestao ? "Escolha um plano para continuar." : "Fale com a gestão da academia para voltar a usar."}</p></div>
        {gestao && <Contratar planos={c.planos} situacao={c.situacao} />}
        {outras.length > 0 && <Unidades lista={outras} />}
        <form action={sair}><button className={e.btn}>Sair</button></form>
      </div>
    </main>
  );
}
