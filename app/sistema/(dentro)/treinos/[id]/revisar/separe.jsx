import { ALUNOS_MAX, QUANTOS_MAX } from "../../../../../../lib/equipamento.js";
import IconeEquip from "../../equip";
import e from "../../../../sistema.module.css";

// EQP-06 a 10 e 13. Só a equipe vê.
export default function Separe({ lista, alunos, mudarAlunos, ajustar }) {
  const { itens, livres, duvida } = lista;
  return (
    <section className={e.cx}>
      <h2>Separe para a aula</h2>
      <p className={`${e.mut} ${e.peq}`}>{itens.length ? "Só a equipe vê esta lista. Ela não vai para a TV." : duvida.length ? "Confira os exercícios abaixo." : "Nenhum equipamento para separar neste treino."}</p>
      {itens.length > 0 && (
        <label className={e.campo} style={{ margin: "12px 0 4px" }}>Alunos ao mesmo tempo
          <select className={e.fld} value={alunos} onChange={(ev) => mudarAlunos(Number(ev.target.value))}>
            <option value={0}>Sem quantidade específica</option>
            {Array.from({ length: ALUNOS_MAX }, (_, n) => <option key={n} value={n + 1}>{n + 1} {n ? "alunos" : "aluno"}</option>)}
          </select>
        </label>
      )}
      {alunos > 0 && itens.length > 0 && <p className={`${e.mut} ${e.peq}`}>Um por aluno. Em estações, a turma se divide. Se houver revezamento, diminua.</p>}
      {itens.map((i) => (
        <div key={i.k} className={e.separa}>
          <IconeEquip k={i.k} />
          <div className={e.quem} style={{ flexBasis: 0 }}>
            <b>{i.nome}</b><span className={`${e.mut} ${e.peq}`}>{i.exercicios.join(", ")}</span>
            {i.falta && <span className={e.alerta} style={{ display: "block" }}>{i.falta}</span>}
          </div>
          {alunos > 0 && (
            <div className={e.setas}>
              <button type="button" className={e.ico} aria-label={`Diminuir ${i.nome}`} disabled={!i.n} onClick={() => ajustar(i.k, i.n - 1)}>−</button>
              <output aria-label={i.texto}>{i.n}</output>
              <button type="button" className={e.ico} aria-label={`Aumentar ${i.nome}`} disabled={i.n >= QUANTOS_MAX} onClick={() => ajustar(i.k, i.n + 1)}>+</button>
            </div>
          )}
        </div>
      ))}
      {[["Deixe livre no salão", livres], ["Confira o que estes usam", duvida]].map(([t, l]) => l.length > 0 && <div key={t} style={{ marginTop: 12 }}><b>{t}</b><p className={`${e.mut} ${e.peq}`}>{l.join(", ")}</p></div>)}
    </section>
  );
}
