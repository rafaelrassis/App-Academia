import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { sair } from "../../acoes";
import { papelDe } from "../../papeis";
import { soEdita } from "../../../../lib/servidor/permissao.js";
import Avisos from "./avisos";
import Perfil from "./perfil";
import Senha from "./senha";
import Rodape from "../../../termos/rodape";
import e from "../../sistema.module.css";

export default async function MinhaConta() {
  const conta = await exigirConta();
  return (
    <>
      <div className={e.cab}><h1>Minha conta</h1></div>
      <Perfil conta={{ nome: conta.nome, cref: conta.cref, foto: conta.foto }} texto={`${papelDe(conta)}, ${conta.academia.nome}`} />
      {!soEdita(conta) && <Avisos gestao={conta.papel === "GESTAO"} minutos={conta.academia.avisoAula} />}
      <Senha email={conta.email} />
      <form action={sair} style={{ marginTop: 20 }}><button className={e.btn}>Sair</button></form>
      <Rodape />
    </>
  );
}
