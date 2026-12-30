import Link from "next/link";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { listarInteressados } from "../../../../lib/servidor/interessados.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { lerSite } from "../../../../lib/servidor/site.js";
import Pessoa from "./pessoa";
import e from "../../sistema.module.css";

// SIT-08
export default async function Interessados() {
  const conta = await exigirGestao(), banco = obterBanco();
  const [l, site] = await Promise.all([listarInteressados(banco, conta), lerSite(banco, conta)]);
  const novos = l.filter((i) => !i.respondidoEm), velhos = l.filter((i) => i.respondidoEm), aberto = site?.noAr && site.interesse;
  const quando = (d) => d.toLocaleString("pt-BR", { timeZone: conta.academia.fuso, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const linha = (i) => <Pessoa key={i.id} academia={conta.academia.nome} p={{ id: i.id, nome: i.nome, telefone: i.telefone, mensagem: i.mensagem, quando: quando(i.criadoEm), respondido: !!i.respondidoEm }} />;
  return (
    <>
      <div className={e.cab}><h1>Interessados</h1><p>Quem pediu contato pelo site da academia</p></div>
      <div className={e.pilha}>
        {!aberto && <section className={`${e.conflito} ${e.entre}`}><div className={e.quem}><b>O formulário está desligado</b><span className={e.peq}>{site?.noAr ? "Ligue Quero treinar aqui no site." : "Coloque o site no ar com Quero treinar aqui ligado."}</span></div><Link className={e.btn} href="/sistema/site">Abrir Site da academia</Link></section>}
        <section className={e.cx}><h2>Esperando resposta</h2>{novos.map(linha)}{!novos.length && <p className={e.mut} style={{ marginTop: 8 }}>Nenhum pedido esperando.</p>}</section>
        {velhos.length > 0 && <section className={e.cx}><h2>Respondidos</h2>{velhos.map(linha)}<p className={`${e.mut} ${e.peq}`} style={{ marginTop: 12 }}>Some sozinho depois de 180 dias.</p></section>}
      </div>
    </>
  );
}
