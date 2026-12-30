import { obterBanco } from "../../../../lib/servidor/banco.js";
import { lerMensalidades } from "../../../../lib/servidor/mensalidades.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { reais } from "../../../../lib/cobranca.js";
import ContaMP from "../contamp";
import { guardarConta } from "./acoes";
import { Alunos, Cobrancas, Pix, Plano } from "./partes";
import e from "../../sistema.module.css";

// Spec 22
export default async function Mensalidades() {
  const conta = await exigirGestao(), r = await lerMensalidades(obterBanco(), conta), academia = conta.academia.nome;
  const de = (s) => r.cobrancas.filter((c) => c.situacao === s);
  return (
    <>
      <div className={`${e.cab} ${e.entre}`}><div><h1>Mensalidades</h1><p>{reais(r.recebido)} recebidos neste mês. {r.atrasado ? `${reais(r.atrasado)} em atraso` : "Nada em atraso"}{r.aberto ? ` e ${reais(r.aberto)} a vencer` : ""}</p></div><Plano /></div>
      <div className={e.pilha}>
        {de("atrasada").length > 0 && <Cobrancas titulo="Em atraso" lista={de("atrasada")} academia={academia} />}
        <Cobrancas titulo="A vencer" lista={de("aberta")} academia={academia} vazio="Nenhuma cobrança a vencer. A do mês aparece sozinha para quem tem plano." />
        <Alunos alunos={r.alunos} planos={r.planos} />
        <section className={e.cx}><h2>Planos</h2>{r.planos.map((p) => <div key={p.id} className={e.linha}><div className={e.quem}><b>{p.nome}, {reais(p.centavos)} por mês</b><span className={`${e.mut} ${e.peq}`}>{p.alunos ? `${p.alunos} ${p.alunos === 1 ? "aluno" : "alunos"}` : "Nenhum aluno"}</span></div><Plano plano={p} /></div>)}{!r.planos.length && <p className={e.mut} style={{ marginTop: 8 }}>Nenhum plano ainda.</p>}</section>
        {de("paga").length > 0 && <Cobrancas titulo="Pagas nos últimos 60 dias" lista={de("paga").sort((a, b) => b.pagaNo.localeCompare(a.pagaNo))} academia={academia} />}
        <Pix atual={r.pix} />
        <ContaMP conta={r.mp} cofre={r.cofre} guardar={guardarConta} quem="da academia" />
        <p className={`${e.mut} ${e.peq}`}>Atraso só avisa. A ficha do aluno nunca é bloqueada.</p>
      </div>
    </>
  );
}
