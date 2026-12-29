import { chaveFoto, LIMITE_FOTO as L } from "../foto.js";
import { LIMITE } from "../treino.js";
import { lerImagem } from "./imagem.js";
import { limparNome } from "./validacao.js";

// Chave do nome para o id da imagem. Sem nomes, todas as da academia.
export async function lerFotos(banco, academiaId, nomes) {
  const l = await banco.fotoExercicio.findMany({ where: { academiaId, ...(nomes && { chave: { in: [...new Set(nomes.map(chaveFoto))] } }) }, select: { id: true, chave: true } });
  return Object.fromEntries(l.map((f) => [f.chave, f.id]));
}

// IMG-10: os que faltam primeiro, e os mais usados antes.
export async function listarExercicios(banco, ator) {
  const { academiaId } = ator;
  const [treinos, fotos] = await Promise.all([
    banco.treino.findMany({ where: { academiaId, arquivadoEm: null }, select: { blocos: true }, orderBy: { mudadoEm: "desc" } }),
    banco.fotoExercicio.findMany({ where: { academiaId }, select: { id: true, chave: true, nome: true } }),
  ]);
  const l = new Map(fotos.map((f) => [f.chave, { chave: f.chave, nome: f.nome, foto: f.id, treinos: 0 }]));
  for (const { blocos } of treinos) {
    const neste = new Set();
    for (const x of blocos.flatMap((b) => b.exercicios)) {
      const chave = chaveFoto(x.nome);
      if (!chave || neste.has(chave)) continue;
      neste.add(chave);
      if (!l.has(chave)) l.set(chave, { chave, nome: x.nome.trim(), foto: null, treinos: 0 });
      l.get(chave).treinos++;
    }
  }
  return [...l.values()].sort((a, b) => !!a.foto - !!b.foto || b.treinos - a.treinos || a.nome.localeCompare(b.nome, "pt-BR"));
}

// IMG-02: qualquer papel. Trocar cria outro id, porque a TV guarda cada endereço para sempre.
export async function salvarFoto(banco, ator, { nome: n, imagem: v }) {
  const nome = limparNome(n), chave = chaveFoto(nome), { academiaId } = ator;
  if (!chave || nome.length > LIMITE.exercicio) return { erro: "Dê um nome ao exercício antes de pôr a imagem." };
  const imagem = v === null ? null : lerImagem(v, L);
  if (v !== null && !imagem) return { erro: "Não deu para usar essa imagem. Escolha outra." };
  return banco.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Academia" WHERE id = ${academiaId} FOR UPDATE`;
    await tx.fotoExercicio.deleteMany({ where: { academiaId, chave } });
    if (!imagem) return { ok: true, id: null };
    if (await tx.fotoExercicio.count({ where: { academiaId } }) >= L.quantas) return { erro: `A academia já tem ${L.quantas} imagens. Tire alguma para pôr outra.` };
    const { id } = await tx.fotoExercicio.create({ data: { academiaId, chave, nome, ...imagem }, select: { id: true } });
    return { ok: true, id };
  });
}
export const fotoDoExercicio = (banco, id) => banco.fotoExercicio.findUnique({ where: { id: String(id) }, select: { dados: true, tipo: true } });
