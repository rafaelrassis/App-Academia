// Alunos sem login (spec 19).
import { randomBytes } from "node:crypto";
import { LIMITE_ALUNO as L, lerPeso, lerTelefone, temCarga } from "../aluno.js";
import { chaveFoto } from "../foto.js";
import { noFuso } from "../horario.js";
import { primeiroMes } from "../cobranca.js";
import { alunosEmDia } from "./mensalidades.js";
import { hexDa } from "../aparencia.js";
import { comIcones } from "../equipamento.js";
import { limparBlocos, soConteudo } from "../treino.js";
import { endereco } from "./correio.js";
import { travarGestao } from "./contas.js";
import { comFotos } from "./tvs.js";
import { limparNome } from "./validacao.js";

const NAO_ACHOU = "Não encontramos esse aluno. Atualize a página.";
const texto = (v) => (typeof v === "string" ? v : "");
const novoPublico = () => randomBytes(12).toString("hex"); // ALN-04
export const linkDoAluno = (publico) => `${endereco()}/a/${publico}`;
// ALN-07: o treino arquivado fica guardado, mas não aparece.
const COM_TREINOS = { treinos: { where: { treino: { arquivadoEm: null } }, orderBy: { ordem: "asc" }, select: { treino: { select: { id: true, nome: true } } } } };
const arruma = ({ treinos, ...a }) => ({ ...a, treinos: treinos.map(({ treino }) => ({ id: treino.id, nome: treino.nome.trim() || "Sem nome" })) });

export async function listarAlunos(banco, ator) {
  const l = await banco.aluno.findMany({ where: { academiaId: ator.academiaId }, include: COM_TREINOS });
  return l.map(arruma).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

// ALN-01 e 03. Com `id`, muda; `treinos` são os ids, na ordem.
export async function salvarAluno(banco, ator, d) {
  const { academiaId } = ator, nome = limparNome(d.nome), nota = limparNome(d.nota), telefone = lerTelefone(d.telefone), ids = [...new Set((Array.isArray(d.treinos) ? d.treinos : []).filter((x) => typeof x === "string"))];
  if (!nome || nome.length > L.nome) return { erro: `Informe o nome do aluno, com até ${L.nome} letras.` };
  if (telefone === null) return { erro: "Confira o WhatsApp: DDD e número, como (11) 99999-8888." };
  if (nota.length > L.nota) return { erro: `A anotação pode ter até ${L.nota} letras.` };
  if (ids.length > L.treinos) return { erro: `Cada aluno pode ter até ${L.treinos} treinos.` };
  return banco.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Academia" WHERE id = ${academiaId} FOR UPDATE`;
    const achados = await tx.treino.findMany({ where: { id: { in: ids }, academiaId, arquivadoEm: null }, select: { id: true } });
    if (achados.length !== ids.length) return { erro: "Um dos treinos não está mais na lista. Atualize a página." };
    const dados = { nome, telefone, nota };
    let id = texto(d.id);
    if (id) {
      if (!(await tx.aluno.updateMany({ where: { id, academiaId }, data: dados })).count) return { erro: NAO_ACHOU };
      // Os arquivados continuam ligados, para voltar com o treino (ALN-07).
      await tx.treinoDoAluno.deleteMany({ where: { alunoId: id, treino: { arquivadoEm: null } } });
    } else {
      if ((await tx.aluno.count({ where: { academiaId, arquivadoEm: null } })) >= L.ativos) return { erro: `A academia já tem ${L.ativos} alunos ativos. Arquive quem saiu.` };
      id = (await tx.aluno.create({ data: { ...dados, academiaId, publico: novoPublico() }, select: { id: true } })).id;
    }
    await tx.treinoDoAluno.createMany({ data: ids.map((treinoId, ordem) => ({ alunoId: id, treinoId, ordem })) });
    return { ok: true, id };
  });
}
const mudar = async (banco, ator, id, data) => ((await banco.aluno.updateMany({ where: { id: texto(id), academiaId: ator.academiaId }, data })).count ? { ok: true } : { erro: NAO_ACHOU });
export const trocarLink = (banco, ator, { id }) => mudar(banco, ator, id, { publico: novoPublico() }); // ALN-05
// ALN-06. MEN-04: fora, não gera cobrança; na volta, conta do próximo vencimento.
export async function arquivarAluno(banco, ator, { id, volta }, { agora = new Date() } = {}) {
  const a = await banco.aluno.findFirst({ where: { id: texto(id), academiaId: ator.academiaId }, include: { academia: { select: { fuso: true } } } });
  if (!a) return { erro: NAO_ACHOU };
  if (volta !== true) await alunosEmDia(banco, { id: a.id }, agora);
  const cobraDesde = a.planoId && volta === true && a.arquivadoEm ? primeiroMes(noFuso(agora, a.academia.fuso).data, a.venceDia) : a.cobraDesde;
  if (volta !== true) await banco.sessaoDeAluno.deleteMany({ where: { alunoId: a.id } }); // ARE-10
  return mudar(banco, ator, id, { arquivadoEm: volta === true ? null : agora, cobraDesde });
}
export const apagarAluno = (banco, ator, { id }) => travarGestao(banco, ator, async (tx) => ((await tx.aluno.deleteMany({ where: { id: texto(id), academiaId: ator.academiaId } })).count ? { ok: true } : { erro: NAO_ACHOU }));

async function peloLink(banco, publico) {
  if (!/^[0-9a-f]{24}$/.test(texto(publico))) return null;
  const a = await banco.aluno.findUnique({ where: { publico }, include: { academia: { select: { id: true, nome: true, cor: true, fuso: true } }, treinos: { where: { treino: { arquivadoEm: null } }, orderBy: { ordem: "asc" }, select: { treino: { select: { id: true, nome: true, blocos: true } } } } } });
  return !a || a.arquivadoEm ? null : a;
}
// ALN-04: o que o aluno vê. null quando o link não vale.
export async function fichaDoAluno(banco, publico, { agora = new Date() } = {}) {
  const a = await peloLink(banco, publico);
  if (!a) return null;
  const hoje = noFuso(agora, a.academia.fuso).data, cargas = {}, feitos = await banco.treinoFeito.findMany({ where: { alunoId: a.id, dia: { startsWith: hoje.slice(0, 7) } }, select: { dia: true, treinoId: true } });
  for (const { chave, dia, peso } of await banco.carga.findMany({ where: { alunoId: a.id }, orderBy: { dia: "desc" } })) {
    const c = cargas[chave] ??= { pontos: [] };
    c.pontos.unshift([dia, peso]); // ALN-12: do mais antigo ao mais novo
    if (dia === hoje) c.hoje = peso; else c.ultima ??= { peso, dia };
  }
  const comCarga = (b) => ({ ...b, exercicios: b.exercicios.map((x) => (temCarga(x.prescricao) && chaveFoto(x.nome) ? { ...x, carga: chaveFoto(x.nome) } : x)) });
  const treinos = await Promise.all(a.treinos.map(async ({ treino: t }) => ({ id: t.id, nome: t.nome.trim() || "Treino", blocos: (await comFotos(banco, a.academia.id, comIcones(soConteudo(limparBlocos(t.blocos)).filter((b) => b.exercicios.some((x) => x.nome.trim()))))).map(comCarga) })));
  return { nome: a.nome.split(" ")[0], academia: a.academia.nome, cor: hexDa(a.academia.cor), cargas, feitos: { hoje: feitos.filter((f) => f.dia === hoje).map((f) => f.treinoId), mes: new Set(feitos.map((f) => f.dia)).size }, treinos: treinos.filter((t) => t.blocos.length) };
}

// ALN-10: só exercício da ficha dele. Vazio apaga a de hoje.
export async function anotarCarga(banco, { publico, chave, peso: v }, { agora = new Date() } = {}) {
  const peso = lerPeso(v), a = await peloLink(banco, publico);
  if (!a) return { erro: "Este link não vale mais. Peça outro para o seu professor." };
  if (peso === null) return { erro: "Use só o número, como 42,5." };
  const x = a.treinos.flatMap(({ treino }) => limparBlocos(treino.blocos)).flatMap((b) => b.exercicios).find((y) => texto(chave) && chaveFoto(y.nome) === chave);
  if (!x) return { erro: "Este exercício saiu da ficha. Abra a página de novo." };
  const dia = noFuso(agora, a.academia.fuso).data, onde = { alunoId: a.id, chave };
  if (!peso) { await banco.carga.deleteMany({ where: { ...onde, dia } }); return { ok: true }; }
  await banco.carga.upsert({ where: { alunoId_chave_dia: { ...onde, dia } }, create: { ...onde, dia, nome: x.nome.trim(), peso }, update: { peso, nome: x.nome.trim() } });
  const velhas = await banco.carga.findMany({ where: onde, orderBy: { dia: "desc" }, skip: L.cargas, select: { dia: true } });
  if (velhas.length) await banco.carga.deleteMany({ where: { ...onde, dia: { in: velhas.map((c) => c.dia) } } });
  return { ok: true };
}
// ARE-06. Marca ou desmarca o treino de hoje.
export async function terminarTreino(banco, { publico, treino, desfaz }, { agora = new Date() } = {}) {
  const a = await peloLink(banco, publico);
  if (!a) return { erro: "Este link não vale mais. Peça outro para o seu professor." };
  const t = a.treinos.find((x) => x.treino.id === treino)?.treino;
  if (!t) return { erro: "Este treino saiu da ficha. Abra a página de novo." };
  const chave = { alunoId: a.id, dia: noFuso(agora, a.academia.fuso).data, treinoId: t.id };
  if (desfaz === true) await banco.treinoFeito.deleteMany({ where: chave });
  else await banco.treinoFeito.createMany({ data: [{ ...chave, nome: t.nome.trim() || "Treino" }], skipDuplicates: true });
  return { ok: true };
}
// ALN-11
export async function cargasDoAluno(banco, ator, { id }, { agora = new Date() } = {}) {
  const { fuso } = await banco.academia.findUnique({ where: { id: ator.academiaId }, select: { fuso: true } });
  const mes = noFuso(new Date(agora.getTime() - 29 * 86_400_000), fuso).data, dias = await banco.treinoFeito.findMany({ where: { aluno: { id: texto(id), academiaId: ator.academiaId }, dia: { gte: mes } }, distinct: ["dia"], select: { dia: true } });
  const l = await banco.carga.findMany({ where: { aluno: { id: texto(id), academiaId: ator.academiaId } }, orderBy: { dia: "desc" } }), m = new Map();
  for (const c of l) {
    const x = m.get(c.chave) ?? { nome: c.nome, ultima: c.peso, dia: c.dia, maior: 0, vezes: 0, pontos: [] };
    x.maior = Math.max(x.maior, c.peso); x.vezes++; x.pontos.unshift([c.dia, c.peso]); m.set(c.chave, x);
  }
  return { ok: true, treinou: dias.length, cargas: [...m.values()].sort((a, b) => (b.dia > a.dia) - (b.dia < a.dia) || a.nome.localeCompare(b.nome, "pt-BR")) };
}
