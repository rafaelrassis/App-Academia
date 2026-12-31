import t from "./termos.module.css";

// LEG-04
export default function Aceite({ classe, aluno = false }) {
  return (
    <label className={`${classe} ${t.aceite}`}>
      <input type="checkbox" name="aceita" value="sim" required />
      <span>Li e aceito os <a href="/termos" target="_blank">termos de uso</a> e a <a href="/privacidade" target="_blank">política de privacidade</a>.{aluno && " Se tenho menos de 18 anos, meu responsável também leu e concorda."}</span>
    </label>
  );
}
