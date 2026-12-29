import { lerEscolha, escolha, PROPAGANDA, TREINO_NA_TELA } from "../../../lib/anuncio.js";
import e from "../sistema.module.css";

export const Alternar = ({ classe = "", ...p }) => (
  <label className={`${e.op} ${classe}`}><input type="checkbox" {...p} /><span className={e.quem} style={{ flexBasis: 0 }}><b>Alternar com a propaganda</b><span className={`${e.mut} ${e.peq}`}>{TREINO_NA_TELA} segundos de treino, um anúncio, e assim por diante</span></span></label>
);

// O que a TV mostra: a lista e, com um treino escolhido, a opção de alternar (ADS-13).
export default function Escolha({ rotulo, treinos, valor, mudar, disabled }) {
  const { treino, ads } = lerEscolha(valor);
  return (
    <>
      <label className={e.campo}>{rotulo}
        <select className={e.fld} value={treino} disabled={disabled} onChange={(ev) => mudar(escolha(ev.target.value, ads))}>
          <option value="">Tela da academia</option>
          <option value={PROPAGANDA}>Propaganda</option>
          {treinos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select>
      </label>
      {treino && treino !== PROPAGANDA && <Alternar classe={e.largo} checked={ads} disabled={disabled} onChange={(ev) => mudar(escolha(treino, ev.target.checked))} />}
    </>
  );
}
