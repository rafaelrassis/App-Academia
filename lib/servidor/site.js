// Site da academia (spec 20).
import { hexDa, tintaDe } from "../aparencia.js";
import { lerTelefone } from "../aluno.js";
import { noFuso } from "../horario.js";
import { enderecoVale, horarioEmLinhas, lerInstagram, LIMITE_SITE as L } from "../site.js";
import { limparBlocos, soConteudo } from "../treino.js";
import { travarGestao } from "./contas.js";
import { comAcesso } from "./unidades.js";
import { limparNome } from "./validacao.js";

const PUBLICO = (academiaId, ids) => ({ AND: [{ id: { in: ids } }, comAcesso(academiaId, { situacao: "ATIVA" })] }); // SIT-04 e 06
export const lerSite = (banco, ator) => banco.site.findUnique({ where: { academiaId: ator.academiaId } });

export async function salvarSite(banco, ator, d) {
  const endereco = String(d.endereco ?? "").trim().toLowerCase(), frase = limparNome(d.frase), onde = limparNome(d.onde), sobre = typeof d.sobre === "string" ? d.sobre.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim() : "";
  const whatsapp = lerTelefone(d.whatsapp), instagram = lerInstagram(d.instagram), { academiaId } = ator;
  if (!enderecoVale(endereco)) return { erro: "O endereço usa letras minúsculas, números e hífen, de 3 a 40." };
  if (frase.length > L.frase || onde.length > L.onde || sobre.length > L.sobre) return { erro: "Algum texto passou do tamanho." };
  if (whatsapp === null) return { erro: "Confira o WhatsApp: DDD e número, como (11) 99999-8888." };
  if (instagram === null) return { erro: "Confira o Instagram. Exemplo: @suaacademia." };
  const capaId = typeof d.capaId === "string" && d.capaId ? d.capaId : null, pedidos = (Array.isArray(d.professores) ? d.professores : []).filter((x) => typeof x === "string").slice(0, 50);
  try {
    return await travarGestao(banco, ator, async (tx) => {
      if (capaId && !(await tx.fundo.findFirst({ where: { id: capaId, academiaId } }))) return { erro: "Essa imagem não está mais na lista. Escolha outra." };
      const professores = (await tx.conta.findMany({ where: PUBLICO(academiaId, pedidos), select: { id: true } })).map((c) => c.id);
      const dados = { endereco, frase, sobre, onde, whatsapp, instagram, capaId, horario: d.horario === true, treino: d.treino === true, interesse: d.interesse === true, professores, noAr: d.noAr === true };
      await tx.site.upsert({ where: { academiaId }, create: { academiaId, ...dados }, update: dados });
      return { ok: true };
    });
  } catch (e) {
    if (e.code === "P2002") return { erro: "Esse endereço já é de outra academia. Escolha outro." };
    throw e;
  }
}

// O que a página mostra. Fora do ar, só para a gestão dela, na prévia (SIT-05).
export async function abrirSite(banco, endereco, { agora = new Date(), previaDe } = {}) {
  const s = enderecoVale(endereco) && (await banco.site.findUnique({ where: { endereco }, include: { academia: true } }));
  if (!s || (!s.noAr && !(previaDe?.papel === "GESTAO" && previaDe.situacao === "ATIVA" && previaDe.academiaId === s.academiaId))) return null;
  const { academia: a, academiaId } = s, hoje = noFuso(agora, a.fuso).data;
  const [professores, treinos] = await Promise.all([
    s.professores.length ? banco.conta.findMany({ where: PUBLICO(academiaId, s.professores), select: { id: true, nome: true, cref: true, foto: { select: { id: true } } }, orderBy: { nome: "asc" } }) : [],
    s.treino ? banco.treino.findMany({ where: { academiaId, arquivadoEm: null, dias: { some: { data: hoje } } }, select: { id: true, nome: true, blocos: true }, orderBy: { nome: "asc" } }) : [],
  ]);
  return {
    noAr: s.noAr, nome: a.nome, cor: hexDa(a.cor), sobreCor: tintaDe(hexDa(a.cor), "claro").sobre, letra: tintaDe(hexDa(a.cor), "#0c0d10").letra, logo: a.logoId, placa: a.logoPlaca, capa: s.capaId, frase: s.frase, sobre: s.sobre, onde: s.onde, whatsapp: s.whatsapp, instagram: s.instagram, interesse: s.interesse,
    horario: s.horario ? horarioEmLinhas(a.funcionamento) : [], professores,
    treinos: treinos.map((t) => ({ id: t.id, nome: t.nome.trim() || "Treino", blocos: soConteudo(limparBlocos(t.blocos)) })),
  };
}
// Critério 2: a foto só abre de quem foi escolhido, com o site no ar.
export async function fotoNoSite(banco, id) {
  const f = await banco.fotoDeConta.findUnique({ where: { id: String(id) }, select: { dados: true, contaId: true } });
  if (!f) return null;
  const sites = await banco.site.findMany({ where: { noAr: true, professores: { has: f.contaId } }, select: { academiaId: true } });
  for (const { academiaId } of sites) if (await banco.conta.findFirst({ where: PUBLICO(academiaId, [f.contaId]), select: { id: true } })) return f;
  return null;
}
