// Documento de formato novo (PDF-22).
export const LIMITE_DOC = { bytes: 3_500_000, espera: 10 };
export const TIPOS_DOC = [".pdf", ".docx", ".doc", ".xlsx", ".xls", ".csv", ".odt", ".ods", ".jpg", ".jpeg", ".png", ".heic", ".webp"];
export function erroDocumento(arquivo) {
  if (!arquivo?.size) return "Escolha um arquivo.";
  if (!TIPOS_DOC.some((t) => arquivo.name.toLowerCase().endsWith(t))) return "Envie um PDF, Word, planilha ou foto.";
  if (arquivo.size > LIMITE_DOC.bytes) return "Este arquivo passa de 3,5 MB. Envie só algumas páginas dele.";
  return null;
}
