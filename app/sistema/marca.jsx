import e from "./sistema.module.css";

export default function Marca() {
  return (
    <span className={e.marca}>
      <i>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#0c0d10" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M8.4 10.2 7.2 6.1C6.8 4.5 7.8 3.2 9.4 3.2h5.2c1.6 0 2.6 1.3 2.2 2.9l-1.2 4.1" />
          <path d="M12 9.4a6.1 6.1 0 0 0-4.4 10.3c.4.5 1 .8 1.7.8h5.4c.7 0 1.3-.3 1.7-.8A6.1 6.1 0 0 0 12 9.4z" fill="#0c0d10" />
        </svg>
      </i>
      Treino na TV
    </span>
  );
}
