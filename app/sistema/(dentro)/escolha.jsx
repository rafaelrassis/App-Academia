import { lerEscolha, escolha, PROPAGANDA } from "../../../lib/anuncio.js";
import e from "../sistema.module.css";

export const Alternar = ({ classe = "", ...p }) => (
  <label className={`${e.op} ${classe}`}><input type="checkbox" {...p} /><span className={e.quem} style={{ flexBasis: 0 }}><b>Alternar com a propaganda</b><span className={`${e.mut} ${e.peq}`}>O treino, um anúncio, o treino de novo. A gestão ajusta os tempos em Propaganda</span></span></label>
);

// O que a TV mostra: a lista e, com um treino escolhido, a opção de alternar (ADS-13).
export default function Escolha({ rotulo, treinos, valor, mudar, disabled, semAds }) {
  const { treino, ads } = lerEscolha(valor);
  return (
    <>
      <label className={e.campo}>{rotulo}
        <select className={e.fld} value={treino} disabled={disabled} onChange={(ev) => mudar(escolha(ev.target.value, ads))}>
          <option value="">Tela da academia</option>
          {(!semAds || treino === PROPAGANDA) && <option value={PROPAGANDA}>{semAds ? "Propaganda (esta TV não passa)" : "Propaganda"}</option>}
          {treinos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select>
      </label>
      {!semAds && treino && treino !== PROPAGANDA && <Alternar classe={e.largo} checked={ads} disabled={disabled} onChange={(ev) => mudar(escolha(treino, ev.target.checked))} />}
    </>
  );
}
