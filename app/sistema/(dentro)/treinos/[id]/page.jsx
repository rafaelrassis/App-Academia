import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerTreino, listarModalidades } from "../../../../../lib/servidor/treinos.js";
import { ondeEsta } from "../../../../../lib/servidor/envios.js";
import { limparBlocos } from "../../../../../lib/treino.js";
import { quandoMudou } from "../quando";
import { conferir, recuperar } from "../acoes";
import { sugestoes } from "../../../../../lib/exercicios.js";
import { listarExercicios, lerFotos } from "../../../../../lib/servidor/fotos.js";
import { soEdita } from "../../../../../lib/servidor/permissao.js";
import Copiar from "./copiar";
import Editor from "./editor";
import e from "../../../sistema.module.css";

export default async function EditarTreino({ params, searchParams }) {
  const conta = await exigirConta();
  const banco = obterBanco();
  const t = await lerTreino(banco, conta, (await params).id);
  if (!t) notFound();
  if (t.arquivadoEm) {
    return (
      <>
        <div className={e.cab}><h1>{t.nome.trim() || "Sem nome"}</h1><p>Este treino está arquivado.</p></div>
        <form action={recuperar}><input type="hidden" name="id" value={t.id} /><button className={e.pri}>Recuperar</button></form>
      </>
    );
  }
  const outras = conta.unidades.filter((u) => u.id !== conta.academiaId).map(({ id, nome }) => ({ id, nome })); // UNI-10
  return (
    <>
    <Editor
      validar={(await searchParams).falta === "1"}
      pdf={t.pdfResumo && (
        <section className={e.conflito}>
          <div className={e.entre}>
            <div className={e.quem}><h2>Confira antes de enviar</h2><p className={`${e.mut} ${e.peq}`}>{t.pdfResumo}</p></div>
            <form action={conferir}><input type="hidden" name="id" value={t.id} /><button className={e.btn}>Já conferi</button></form>
          </div>
          <p><Link className={e.lk} href="/sistema/treinos/conferir">Conferir em sequência</Link></p>
          <details><summary>Ver o texto do arquivo</summary><pre className={e.texto}>{t.pdfTexto}</pre></details>
        </section>
      )}
      key={t.id}
      fotosIniciais={await lerFotos(banco, conta.academiaId)}
      contaId={conta.id}
      envia={!soEdita(conta)}
      gestao={conta.papel === "GESTAO"}
      inicial={{ id: t.id, versao: t.versao, nome: t.nome, modalidade: t.modalidade, blocos: limparBlocos(t.blocos) }}
      mudouInicial={quandoMudou(t.mudadoPor.nome, t.mudadoEm)}
      enviado={t.envioAtual && { nome: t.envioAtual.nome, modalidade: t.envioAtual.modalidade, blocos: limparBlocos(t.envioAtual.blocos) }}
      tvs={((await ondeEsta(banco, conta)).get(t.id) ?? []).filter((v) => !v.aula).map((v) => v.nome)}
      exercicios={sugestoes((await listarExercicios(banco, conta)).sort((a, b) => b.treinos - a.treinos).map((x) => x.nome))}
      modalidades={await listarModalidades(banco, conta)}
    />
    {outras.length > 0 && <Copiar id={t.id} unidades={outras} />}
    </>
  );
}
