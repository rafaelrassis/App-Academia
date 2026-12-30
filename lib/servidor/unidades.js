// Uma pessoa, várias unidades (spec 18). A Conta guarda a unidade de origem; as outras ficam em Vinculo.
// Só este arquivo junta os dois: quem usa recebe a conta já com academiaId, papel, situacao e soEdita da unidade pedida.
import { hashCodigo } from "./senha.js";
import { limparBlocos, soConteudo } from "../treino.js";
import { acertarModalidade, lerTreino } from "./treinos.js";

const texto = (v) => (typeof v === "string" ? v : "");
const ativo = (a) => a.situacao === "ATIVA";
const naUnidade = (conta, v) => ({ ...conta, academiaId: v.academiaId, academia: v.academia, papel: v.papel, situacao: v.situacao, soEdita: v.soEdita, vinculo: true });

// Filtro para banco.conta: quem tem acesso à unidade, por origem ou por vínculo.
export const comAcesso = (academiaId, mais = {}) => ({ OR: [{ academiaId, ...mais }, { vinculos: { some: { academiaId, ...mais } } }] });

export async function acessoNa(tx, id, academiaId, opcoes = {}) {
  const c = await tx.conta.findUnique({ where: { id: texto(id) }, ...opcoes });
  if (!c || c.academiaId === academiaId) return c;
  const v = await tx.vinculo.findUnique({ where: { contaId_academiaId: { contaId: c.id, academiaId } } });
  return v && naUnidade(c, v);
}
export const mudarAcesso = (tx, alvo, data) => (alvo.vinculo
  ? tx.vinculo.update({ where: { contaId_academiaId: { contaId: alvo.id, academiaId: alvo.academiaId } }, data })
  : tx.conta.update({ where: { id: alvo.id }, data }));

export async function acessosDa(banco, academiaId, opcoes = {}) {
  const [deCasa, vinculos] = await Promise.all([
    banco.conta.findMany({ where: { academiaId }, ...opcoes }),
    banco.vinculo.findMany({ where: { academiaId }, include: { conta: Object.keys(opcoes).length ? opcoes : true } }),
  ]);
  return [...deCasa, ...vinculos.map(({ conta, ...v }) => ({ ...naUnidade(conta, v), criadaEm: v.criadoEm }))];
}
export const contarAcessos = async (tx, academiaId, filtro) => (await tx.conta.count({ where: { academiaId, ...filtro } })) + (await tx.vinculo.count({ where: { academiaId, ...filtro } }));

// Todas as unidades de uma conta lida com `vinculos`. As ativas primeiro; a de origem na frente.
const todas = (conta) => [conta, ...conta.vinculos.map((v) => naUnidade(conta, v))];
export const usaveis = (conta) => { const l = todas(conta); return [...l.filter(ativo), ...l.filter((a) => a.situacao === "AGUARDANDO")]; };

// A unidade aberta neste aparelho; se o acesso a ela acabou, a primeira que ainda vale (UNI-02).
export function escolher(conta, academiaId) {
  const l = usaveis(conta), atual = l.find((a) => ativo(a) && a.academiaId === academiaId) ?? l[0];
  if (!atual) return null;
  const { vinculos, ...limpa } = atual;
  return { ...limpa, unidades: l.filter(ativo).map((a) => ({ id: a.academiaId, nome: a.academia.nome, papel: a.papel, soEdita: a.soEdita })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")) };
}

const abrirNela = async (tx, contaId, codigo, academiaId) => {
  await tx.conta.update({ where: { id: contaId }, data: { ultimaId: academiaId } });
  await tx.sessao.updateMany({ where: { hash: hashCodigo(texto(codigo)), contaId }, data: { academiaId } });
};
// UNI-05
export async function trocarUnidade(banco, ator, { codigo, academiaId }) {
  const a = await acessoNa(banco, ator.id, texto(academiaId));
  if (!a || !ativo(a)) return { erro: "Você não tem mais acesso a essa unidade." };
  await abrirNela(banco, ator.id, codigo, a.academiaId);
  return { ok: true };
}

// UNI-06: o convite de quem já tem conta. `vaga` confere o limite do plano (COB-03).
export async function aceitarComConta(banco, ator, { convite, codigo }, { agora = new Date(), vaga }) {
  const hash = hashCodigo(texto(convite));
  return banco.$transaction(async (tx) => {
    const c = await tx.convite.findUnique({ where: { hash } });
    if (!c || c.expiraEm <= agora) return { erro: "Este convite venceu ou já foi usado. Peça outro para a gestão." };
    await tx.$queryRaw`SELECT id FROM "Academia" WHERE id = ${c.academiaId} FOR UPDATE`;
    const tem = await acessoNa(tx, ator.id, c.academiaId);
    if (tem && ativo(tem) && (tem.papel === "GESTAO" || c.papel === "PROFESSOR")) return { erro: "Você já tem acesso a essa academia." };
    if (c.papel === "PROFESSOR") { const erro = await vaga(tx, c.academiaId); if (erro) return { erro }; }
    if (!(await tx.convite.deleteMany({ where: { hash } })).count) return { erro: "Este convite venceu ou já foi usado. Peça outro para a gestão." };
    const novo = { papel: c.papel, situacao: "ATIVA", soEdita: c.soEdita };
    if (tem) await mudarAcesso(tx, tem, novo);
    else await tx.vinculo.create({ data: { contaId: ator.id, academiaId: c.academiaId, ...novo, criadoEm: agora } });
    await abrirNela(tx, ator.id, codigo, c.academiaId);
    return { ok: true };
  });
}

// UNI-09: verdadeiro se `ator` é gestão em todas as unidades de `alvo`.
export async function cuidaDeTodas(tx, ator, alvo) {
  const c = await tx.conta.findUnique({ where: { id: alvo.id }, include: { vinculos: true } });
  for (const { academiaId } of [c, ...c.vinculos]) {
    const a = await acessoNa(tx, ator.id, academiaId);
    if (!(a?.papel === "GESTAO" && ativo(a))) return false;
  }
  return true;
}

// UNI-10. Vai sem travas, sem envio e sem os dias: é um rascunho novo na outra unidade.
export async function copiarParaUnidade(banco, ator, { id, academiaId }, { agora = new Date() } = {}) {
  const destino = await acessoNa(banco, ator.id, texto(academiaId));
  if (!destino || !ativo(destino) || destino.academiaId === ator.academiaId) return { erro: "Você não tem acesso a essa unidade." };
  const t = await lerTreino(banco, ator, id);
  if (!t || t.arquivadoEm) return { erro: "Não encontramos esse treino. Atualize a página." };
  await banco.treino.create({ data: {
    academiaId: destino.academiaId, nome: t.nome.trim() || "Sem nome", blocos: soConteudo(limparBlocos(t.blocos)), modalidade: await acertarModalidade(banco, destino, t.modalidade), mudadoEm: agora, mudadoPorId: ator.id,
  } });
  return { ok: true };
}

// UNI-07. Com uma academia só, o cadastro sem link continua valendo.
export async function academiaDoCadastro(banco, publico) {
  if (publico) return banco.academia.findUnique({ where: { publico: texto(publico) }, select: { id: true, nome: true } });
  const l = await banco.academia.findMany({ select: { id: true, nome: true }, take: 2 });
  return l.length === 1 ? l[0] : null;
}
