import e from "./sistema.module.css";

// Miniatura da TV. Carrega só quando aparece, e não consulta o servidor de novo.
export default function Quadro({ src, titulo, quadro, ...resto }) {
  return <div className={e.quadro}><iframe ref={quadro} title={titulo} src={`/sistema/tv/previa?${src}`} loading="lazy" tabIndex={-1} {...resto} /></div>;
}
