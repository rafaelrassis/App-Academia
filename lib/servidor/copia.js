// Cópia dos treinos em planilha (TRE-26). As colunas são as que Importar meses entende (PDF-26).
import { strToU8, zipSync } from "fflate";
import { dataBR } from "../cobranca.js";
import { limparBlocos, rotuloFormato } from "../treino.js";
import { listarTreinos } from "./treinos.js";

const ALTO = ["Treino", "Modalidade", "Bloco", "Exercício", "Prescrição", "Marcado para"], LARGURA = [34, 16, 34, 40, 34, 40];
// Texto puro: fórmula digitada em um treino não roda no Excel. Caracteres de controle estragam o arquivo.
const xml = (t) => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const celula = (t, c, l, forte) => (t ? `<c r="${String.fromCharCode(65 + c)}${l}"${forte ? ' s="1"' : ""} t="inlineStr"><is><t xml:space="preserve">${xml(t)}</t></is></c>` : "");
const folha = (linhas) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${LARGURA.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${[ALTO, ...linhas].map((l, n) => `<row r="${n + 1}">${l.map((t, c) => celula(t, c, n + 1, !n)).join("")}</row>`).join("")}</sheetData></worksheet>`;

const linhasDe = (t) => {
  const nome = t.nome.trim() || "Sem nome", dias = t.dias.map((d) => dataBR(d.data)).join(", ");
  const l = limparBlocos(t.blocos).flatMap((b) => {
    const bloco = `${b.nome.trim() || "Bloco"} - ${rotuloFormato(b)}${b.minutos ? `, ${b.minutos} min` : ""}`, x = b.exercicios.filter((y) => y.nome.trim() || y.prescricao.trim());
    return (x.length ? x : [{ nome: "", prescricao: "" }]).map((y) => [nome, t.modalidade, bloco, y.nome.trim(), y.prescricao.trim(), dias]);
  });
  return l.length ? l : [[nome, t.modalidade, "", "", "", dias]];
};

export async function copiaDosTreinos(banco, ator) {
  if (ator.papel !== "GESTAO") throw new Error("Essa área é da gestão.");
  const [ativos, guardados] = await Promise.all([listarTreinos(banco, ator), listarTreinos(banco, ator, { arquivados: true })]);
  const porNome = (a, b) => a.nome.localeCompare(b.nome, "pt-BR", { numeric: true });
  const folhas = [["Treinos", ativos], ...(guardados.length ? [["Arquivados", guardados]] : [])].map(([n, l]) => [n, folha([...l].sort(porNome).flatMap(linhasDe))]);
  const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", P = "http://schemas.openxmlformats.org/package/2006", C = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  const alto = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const arquivos = {
    "[Content_Types].xml": `${alto}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${C}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${C}.styles+xml"/>${folhas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${C}.worksheet+xml"/>`).join("")}</Types>`,
    "_rels/.rels": `${alto}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${alto}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${folhas.map(([n], i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${alto}<Relationships xmlns="${P}/relationships">${folhas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId9" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `${alto}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    ...Object.fromEntries(folhas.map(([, x], i) => [`xl/worksheets/sheet${i + 1}.xml`, x])),
  };
  return zipSync(Object.fromEntries(Object.entries(arquivos).map(([n, t]) => [n, strToU8(t)])), { level: 6 });
}
