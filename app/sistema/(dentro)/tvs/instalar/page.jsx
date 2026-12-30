import Link from "next/link";
import { headers } from "next/headers";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { listarTVs } from "../../../../../lib/servidor/tvs.js";
import Passos from "./passos";
import e from "../../../sistema.module.css";

// CON-27
export default async function Instalar() {
  const conta = await exigirConta();
  const tvs = await listarTVs(obterBanco(), conta);
  return (
    <>
      <p><Link className={e.lk} href="/sistema/tvs">Voltar para TVs</Link></p>
      <div className={e.cab}><h1>Preparar a TV</h1><p>Faça uma vez em cada TV. As marcas ficam neste aparelho</p></div>
      <Passos endereco={(await headers()).get("host")} gestao={conta.papel === "GESTAO"} nomes={tvs.map((t) => t.nome)} />
    </>
  );
}
