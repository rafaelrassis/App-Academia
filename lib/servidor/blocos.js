import { completo, LIMITE, limparBlocos, semMarca, TRAVAS } from "../treino.js";
import { limparNome } from "./validacao.js";

const NAO_ACHOU = "Esse bloco não está mais na lista. Feche e abra de novo.";
const DIA = 86_400_000;
const texto = (v) => (typeof v === "string" ? v : "");
const chaveNome = (nome) => nome.toLowerCase(); // BLO-05
const COM_NOMES = { por: { select: { nome: true } }, mudadoPor: { select: { nome: true } } };

// BLO-06: a gestão mexe em todos; o professor, só nos que salvou e sem trava.
const pode = (ator, b) => ator.papel === "GESTAO" || (b.porId === ator.id && !b.trava);
const seus = (ator) => ({ academiaId: ator.academiaId, ...(ator.papel !== "GESTAO" && { porId: ator.id, trava: null }) });

// BLO-01 e BLO-17
export async function listarBlocos(banco, ator) {
  const l = await banco.blocoSalvo.findMany({ where: { academiaId: ator.academiaId, removidoEm: null }, include: COM_NOMES });
  return l.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")).map((b) => ({
    id: b.id, nome: b.nome, formato: b.formato, minutos: b.minutos, forca: b.forca, descanso: b.descanso, exercicios: b.exercicios, trava: b.trava ?? "", pode: pode(ator, b),
    por: b.por.nome, salvoEm: b.salvoEm, mudou: b.mudadoEm > b.salvoEm ? { por: b.mudadoPor.nome, em: b.mudadoEm } : null,
  }));
}

// `substituir`: o id do bloco que a pessoa confirmou trocar.
export async function salvarBloco(banco, ator, { bloco, substituir }, { agora = new Date() } = {}) {
  const [b] = limparBlocos([bloco]) ?? [];
  if (!b) return { erro: "Não deu para salvar: algo está fora do formato." };
  if (!completo(b)) return { erro: "Dê um nome ao bloco e a todos os exercícios antes de salvar." }; // BLO-02
  const gestao = ator.papel === "GESTAO";
  if (b.trava && !gestao) return { erro: "Bloco travado pela gestão não pode ser salvo." }; // BLO-11
  const nome = limparNome(b.nome);
  const dados = { nome, formato: b.formato, minutos: b.minutos, forca: b.forca ?? null, descanso: b.descanso ?? null, exercicios: b.exercicios.map(semMarca), mudadoPorId: ator.id, mudadoEm: agora };
  const onde = { academiaId: ator.academiaId, chave: chaveNome(nome) };
  const igual = await banco.blocoSalvo.findFirst({ where: onde, include: COM_NOMES });
  if (!igual) {
    if ((await banco.blocoSalvo.count({ where: { academiaId: ator.academiaId, removidoEm: null } })) >= LIMITE.salvos) return { erro: `A academia já tem ${LIMITE.salvos} blocos salvos. Remova algum para salvar outro.` };
    try {
      await banco.blocoSalvo.create({ data: { ...onde, ...dados, trava: b.trava ?? null, porId: ator.id, salvoEm: agora } });
      return { ok: true };
    } catch (e) {
      if (e.code !== "P2002") throw e;
      return salvarBloco(banco, ator, { bloco, substituir }, { agora }); // outra pessoa salvou o mesmo nome agora
    }
  }
  if (!pode(ator, igual)) return { erro: `Já existe um bloco ${igual.trava ? "travado pela gestão" : `de ${igual.por.nome}`} com esse nome. Use outro nome.` };
  if (substituir !== igual.id) return { existe: { id: igual.id, nome: igual.nome, por: igual.por.nome } };
  const { count } = await banco.blocoSalvo.updateMany({ where: { id: igual.id, removidoEm: null, ...seus(ator) }, data: { ...dados, ...(b.trava && { trava: b.trava }) } });
  return count ? { ok: true, trocou: true } : { erro: NAO_ACHOU };
}

// BLO-08 e BLO-11
export async function travarBloco(banco, ator, { id, trava }, { agora = new Date() } = {}) {
  if (ator.papel !== "GESTAO") return { erro: "Só a gestão muda a trava." };
  if (!TRAVAS.some(([v]) => v === trava)) return { erro: "Escolha o que o professor pode fazer." };
  const { count } = await banco.blocoSalvo.updateMany({
    where: { id: texto(id), academiaId: ator.academiaId, removidoEm: null }, data: { trava: trava || null, mudadoPorId: ator.id, mudadoEm: agora },
  });
  return count ? { ok: true } : { erro: NAO_ACHOU };
}

// BLO-07: fica guardado por um dia, para desfazer.
export async function removerBloco(banco, ator, { id }, { agora = new Date() } = {}) {
  await banco.blocoSalvo.deleteMany({ where: { academiaId: ator.academiaId, removidoEm: { lt: new Date(agora.getTime() - DIA) } } });
  const { count } = await banco.blocoSalvo.updateMany({ where: { id: texto(id), removidoEm: null, ...seus(ator) }, data: { removidoEm: agora, chave: null } });
  return count ? { ok: true } : { erro: NAO_ACHOU };
}

export async function restaurarBloco(banco, ator, { id }) {
  const b = await banco.blocoSalvo.findFirst({ where: { id: texto(id), removidoEm: { not: null }, ...seus(ator) } });
  if (!b) return { erro: NAO_ACHOU };
  try {
    await banco.blocoSalvo.update({ where: { id: b.id }, data: { removidoEm: null, chave: chaveNome(b.nome) } });
    return { ok: true };
  } catch (e) {
    if (e.code !== "P2002") throw e;
    return { erro: `Já existe outro bloco com o nome ${b.nome}.` };
  }
}
