// Nota fiscal de serviço das mensalidades (spec 28), pela Focus NFe no padrão nacional.
import { noFuso } from "../horario.js";
import { limparDocumento, nomeDoMes } from "../cobranca.js";
import { daEquipe } from "./cobranca.js";
import { anotar } from "./erros.js";
import { cifrar, decifrar, temCofre } from "./pagamento.js";
import { limparNome } from "./validacao.js";

const SO_EQUIPE = { erro: "Essa área é da equipe." }, FALHOU = "erro_autorizacao", ESPERA = "processando_autorizacao";
const texto = (v) => (typeof v === "string" ? v : "");
const API = (producao) => process.env.FOCUS_API || (producao ? "https://api.focusnfe.com.br" : "https://homologacao.focusnfe.com.br");

// A chave nunca sai daqui.
export async function lerNotas(banco, ator) {
  if (!(await daEquipe(banco, ator))) return null;
  const c = await banco.configDeNota.findUnique({ where: { id: 1 }, omit: { chave: true } });
  return { cofre: temCofre(), config: c && { ...c.dados, producao: c.producao, automatica: c.automatica } };
}
const LIMPAR = {
  cnpj: (v) => { const d = limparDocumento(v); return d?.length === 14 ? d : null; },
  municipio: (v) => (/^\d{7}$/.test(v) ? v : null),
  simples: (v) => (/^[123]$/.test(v) ? v : null),
  servico: (v) => { const n = v.replace(/\D/g, ""); return n.length === 6 ? n : null; },
  nbs: (v) => { const n = v.replace(/\D/g, ""); return !n || n.length === 9 ? n : null; },
  descricao: (v) => { const t = limparNome(v); return t && t.length <= 500 ? t : null; },
  ...Object.fromEntries(["federal", "estadual", "municipal"].map((k) => [k, (v) => { const t = v.trim().replace(",", "."); return !t || (/^\d{1,2}(\.\d{1,2})?$/.test(t)) ? t : null; }])),
  extras: (v) => { if (!v.trim()) return ""; try { const o = JSON.parse(v); return o && typeof o === "object" && !Array.isArray(o) && v.length <= 2000 ? v.trim() : null; } catch { return null; } },
};
const ERRO = { cnpj: "Confira o CNPJ de quem emite.", municipio: "O código da cidade no IBGE tem 7 números.", simples: "Escolha a situação no Simples.", servico: "O código do serviço tem 6 números.", nbs: "O código NBS tem 9 números, ou fica vazio.", descricao: "Escreva a descrição do serviço, com até 500 letras.", federal: "Confira o percentual federal, como 13,45.", estadual: "Confira o percentual estadual.", municipal: "Confira o percentual municipal.", extras: "Os campos extras precisam estar no formato JSON, entre chaves." };
// NOT-01
export async function salvarConfigDeNota(banco, ator, d, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return SO_EQUIPE;
  if (d.desliga === true) { await banco.configDeNota.deleteMany({}); return { ok: true }; }
  if (!temCofre()) return { erro: "Falta ligar o cofre das chaves." };
  const dados = {};
  for (const [k, limpa] of Object.entries(LIMPAR)) { dados[k] = limpa(texto(d[k])); if (dados[k] === null) return { erro: ERRO[k] }; }
  const antes = await banco.configDeNota.findUnique({ where: { id: 1 } }), nova = texto(d.chave).trim(), producao = d.producao === true, automatica = d.automatica === true && producao;
  if (!nova && !antes) return { erro: "Cole o token da Focus NFe." };
  if (nova && !/^[\w-]{16,200}$/.test(nova)) return { erro: "Cole o token inteiro da Focus NFe." };
  if (!nova && antes.producao !== producao) return { erro: "O token de teste e o de produção são diferentes. Cole o do ambiente escolhido." };
  // NOT-03: a automática vale só para o que for pago depois de ligar.
  const data = { dados, producao, automatica, desde: automatica ? antes?.desde ?? agora : null, ...(nova && { chave: cifrar(nova) }) };
  await banco.configDeNota.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
  return { ok: true };
}

async function chamar(c, metodo, caminho, corpo) {
  const r = await fetch(`${API(c.producao)}/v2/nfsen${caminho}`, { method: metodo, headers: { Authorization: `Basic ${Buffer.from(`${decifrar(c.chave)}:`).toString("base64")}`, ...(corpo && { "Content-Type": "application/json" }) }, ...(corpo && { body: JSON.stringify(corpo) }), signal: AbortSignal.timeout(20_000) });
  if (r.status >= 500 || r.status === 429) throw new Error(`A Focus NFe respondeu ${r.status}.`);
  return { status: r.status, corpo: await r.json().catch(() => ({})) };
}
const hora = (t) => `${new Date(t - 3 * 3_600_000).toISOString().slice(0, 19)}-03:00`; // horário de Brasília
export function montarNota(c, m, agora) {
  const { dados: d } = c, a = m.academia, cpf = a.documento.length === 11, soma = d.federal || d.estadual || d.municipal;
  return {
    data_emissao: hora(agora.getTime() - 60_000), data_competencia: noFuso(m.pagaEm, "America/Sao_Paulo").data, codigo_municipio_emissora: Number(d.municipio), cnpj_prestador: d.cnpj,
    codigo_opcao_simples_nacional: Number(d.simples), regime_especial_tributacao: 0,
    [cpf ? "cpf_tomador" : "cnpj_tomador"]: a.documento, razao_social_tomador: a.razao, ...(a.emailNota && { email_tomador: a.emailNota }),
    codigo_municipio_prestacao: Number(d.municipio), codigo_tributacao_nacional_iss: d.servico, ...(d.nbs && { codigo_nbs: d.nbs }),
    descricao_servico: `${d.descricao}. ${nomeDoMes(m.mes)}, plano ${m.plano}.`, valor_servico: m.centavos / 100, tributacao_iss: 1, tipo_retencao_iss: 1,
    ...(soma ? { percentual_total_tributos_federais: d.federal || "0.00", percentual_total_tributos_estaduais: d.estadual || "0.00", percentual_total_tributos_municipais: d.municipal || "0.00" } : { indicador_total_tributacao: 0 }),
    ...(d.extras && JSON.parse(d.extras)),
  };
}
const erroDe = (r) => limparNome([r.mensagem, ...(Array.isArray(r.erros) ? r.erros.map((x) => [x?.codigo, x?.mensagem].filter(Boolean).join(": ")) : [])].filter(Boolean).join(" ")).slice(0, 500) || "A Focus NFe não aceitou a nota.";
const linkDe = (r) => [r.url_danfse, r.url].find((u) => /^https:\/\/([\w-]+\.)*(focusnfe\.com\.br|amazonaws\.com|nfse\.gov\.br)\//.test(texto(u))) ?? "";
// A mesma referência sempre: repetir um envio nunca gera duas notas.
const refDa = (id) => `m-${id}`;
async function guardar(banco, id, r) {
  const situacao = ["autorizado", "cancelado", ESPERA].includes(r.status) ? r.status : FALHOU;
  await banco.nota.update({ where: { mensalidadeId: id }, data: { situacao, numero: String(r.numero ?? ""), url: linkDe(r), erro: situacao === FALHOU ? erroDe(r) : "" } });
  return situacao === FALHOU ? { erro: erroDe(r) } : { ok: true };
}
async function consultar(banco, c, id) {
  const r = await chamar(c, "GET", `/${refDa(id)}`);
  if (r.status === 200) return guardar(banco, id, r.corpo);
  if (r.status === 404) return guardar(banco, id, { mensagem: "A nota não chegou à Focus NFe. Tente de novo." });
  throw new Error(`A Focus NFe respondeu ${r.status}.`);
}
// NOT-02 e 04
async function emitirUma(banco, c, id, agora) {
  const m = await banco.mensalidade.findUnique({ where: { id }, include: { academia: true, nota: true } });
  if (!m) return { erro: "Não encontramos essa mensalidade. Atualize a página." };
  if (!m.pagaEm || !m.centavos) return { erro: "A nota sai depois do pagamento." };
  if (!m.academia.documento || !m.academia.razao) return { erro: "Falta o CPF ou CNPJ da academia. Preencha em Academias." };
  const zera = { situacao: ESPERA, teste: !c.producao, erro: "", numero: "", url: "", criadaEm: agora };
  // Quem grava primeiro é quem envia. A nota de teste dá lugar à de verdade.
  if (m.nota) { if (!(await banco.nota.updateMany({ where: { mensalidadeId: id, OR: [{ situacao: FALHOU }, ...(c.producao ? [{ teste: true }] : [])] }, data: zera })).count) return { erro: "Esta mensalidade já tem nota." }; }
  else if (!(await banco.nota.createMany({ data: [{ mensalidadeId: id, ...zera }], skipDuplicates: true })).count) return { erro: "Esta mensalidade já tem nota." };
  let r;
  try { r = await chamar(c, "POST", `?ref=${refDa(id)}`, montarNota(c, m, agora)); }
  catch (e) { await anotar("nota fiscal", e, { banco }); return { ok: true }; } // pode ter chegado: a consulta resolve
  if (r.status < 300) return guardar(banco, id, { status: ESPERA, ...r.corpo });
  const ja = await chamar(c, "GET", `/${refDa(id)}`).catch(() => null);
  return guardar(banco, id, ja?.status === 200 && ja.corpo.status !== FALHOU ? ja.corpo : r.corpo);
}
export async function emitirNota(banco, ator, { id }, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return SO_EQUIPE;
  const c = temCofre() && (await banco.configDeNota.findUnique({ where: { id: 1 } }));
  if (!c) return { erro: "Ligue a nota fiscal antes, em Nota fiscal." };
  return emitirUma(banco, c, texto(id), agora);
}
export async function conferirNota(banco, ator, { id }) {
  if (!(await daEquipe(banco, ator))) return SO_EQUIPE;
  const c = temCofre() && (await banco.configDeNota.findUnique({ where: { id: 1 } })), n = await banco.nota.findUnique({ where: { mensalidadeId: texto(id) } });
  if (!c || !n || n.teste === c.producao) return { erro: "Esta nota é de outro ambiente ou a nota fiscal está desligada." };
  try { return await consultar(banco, c, n.mensalidadeId); } catch (e) { await anotar("nota fiscal", e, { banco }); return { erro: "A Focus NFe não respondeu. Tente de novo em instantes." }; }
}
// Todo dia, pela rotina (NOT-03).
export async function rotinaDeNotas(banco, { agora = new Date() } = {}) {
  const c = temCofre() && (await banco.configDeNota.findUnique({ where: { id: 1 } }));
  if (!c) return;
  const tenta = async (f) => { try { await f(); } catch (e) { await anotar("nota fiscal", e, { banco }); } };
  for (const n of await banco.nota.findMany({ where: { situacao: ESPERA, teste: !c.producao }, take: 100 })) await tenta(() => consultar(banco, c, n.mensalidadeId));
  if (c.automatica && c.producao) for (const m of await banco.mensalidade.findMany({ where: { pagaEm: { gte: c.desde }, centavos: { gt: 0 }, OR: [{ nota: null }, { nota: { teste: true } }], academia: { documento: { not: "" }, razao: { not: "" } } }, select: { id: true }, take: 100 })) await tenta(() => emitirUma(banco, c, m.id, agora));
}
