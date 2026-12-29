import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { listarExercicios } from "../../../../lib/servidor/fotos.js";
import Exercicios from "./lista";
import e from "../../sistema.module.css";

export default async function Pagina() {
  const conta = await exigirConta();
  return (
    <>
      <div className={e.cab}><h1>Exercícios</h1><p>A foto ou o GIF que a TV mostra em cada exercício</p></div>
      <Exercicios lista={await listarExercicios(obterBanco(), conta)} />
    </>
  );
}
