import { lerEscolha, escolha, PROPAGANDA, RODIZIO } from "../../../lib/anuncio.js";
import e from "../sistema.module.css";

export const Alternar = ({ classe = "", ...p }) => (
  <label className={`${e.op} ${classe}`}><input type="checkbox" {...p} /><span className={e.quem} style={{ flexBasis: 0 }}><b>Alternar com a propaganda</b><span className={`${e.mut} ${e.peq}`}>O treino, um anúncio, o treino de novo. A gestão ajusta os tempos em Propaganda</span></span></label>
);

// PRO-20
export function Revezar({ classe = "", treinos, menos, mais, mudar, disabled }) {
  const outros = treinos.filter((t) => t.id !== menos);
  if (!outros.length) return null;
  return (
    <details className={`${e.revezar} ${classe}`} open={mais.length ? true : undefined}>
      <summary>Revezar com outros treinos{mais.length ? `: ${mais.length + 1} na TV` : ""}</summary>
      <p className={`${e.mut} ${e.peq}`}>Na ordem em que você marcar. Em Programação, a gestão escolhe entre um de cada vez e lado a lado.</p>
      <div className={e.opcoes}>
        {outros.map((t) => {
          const n = mais.indexOf(t.id);
          return <label key={t.id} className={e.op}><input type="checkbox" checked={n >= 0} disabled={disabled || (n < 0 && mais.length >= RODIZIO.treinos - 1)} onChange={(ev) => mudar(ev.target.checked ? [...mais, t.id] : mais.filter((x) => x !== t.id))} /><span className={e.quem} style={{ flexBasis: 0 }}>{t.nome}</span>{n >= 0 && <span className={`${e.mut} ${e.peq}`}>{n + 2}º</span>}</label>;
        })}
      </div>
    </details>
  );
}

// O que a TV mostra: a lista e, com um treino escolhido, revezar com outros (PRO-20) e alternar com a propaganda (ADS-13).
export default function Escolha({ rotulo, treinos, valor, mudar, disabled, semAds }) {
  const { treino, ads, mais } = lerEscolha(valor);
  return (
    <>
      <label className={e.campo}>{rotulo}
        <select className={e.fld} value={treino} disabled={disabled} onChange={(ev) => mudar(escolha(ev.target.value, ads, mais.filter((x) => x !== ev.target.value)))}>
          <option value="">Tela da academia</option>
          {(!semAds || treino === PROPAGANDA) && <option value={PROPAGANDA}>{semAds ? "Propaganda (esta TV não passa)" : "Propaganda"}</option>}
          {treinos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select>
      </label>
      {treino && treino !== PROPAGANDA && <Revezar classe={e.largo} treinos={treinos} menos={treino} mais={mais} disabled={disabled} mudar={(l) => mudar(escolha(treino, ads, l))} />}
      {!semAds && treino && treino !== PROPAGANDA && <Alternar classe={e.largo} checked={ads} disabled={disabled} onChange={(ev) => mudar(escolha(treino, ev.target.checked, mais))} />}
    </>
  );
}
