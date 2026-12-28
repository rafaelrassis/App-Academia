import Marca from "../marca";
import e from "../sistema.module.css";

export default function Fora({ children }) {
  return (
    <main className={e.fora}>
      <div className={e.esq}>
        <div className={e.cartao}>
          <Marca />
          {children}
        </div>
      </div>
      <div className={e.dir}><p>O treino da aula na TV, controlado pelo professor.</p></div>
    </main>
  );
}
