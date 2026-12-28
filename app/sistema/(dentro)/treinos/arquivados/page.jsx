import Link from "next/link";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { listarTreinos } from "../../../../../lib/servidor/treinos.js";
import { contarBlocos } from "../../../../../lib/treino.js";
import { recuperar } from "../acoes";
import e from "../../../sistema.module.css";

export default async function Arquivados() {
  const conta = await exigirConta();
  const treinos = await listarTreinos(obterBanco(), conta, { arquivados: true });
  return (
    <>
      <div className={e.cab}><h1>Arquivados</h1><p>Treinos fora da lista. Ao recuperar, voltam iguais.</p></div>
      <section className={e.cx}>
        <h2 className={e.sr}>Treinos arquivados</h2>
        {treinos.map((t) => (
          <form key={t.id} action={recuperar} className={e.linha}>
            <input type="hidden" name="id" value={t.id} />
            <div className={e.quem}><b>{t.nome.trim() || "Sem nome"}</b><span className={`${e.mut} ${e.peq}`}>{t.modalidade}, {contarBlocos(t.blocos.length)}</span></div>
            <button className={e.btn}>Recuperar</button>
          </form>
        ))}
        {!treinos.length && <p className={e.mut}>Nenhum treino arquivado.</p>}
      </section>
      <p style={{ marginTop: 16 }}><Link className={e.lk} href="/sistema/treinos">Voltar para Treinos</Link></p>
    </>
  );
}
