import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { sair } from "../../acoes";
import { iniciais, PAPEL } from "../../papeis";
import Senha from "./senha";
import e from "../../sistema.module.css";

export default async function MinhaConta() {
  const conta = await exigirConta();
  return (
    <>
      <div className={e.cab}><h1>Minha conta</h1></div>
      <section className={`${e.cx} ${e.pilha} ${e.estreita}`}>
        <div className={e.lin}>
          <span className={e.ini}>{iniciais(conta.nome)}</span>
          <div className={e.quem}><b>{conta.nome}</b><span className={`${e.mut} ${e.peq}`}>{PAPEL[conta.papel]}, {conta.academia.nome}</span></div>
        </div>
        <form action={sair}><button className={e.btn}>Sair</button></form>
      </section>
      <Senha email={conta.email} />
    </>
  );
}
