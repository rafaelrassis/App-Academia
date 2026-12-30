// Alunos sem login (spec 19).
import { randomBytes } from "node:crypto";
import { LIMITE_ALUNO as L, lerTelefone } from "../aluno.js";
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
export const arquivarAluno = (banco, ator, { id, volta }, { agora = new Date() } = {}) => mudar(banco, ator, id, { arquivadoEm: volta === true ? null : agora }); // ALN-06
export const apagarAluno = (banco, ator, { id }) => travarGestao(banco, ator, async (tx) => ((await tx.aluno.deleteMany({ where: { id: texto(id), academiaId: ator.academiaId } })).count ? { ok: true } : { erro: NAO_ACHOU }));

// ALN-04: o que o aluno vê. null quando o link não vale.
export async function fichaDoAluno(banco, publico) {
  if (!/^[0-9a-f]{24}$/.test(texto(publico))) return null;
  const a = await banco.aluno.findUnique({ where: { publico }, include: { academia: { select: { id: true, nome: true, cor: true } }, treinos: { where: { treino: { arquivadoEm: null } }, orderBy: { ordem: "asc" }, select: { treino: { select: { id: true, nome: true, blocos: true } } } } } });
  if (!a || a.arquivadoEm) return null;
  const treinos = await Promise.all(a.treinos.map(async ({ treino: t }) => ({ id: t.id, nome: t.nome.trim() || "Treino", blocos: await comFotos(banco, a.academia.id, comIcones(soConteudo(limparBlocos(t.blocos)).filter((b) => b.exercicios.some((x) => x.nome.trim())))) })));
  return { nome: a.nome.split(" ")[0], academia: a.academia.nome, cor: hexDa(a.academia.cor), treinos: treinos.filter((t) => t.blocos.length) };
}
