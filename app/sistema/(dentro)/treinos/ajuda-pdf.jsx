import { lerLink } from "../../../../lib/anuncio.js";
import { SUPORTE } from "../../../../lib/suporte.js";
import e from "../../sistema.module.css";

const PEDIDO = "Olá! Quero liberar a importação de treinos para o meu documento.";

// PDF-20 e 21
export default function AjudaPdf() {
  const link = lerLink(SUPORTE);
  return (
    <div className={e.ajuda}>
      <p><b>Exemplo de arquivo:</b> <a className={e.lk} href="/sistema/exemplo/exemplo-treinos.pdf" target="_blank">ver em PDF</a> ou <a className={e.lk} href="/sistema/exemplo/exemplo-treinos.docx" download>baixar em Word</a> para preencher e salvar como PDF.</p>
      <p><b>Seu documento tem outro formato?</b> Entre em contato com o suporte para liberar a ferramenta para ele.</p>
      {link && <a className={e.btn} href={link.startsWith("https://wa.me/") ? `${link}?text=${encodeURIComponent(PEDIDO)}` : link} target="_blank" rel="noopener noreferrer">Falar com o suporte</a>}
    </div>
  );
}
