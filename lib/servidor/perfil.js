// Perfil de cada pessoa (ACE-28).
import { lerImagem } from "./imagem.js";
import { erroNome, limparNome } from "./validacao.js";
import { comAcesso } from "./unidades.js";
import { LIMITE_PERFIL as L } from "../foto.js";

export async function salvarPerfil(banco, ator, dados) {
  const nome = limparNome(dados.nome), cref = limparNome(dados.cref).toUpperCase();
  const erro = erroNome(nome);
  if (erro) return { erro };
  if (cref && (cref.length > L.cref || !/^[\dA-Z./\- ]*\d[\dA-Z./\- ]*$/.test(cref))) return { erro: "Confira o CREF. Exemplo: 012345-G/SP." };
  await banco.conta.update({ where: { id: ator.id }, data: { nome, cref } });
  return { ok: true };
}

// `v` em base64 troca; null tira.
export async function salvarFotoDaConta(banco, ator, v) {
  const imagem = v === null ? null : lerImagem(v, { foto: L.bytes });
  if (v !== null && !imagem) return { erro: "Não deu para usar essa foto. Escolha outra." };
  return banco.$transaction(async (tx) => {
    // Dois envios ao mesmo tempo: um espera o outro.
    await tx.$queryRaw`SELECT id FROM "Conta" WHERE id = ${ator.id} FOR UPDATE`;
    await tx.fotoDeConta.deleteMany({ where: { contaId: ator.id } });
    if (imagem) await tx.fotoDeConta.create({ data: { contaId: ator.id, dados: imagem.dados } });
    return { ok: true };
  });
}

// Só para quem é da mesma academia.
export const fotoDaConta = (banco, ator, id) => banco.fotoDeConta.findFirst({ where: { id: String(id), conta: comAcesso(ator.academiaId) }, select: { dados: true } });
