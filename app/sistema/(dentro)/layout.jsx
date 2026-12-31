import Link from "next/link";
import { exigirConta } from "../../../lib/servidor/sessao.js";
import Marca from "../marca";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { listarAulas } from "../../../lib/servidor/aulas.js";
import { faltaAceitar } from "../../../lib/servidor/legal.js";
import Leia from "../../termos/leia";
import { aceitarTermos } from "../acoes";
import Menu from "./menu";
import Faixa from "./aulas/faixa";
import Cara from "../cara";
import { soEdita } from "../../../lib/servidor/permissao.js";
import { papelDe } from "../papeis";
import e from "../sistema.module.css";

export default async function Dentro({ children }) {
  const conta = await exigirConta();
  const minhas = soEdita(conta) ? [] : (await listarAulas(obterBanco(), conta)).filter((a) => a.minha);
  const falta = await faltaAceitar(obterBanco(), { contaId: conta.id }); // LEG-05
  return (
    <>
      <header className={e.topo}>
        <Menu nome={conta.nome} papel={papelDe(conta)} gestao={conta.papel === "GESTAO"} equipe={conta.equipe} atual={conta.academiaId} unidades={conta.unidades.map((u) => ({ id: u.id, nome: u.nome, papel: papelDe(u) }))} />
        <Link href="/sistema" className={e.marca} aria-label="Treino na TV, início"><Marca /></Link>
        {conta.unidades.length > 1 && <span className={e.onde}>{conta.academia.nome}</span>}
        <Link href="/sistema/conta" className={e.eu} aria-label="Minha conta"><Cara conta={conta} /></Link>
        <Faixa inicial={minhas} agora={Date.now()} />
      </header>
      <main className={e.main}>{falta && <Leia fazer={aceitarTermos} classe={`${e.cx} ${e.leia}`} botao={e.pri} gestao={conta.papel === "GESTAO"} />}{children}</main>
    </>
  );
}
