// Importar PDF (spec 10). Tudo acontece no aparelho: o arquivo nunca é enviado (PDF-02).
import { interpreta } from "./lepdf.js";
import { juntarQuebradas, lerTabela, separarDias } from "./meses.js";
import { FORMATOS, LIMITE, novoBloco, novoId } from "./treino.js";

export const PAGINAS = 150; // PDF-09
const TAMANHO = 20 * 1024 * 1024;

const SEM_TEXTO = "Não há texto neste PDF. Fotos e folhas escaneadas ainda não funcionam.";
const limpa = (t) => t.replace(/\s+/g, " ").replace(/^[•\-–·*\s]+/, "").trim();
// "4 x 10 Agachamento": a prescrição veio antes do nome.
const INVERTIDA = /^(\d[\d\s.,x×a-]*(?:reps?|repetições|kg|min|seg|km|s|m)?(?:\s+de)?)\s+(\p{L}.*)$/iu;

const outroTipo = (a) => !!a?.size && !/\.pdf$/i.test(a.name) && a.type !== "application/pdf";
export function erroArquivo(arquivo) {
  if (!arquivo?.size) return "Escolha um arquivo PDF.";
  if (outroTipo(arquivo)) return "O arquivo precisa ser um PDF.";
  if (arquivo.size > TAMANHO) return "Este PDF passa de 20 MB. Use um arquivo menor.";
  return null;
}

// Linhas de texto viram { nome, blocos } no formato do treino, ou { erro } (PDF-03 a 05, 08).
export function lerLinhas(linhas) {
  if (!linhas.length) return { erro: SEM_TEXTO, novo: true };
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
  if (!blocos.length) return { erro: "Nenhum exercício encontrado neste PDF. Tente outro arquivo ou comece em branco.", novo: true };
  return { nome: lido.nome.slice(0, LIMITE.nome), blocos, texto: linhas.join("\n").slice(0, LIMITE.textoPdf) };
}

// Nem bloco nem exercício: a leitura ignora a linha.
function ehTitulo(l) {
  const { blocos: [b, outro] } = lerLinhas(["Treino", l, "Teste 1 x 1"]);
  return l.length < 60 && !outro && b.nome === "Bloco 1" && b.exercicios.length === 1;
}

// `novo` nos erros: o formato é que não foi entendido, e a pessoa pode enviar para a equipe (PDF-22).
// PDF-11: um treino por dia. `hoje` ajuda a descobrir o ano. Dia sem exercício (descanso) fica em `vazios`.
export function lerMeses(linhas, hoje) {
  if (!linhas.length) return { erro: SEM_TEXTO, novo: true };
  const { tipo, mes, dias } = separarDias(juntarQuebradas(linhas), hoje);
  const treinos = [];
  for (const d of dias) {
    // Sem título no cabeçalho, vale a primeira linha, se não for bloco nem exercício.
    let { titulo, linhas: l } = d;
    if (!titulo && l.length > 1 && ehTitulo(l[0])) { titulo = l[0]; l = l.slice(1); }
    const lido = lerLinhas(["Treino", ...l]);
    if (!lido.erro) treinos.push({ ...d, titulo: titulo.slice(0, LIMITE.nome - 10), blocos: lido.blocos, texto: [d.rotulo || d.titulo, ...d.linhas].join("\n").slice(0, 4000) });
  }
  if (!treinos.length) return { erro: "Não encontramos dias neste PDF. Cada treino precisa começar com a data, o dia da semana ou um nome como Treino A.", novo: true };
  return { tipo, mes, treinos, vazios: dias.length - treinos.length };
}

export async function lerPdf(arquivo, parou) {
  const r = await lerPaginas(arquivo, parou);
  return r.erro ? r : lerLinhas(r.linhas);
}

// `parou()` diz se a pessoa cancelou (PDF-10). Com `hoje`, também entende tabela com um dia por coluna (PDF-16).
export async function lerPaginas(arquivo, parou = () => false, hoje = null) {
  const erro = erroArquivo(arquivo);
  if (erro) return { erro, novo: outroTipo(arquivo) };
  let tarefa;
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "/sistema/pdf.worker.min.mjs";
    tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) });
    const doc = await tarefa.promise;
    if (doc.numPages > PAGINAS) return { erro: `Este PDF tem ${doc.numPages} páginas. O limite é ${PAGINAS}.` };
    const linhas = [];
    for (let n = 1; n <= doc.numPages && !parou(); n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      const tabela = hoje && lerTabela(items.filter((i) => i.str).map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: i.height || 10 })), hoje);
      if (tabela) { linhas.push(...tabela.map(limpa).filter(Boolean)); continue; }
      let atual = "";
      let y0 = null;
      const fecha = () => { if (limpa(atual)) linhas.push(limpa(atual)); atual = ""; };
      for (const it of items) {
        if (!it.str) continue;
        const y = it.transform[5];
        if (y0 !== null && Math.abs(y - y0) > 3) fecha();
        atual += `${it.str} `;
        y0 = y;
      }
      fecha();
    }
    return { linhas };
  } catch (e) {
    if (e?.name === "PasswordException") return { erro: "Este PDF tem senha. Salve uma cópia sem senha e tente de novo." };
    console.warn(e);
    return { erro: "Este PDF não abriu. Ele pode estar com defeito." };
  } finally {
    tarefa?.destroy();
  }
}
