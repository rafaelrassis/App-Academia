// Importar PDF (spec 10). Tudo acontece no aparelho: o arquivo nunca é enviado (PDF-02).
import { interpreta } from "./lepdf.js";
import { FORMATOS, LIMITE, novoBloco, novoId } from "./treino.js";

const PAGINAS = 20; // PDF-09
const TAMANHO = 10 * 1024 * 1024;

const limpa = (t) => t.replace(/\s+/g, " ").replace(/^[•\-–·*\s]+/, "").trim();
// "4 x 10 Agachamento": a prescrição veio antes do nome.
const INVERTIDA = /^(\d[\d\s.,x×a-]*(?:reps?|repetições|kg|min|seg|km|s|m)?(?:\s+de)?)\s+(\p{L}.*)$/iu;

export function erroArquivo(arquivo) {
  if (!arquivo?.size) return "Escolha um arquivo PDF.";
  if (!/\.pdf$/i.test(arquivo.name) && arquivo.type !== "application/pdf") return "O arquivo precisa ser um PDF.";
  if (arquivo.size > TAMANHO) return "Este PDF passa de 10 MB. Use um arquivo menor.";
  return null;
}

// Linhas de texto viram { nome, blocos } no formato do treino, ou { erro } (PDF-03 a 05, 08).
export function lerLinhas(linhas) {
  if (!linhas.length) return { erro: "Não há texto neste PDF. Fotos e folhas escaneadas ainda não funcionam." };
  const lido = interpreta(linhas);
  const blocos = lido.blocos.slice(0, LIMITE.blocos).map((b) => novoBloco({
    nome: b.nome.slice(0, LIMITE.bloco),
    formato: FORMATOS.includes(b.formato) ? b.formato : "Séries",
    minutos: Math.min(b.minutos, LIMITE.minutos) || null,
    exercicios: b.itens.slice(0, LIMITE.exercicios).map((x) => {
      const troca = x.nome === x.prescricao && x.nome.match(INVERTIDA);
      const [nome, prescricao] = troca ? [troca[2], troca[1]] : [x.nome, x.prescricao];
      return { id: novoId(), nome: nome.replace(/[:–-]\s*$/, "").trim().slice(0, LIMITE.exercicio), prescricao: prescricao.slice(0, LIMITE.prescricao) };
    }),
  }));
  if (!blocos.length) return { erro: "Nenhum exercício encontrado neste PDF. Tente outro arquivo ou comece em branco." };
  return { nome: lido.nome.slice(0, LIMITE.nome), blocos, texto: linhas.join("\n").slice(0, LIMITE.textoPdf) };
}

// `parou()` diz se a pessoa cancelou (PDF-10).
export async function lerPdf(arquivo, parou = () => false) {
  const erro = erroArquivo(arquivo);
  if (erro) return { erro };
  let tarefa;
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "/sistema/pdf.worker.min.mjs";
    tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) });
    const doc = await tarefa.promise;
    if (doc.numPages > PAGINAS) return { erro: `Este PDF tem ${doc.numPages} páginas. O limite é ${PAGINAS}.` };
    const linhas = [];
    for (let n = 1; n <= doc.numPages && !parou(); n++) {
      let atual = "";
      let y0 = null;
      const fecha = () => { if (limpa(atual)) linhas.push(limpa(atual)); atual = ""; };
      for (const it of (await (await doc.getPage(n)).getTextContent()).items) {
        if (!it.str) continue;
        const y = it.transform[5];
        if (y0 !== null && Math.abs(y - y0) > 3) fecha();
        atual += `${it.str} `;
        y0 = y;
      }
      fecha();
    }
    return lerLinhas(linhas);
  } catch (e) {
    if (e?.name === "PasswordException") return { erro: "Este PDF tem senha. Salve uma cópia sem senha e tente de novo." };
    console.warn(e);
    return { erro: "Este PDF não abriu. Ele pode estar com defeito." };
  } finally {
    tarefa?.destroy();
  }
}
