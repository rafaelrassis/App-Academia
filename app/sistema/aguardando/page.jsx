import { temEmail } from "../../../lib/servidor/correio.js";
import { redirect } from "next/navigation";
import { contaAtual } from "../../../lib/servidor/sessao.js";
import { sair } from "../acoes";
import Marca from "../marca";
import e from "../sistema.module.css";

export default async function Aguardando() {
  const conta = await contaAtual();
  if (!conta) redirect("/sistema/entrar");
  if (conta.situacao === "ATIVA") redirect("/sistema");
  return (
    <main className={e.main}>
      <div className={e.pilha}>
        <Marca />
        <h1>Seu pedido está com a gestão</h1>
        <p className={e.mut}>{temEmail() ? "Avisaremos por e-mail quando houver uma resposta." : "Fale com a gestão. Depois da aprovação, é só atualizar esta página."}</p>
        <form action={sair}><button className={e.btn}>Sair</button></form>
      </div>
    </main>
  );
}
