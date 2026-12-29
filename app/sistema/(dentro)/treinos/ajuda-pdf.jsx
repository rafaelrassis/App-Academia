import e from "../../sistema.module.css";

// PDF-20 e 21
export default function AjudaPdf() {
  return (
    <div className={e.ajuda}>
      <p><b>Exemplo de arquivo:</b> <a className={e.lk} href="/sistema/exemplo/exemplo-treinos.pdf" target="_blank">ver em PDF</a> ou <a className={e.lk} href="/sistema/exemplo/exemplo-treinos.docx" download>baixar em Word</a> para preencher e salvar como PDF. Se preferir planilha, <a className={e.lk} href="/sistema/exemplo/exemplo-treinos.xlsx" download>baixar em Excel</a>.</p>
      <p><b>Seu documento tem outro formato?</b> Escolha ele mesmo assim. Se o formato for novo, você envia para a nossa equipe, que libera em breve.</p>
    </div>
  );
}
