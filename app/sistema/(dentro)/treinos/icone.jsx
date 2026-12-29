const DESENHO = {
  cima: "M6 15l6-6 6 6", baixo: "M6 9l6 6 6-6", tirar: "M6 6l12 12M18 6L6 18",
  cadeado: "M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3", aberto: "M5 11h14v9H5zM8 11V8a4 4 0 0 1 7.5-2",
};
export default function Icone({ nome }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={DESENHO[nome]} />
    </svg>
  );
}
