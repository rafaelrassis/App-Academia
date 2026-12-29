import Link from "next/link";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { filaDeConferir } from "../../../../../lib/servidor/meses.js";
import { fusoDa } from "../../../../../lib/servidor/noar.js";
import { dataCurta, noFuso } from "../../../../../lib/horario.js";
import { resumoBloco } from "../../../../../lib/treino.js";
import Quadro from "../../../quadro";
import { conferirEProximo } from "../acoes";
import Certo from "./certo";
import e from "../../../sistema.module.css";

export const metadata = { title: "Conferir treinos" };

// PDF-34: um treino por vez, do dia mais próximo para o mais distante.
export default async function Conferir({ searchParams }) {
  const conta = await exigirConta();
  const banco = obterBanco();
  const hoje = noFuso(new Date(), await fusoDa(banco, conta.academiaId)).data;
  const fila = await filaDeConferir(banco, conta, hoje);
  const n = Math.max(0, Math.min(fila.length, Number.parseInt((await searchParams).n, 10) || 0));
  const t = fila[n];
  return (
    <>
      <p style={{ marginBottom: 12 }}><Link className={e.lk} href="/sistema/treinos">Voltar para Treinos</Link></p>
      {!t ? (
        <>
          <div className={e.cab}><h1>{fila.length ? "Fim da sequência" : "Tudo conferido"}</h1><p>{fila.length ? `${fila.length === 1 ? "Falta 1 treino que você pulou" : `Faltam ${fila.length} treinos que você pulou`}.` : "Nenhum treino importado espera conferência."}</p></div>
          <div className={e.lin}>{fila.length > 0 && <Link className={e.pri} href="/sistema/treinos/conferir">Ver os que faltam</Link>}<Link className={e.btn} href="/sistema/calendario">Abrir o calendário</Link></div>
        </>
      ) : (
        <>
          <div className={e.cab}><h1>{t.nome}</h1><p>{n + 1} de {fila.length} para conferir{t.data ? `, ${t.data === hoje ? "é o treino de hoje" : dataCurta(t.data)}` : ", sem dia marcado"}</p></div>
          <div className={e.pilha}>
            <form action={conferirEProximo} className={e.lin}>
              <input type="hidden" name="id" value={t.id} /><input type="hidden" name="n" value={n} />
              <Certo />
              <Link className={e.btn} href={`/sistema/treinos/${t.id}`}>Corrigir</Link>
              <Link className={e.btn} href={`/sistema/treinos/conferir?n=${n + 1}`}>Pular</Link>
            </form>
            <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
              <h2>Como fica na TV</h2>
              <Quadro key={t.id} src={`treino=${t.id}`} titulo={`Como ${t.nome} fica na TV`} />
            </section>
            <section className={e.cx}>
              <h2>O que foi lido</h2>
              {t.blocos.map((b) => (
                <div key={b.id} style={{ marginTop: 14 }}><b>{b.nome}</b> <span className={`${e.mut} ${e.peq}`}>{resumoBloco(b)}</span>
                  {b.exercicios.map((x) => <div key={x.id} className={e.passo}><span>{x.nome}</span><span className={`${e.mut} ${e.peq}`}>{x.prescricao}</span></div>)}
                </div>
              ))}
              {t.pdfTexto && <details style={{ marginTop: 14 }}><summary>Ver o texto do arquivo</summary><pre className={e.texto}>{t.pdfTexto}</pre></details>}
            </section>
          </div>
        </>
      )}
    </>
  );
}
