// "Quero treinar aqui", do site (SIT-07 e 08).
import { LIMITE_ALUNO, lerTelefone } from "../aluno.js";
import { enderecoVale, LIMITE_SITE as L } from "../site.js";
import { salvarAluno } from "./alunos.js";
import { limparNome } from "./validacao.js";

const DIA = 86_400_000, GUARDA = 180 * DIA;
const texto = (v) => (typeof v === "string" ? v : "");
const NAO_ACHOU = { erro: "Este pedido não está mais na lista. Atualize a página." };

// Aberto a qualquer pessoa. `apelido` é um campo escondido, que só robô preenche. Devolve `novo` com a academia para avisar o celular.
export async function pedirVaga(banco, d, { agora = new Date() } = {}) {
  const s = enderecoVale(d?.endereco) && (await banco.site.findUnique({ where: { endereco: d.endereco }, select: { academiaId: true, noAr: true, interesse: true } }));
  if (!s || !s.noAr || !s.interesse) return { erro: "Este formulário não está mais disponível." };
  if (texto(d.apelido)) return { ok: true };
  const nome = limparNome(d.nome), telefone = lerTelefone(d.telefone), mensagem = limparNome(d.mensagem), { academiaId } = s;
  if (!nome || nome.length > LIMITE_ALUNO.nome) return { erro: "Escreva o seu nome." };
  if (!telefone) return { erro: "Confira o WhatsApp: DDD e número, como (11) 99999-8888." };
  if (mensagem.length > L.mensagem) return { erro: `A mensagem pode ter até ${L.mensagem} letras.` };
  return banco.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "academiaId" FROM "Site" WHERE "academiaId" = ${academiaId} FOR UPDATE`;
    const antes = await tx.interessado.findFirst({ where: { academiaId, telefone, respondidoEm: null } });
    // Não troca o que já chegou: outra pessoa pode ter digitado este número.
    if (antes) return { ok: true };
    if ((await tx.interessado.count({ where: { academiaId, criadoEm: { gt: new Date(agora.getTime() - DIA) } } })) >= L.porDia) return { erro: "Recebemos pedidos demais hoje. Fale com a academia pelo WhatsApp." };
    await tx.interessado.create({ data: { academiaId, nome, telefone, mensagem, criadoEm: agora } });
    return { ok: true, novo: { academiaId, nome } };
  });
}

const soGestao = (ator) => { if (ator.papel !== "GESTAO") throw new Error("Essa área é da gestão."); };
export async function listarInteressados(banco, ator, { agora = new Date() } = {}) {
  soGestao(ator);
  const { academiaId } = ator;
  await banco.interessado.deleteMany({ where: { academiaId, respondidoEm: { lt: new Date(agora.getTime() - GUARDA) } } });
  return banco.interessado.findMany({ where: { academiaId }, orderBy: { criadoEm: "desc" }, take: 300 });
}
export const contarInteressados = (banco, ator) => (ator.papel === "GESTAO" ? banco.interessado.count({ where: { academiaId: ator.academiaId, respondidoEm: null } }) : 0);

const onde = (ator, id) => ({ id: texto(id), academiaId: ator.academiaId });
export async function responder(banco, ator, { id, volta }, { agora = new Date() } = {}) {
  soGestao(ator);
  return (await banco.interessado.updateMany({ where: onde(ator, id), data: { respondidoEm: volta === true ? null : agora } })).count ? { ok: true } : NAO_ACHOU;
}
export async function apagarInteressado(banco, ator, { id }) {
  soGestao(ator);
  await banco.interessado.deleteMany({ where: onde(ator, id) });
  return { ok: true };
}
export async function virarAluno(banco, ator, { id }, { agora = new Date() } = {}) {
  soGestao(ator);
  const i = await banco.interessado.findFirst({ where: onde(ator, id) });
  if (!i) return NAO_ACHOU;
  if (await banco.aluno.findFirst({ where: { academiaId: ator.academiaId, telefone: i.telefone, arquivadoEm: null } })) return { erro: "Já existe um aluno ativo com este WhatsApp." };
  const r = await salvarAluno(banco, ator, { nome: i.nome, telefone: i.telefone, nota: "", treinos: [] });
  return r.erro ? r : responder(banco, ator, { id }, { agora });
}
