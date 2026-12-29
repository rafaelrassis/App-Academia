import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import Cadastro from "./cadastro";
import e from "../../sistema.module.css";

export default async function Equipamentos() {
  const { academia } = await exigirGestao();
  return (
    <>
      <div className={e.cab}><h1>Equipamentos</h1><p>Opcional. Avisa o professor quando faltar equipamento para a aula</p></div>
      <Cadastro inicial={academia.equipamentos ?? {}} />
    </>
  );
}
