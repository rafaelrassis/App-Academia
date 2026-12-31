import Marca from "../marca";
import Quadro from "../quadro";
import Rodape from "../../termos/rodape";
import e from "../sistema.module.css";

export default async function Fora({ children }) {
  return (
    <main className={e.fora}>
      <div className={e.esq}>
        <div className={e.cartao}>
          <Marca />
          {children}
          <Rodape />
        </div>
      </div>
      <div className={e.dir}><p>O treino da aula na TV, controlado pelo professor.</p><Quadro src="modelo=1" titulo="Exemplo de treino na TV" /></div>
    </main>
  );
}
