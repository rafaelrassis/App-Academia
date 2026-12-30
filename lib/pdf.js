// Importar PDF ou planilha (spec 10). Tudo acontece no aparelho: o arquivo nunca é enviado (PDF-02).
import { interpreta } from "./lepdf.js";
import { juntarQuebradas, MARCA, lerTabela, separarDias } from "./meses.js";
import { blocosDoQuadro, semEspacejo, temQuadro } from "./quadro.js";
import { FORMATOS, LIMITE, novoBloco, novoId } from "./treino.js";

export const PAGINAS = 150; // PDF-09
const TAMANHO = 20 * 1024 * 1024;

const SEM_TEXTO = "Não há texto neste arquivo.";
const SEM_LEITURA = "Não deu para ler o texto da imagem. Tire outra foto, de frente e com luz. Letra de mão quase nunca é lida.";
const SEM_LEITOR = "O leitor de imagem não carregou. Confira a internet e tente de novo.";
const limpa = (t) => t.replace(/\s+/g, " ").replace(/^[•\-–·*\s]+/, "").trim();
// "4 x 10 Agachamento": a prescrição veio antes do nome.
const INVERTIDA = /^(\d[\d\s.,x×a-]*(?:reps?|repetições|kg|min|seg|km|s|m)?(?:\s+de)?)\s+(\p{L}.*)$/iu;

const ehPlanilha = (a) => /\.(xlsx|csv)$/i.test(a?.name ?? "");
const ehFoto = (a) => /\.(jpe?g|png|webp|heic|heif)$/i.test(a?.name ?? "") || /^image\//.test(a?.type ?? "");
const outroTipo = (a) => !!a?.size && !/\.pdf$/i.test(a.name) && a.type !== "application/pdf" && !ehPlanilha(a) && !ehFoto(a);
const semMarca = (l) => l.replace(/\s*⇥+\s*/g, ": ").replace(/[:\s]+$/, "");
export function erroArquivo(arquivo) {
  if (!arquivo?.size) return "Escolha um PDF, uma planilha ou uma foto.";
  if (outroTipo(arquivo)) return /\.xls$/i.test(arquivo.name) ? "Este é o formato antigo do Excel. Abra a planilha e salve como .xlsx." : "O arquivo precisa ser um PDF, uma planilha .xlsx ou uma foto.";
  if (arquivo.size > TAMANHO) return "Este arquivo passa de 20 MB. Use um menor.";
  return null;
}

// Linhas de texto viram { nome, blocos } no formato do treino, ou { erro } (PDF-03 a 05, 08).
export function lerLinhas(linhas) {
  if (!linhas.length) return { erro: SEM_TEXTO, novo: true };
  // A planilha já diz a prescrição: qualquer texto serve, e o leitor só separa os blocos.
  const dados = linhas.map((l) => (l.includes(MARCA) ? l.split(MARCA) : null));
  const lido = temQuadro(linhas) ? { nome: linhas[0], blocos: blocosDoQuadro(linhas) } : interpreta(linhas.map((l, i) => (dados[i] ? `Exercício 1 x 1 #${i}` : l)));
  const blocos = lido.blocos.slice(0, LIMITE.blocos).map((b) => novoBloco({
    nome: b.nome.slice(0, LIMITE.bloco),
    formato: FORMATOS.includes(b.formato) ? b.formato : "Séries",
    minutos: Math.min(b.minutos, LIMITE.minutos) || null,
    ...(b.tempos && { forca: b.tempos[0], ...(b.formato === "Tabata" && { descanso: b.tempos[1] }) }),
    exercicios: b.itens.slice(0, LIMITE.exercicios).map((x) => {
      const pronto = dados[x.prescricao.match(/^1 x 1 #(\d+)$/)?.[1]];
      if (pronto) return { id: novoId(), nome: pronto[0].trim().slice(0, LIMITE.exercicio), prescricao: pronto[1].trim().slice(0, LIMITE.prescricao) };
      const troca = x.nome === x.prescricao && x.nome.match(INVERTIDA);
      const [nome, prescricao] = troca ? [troca[2], troca[1]] : [x.nome, x.prescricao];
      return { id: novoId(), nome: nome.replace(/[:–-]\s*$/, "").trim().slice(0, LIMITE.exercicio), prescricao: prescricao.slice(0, LIMITE.prescricao) };
    }),
  }));
  if (!blocos.length) return { erro: "Nenhum exercício encontrado neste arquivo. Tente outro arquivo ou comece em branco.", novo: true };
  return { nome: lido.nome.slice(0, LIMITE.nome), blocos, texto: linhas.map(semMarca).join("\n").slice(0, LIMITE.textoPdf) };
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
    if (!lido.erro) treinos.push({ ...d, titulo: titulo.slice(0, LIMITE.nome - 10), blocos: lido.blocos, texto: [d.rotulo || d.titulo, ...d.linhas.map(semMarca)].join("\n").slice(0, 4000) });
  }
  if (!treinos.length) return { erro: "Não encontramos dias neste arquivo. Cada treino precisa começar com a data, o dia da semana ou um nome como Treino A.", novo: true };
  return { tipo, mes, treinos, vazios: dias.length - treinos.length };
}

export async function lerPdf(arquivo, parou) {
  const r = await lerPaginas(arquivo, parou);
  return r.erro ? r : lerLinhas(r.linhas);
}

// Enfeite inclinado (capa, faixa ao lado) atrapalha: fica só a direção que mais aparece, entre as retas.
export function deitados(items) {
  const rumo = (i) => { const [a, b] = i.transform, g = (Math.atan2(b, a) * 180) / Math.PI, r = Math.round(g / 90); return Math.abs(g - r * 90) < 3 ? (r + 4) % 4 : null; };
  const conta = [0, 0, 0, 0];
  for (const i of items) if (i.transform && rumo(i) !== null) conta[rumo(i)] += i.str?.trim().length ?? 0;
  const maior = conta.indexOf(Math.max(...conta));
  return items.filter((i) => i.transform && rumo(i) === maior);
}

// PDF-37 e 38. O texto vem da imagem, e não do arquivo.
async function lerImagens(telas, opcoes) {
  const linhas = (await (await import("./leitor.js")).lerTelas(telas, opcoes)).map(limpa).filter(Boolean);
  return linhas.length || opcoes.parou() ? { linhas } : { erro: SEM_LEITURA, novo: true };
}

// `parou()` diz se a pessoa cancelou (PDF-10). `aviso(página, total, 0 a 1)` acompanha a leitura de imagem. Com `hoje`, também entende tabela com um dia por coluna (PDF-16).
export async function lerPaginas(arquivo, parou = () => false, hoje = null, aviso) {
  const erro = erroArquivo(arquivo);
  if (erro) return { erro, novo: outroTipo(arquivo) };
  if (ehPlanilha(arquivo)) try {
    const { lerPlanilha } = await import("./planilha.js");
    const linhas = await lerPlanilha(new Uint8Array(await arquivo.arrayBuffer()), { csv: /\.csv$/i.test(arquivo.name), hoje: hoje ?? new Date().toISOString().slice(0, 10) });
    return linhas.length ? { linhas } : { erro: "Esta planilha está vazia." };
  } catch (e) {
    console.warn(e);
    return { erro: "Esta planilha não abriu. Ela pode ter senha ou estar com defeito.", novo: true };
  }
  if (ehFoto(arquivo)) try {
    const { telaDaFoto } = await import("./leitor.js");
    let foto;
    try { foto = await telaDaFoto(arquivo); } catch { return { erro: "Esta foto não abriu. Salve como JPG e tente de novo." }; }
    return await lerImagens([() => foto], { parou, hoje, aviso });
  } catch (e) {
    console.warn(e);
    return { erro: SEM_LEITOR };
  }
  let tarefa;
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "/sistema/pdf.worker.min.mjs";
    tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) });
    const doc = await tarefa.promise;
    if (doc.numPages > PAGINAS) return { erro: `Este PDF tem ${doc.numPages} páginas. O limite é ${PAGINAS}.` };
    const linhas = [];
    for (let n = 1; n <= doc.numPages && !parou(); n++) {
      const items = deitados((await (await doc.getPage(n)).getTextContent()).items);
      const comQuebra = items.some((i) => i.str?.endsWith("\n"));
      const tabela = hoje && lerTabela(items.filter((i) => i.str).map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: i.height || 10, segue: comQuebra && i.hasEOL && !i.str.endsWith("\n") })), hoje);
      if (tabela) { linhas.push(...tabela.map(limpa).filter(Boolean)); continue; }
      let atual = "";
      let y0 = null;
      const fecha = () => { const t = semEspacejo(limpa(atual)); if (t) linhas.push(t); atual = ""; };
      for (const it of items) {
        if (!it.str) continue;
        const y = it.transform[5];
        if (y0 !== null && Math.abs(y - y0) > 3) fecha();
        atual += `${it.str} `;
        y0 = y;
      }
      fecha();
    }
    if (linhas.length || parou()) return { linhas };
    const { PAGINAS_FOTO, telaDaPagina } = await import("./leitor.js");
    if (doc.numPages > PAGINAS_FOTO) return { erro: `Este PDF é escaneado e tem ${doc.numPages} páginas. A leitura de imagem vai até ${PAGINAS_FOTO}. Separe em partes.`, novo: true };
    try { return await lerImagens(Array.from({ length: doc.numPages }, (_, i) => async () => telaDaPagina(await doc.getPage(i + 1))), { parou, hoje, aviso }); } catch (e) { console.warn(e); return { erro: SEM_LEITOR }; }
  } catch (e) {
    if (e?.name === "PasswordException") return { erro: "Este PDF tem senha. Salve uma cópia sem senha e tente de novo." };
    console.warn(e);
    return { erro: "Este PDF não abriu. Ele pode estar com defeito." };
  } finally {
    tarefa?.destroy();
  }
}
