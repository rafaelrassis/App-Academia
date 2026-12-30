import { soEdita } from "./permissao.js";
import { completo, copiarBlocos, LIMITE, limparBlocos, mesmoConteudo, semMarca, TRAVAS } from "../treino.js";
import { gravarEnvio, travarTreino } from "./envios.js";
import { limparNome } from "./validacao.js";

const NAO_ACHOU = "Esse bloco não está mais na lista. Feche e abra de novo.";
const DIA = 86_400_000;
const texto = (v) => (typeof v === "string" ? v : "");
const chaveNome = (nome) => nome.toLowerCase(); // BLO-05
const COM_NOMES = { por: { select: { nome: true } }, mudadoPor: { select: { nome: true } } };

// BLO-06: a gestão mexe em todos; o professor, só nos que salvou e sem trava.
const pode = (ator, b) => ator.papel === "GESTAO" || (b.porId === ator.id && !b.trava);
const seus = (ator) => ({ academiaId: ator.academiaId, ...(ator.papel !== "GESTAO" && { porId: ator.id, trava: null }) });

// O que faz dois blocos serem iguais, sem nome, ids nem trava.
const parteDe = ({ formato, minutos, forca, descanso, exercicios }) => ({ formato, minutos: minutos ?? null, forca: forca ?? null, descanso: descanso ?? null, exercicios: exercicios.map(({ nome, prescricao, eq }) => ({ nome, prescricao, eq: eq ?? null })) });
const marca = (b) => { const p = parteDe(b); return JSON.stringify([p.formato, p.minutos, p.forca, p.descanso, p.exercicios.map((x) => [x.nome, x.prescricao, x.eq])]); };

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
  const { count } = await banco.blocoSalvo.updateMany({ where: { id: igual.id, removidoEm: null, ...seus(ator) }, data: { ...dados, antes: [parteDe(igual), ...igual.antes].slice(0, 5), ...(b.trava && { trava: b.trava }) } });
  return count ? { ok: true, trocou: true, id: igual.id } : { erro: NAO_ACHOU };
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

// ---- Atualizar nos treinos que usam (BLO-18 a 20) ----
// A cópia sabe de que bloco veio; a de antes desta função, ou a importada, é achada pelo nome.
const usa = (b, s) => (b.salvo ? b.salvo === s.id : chaveNome(b.nome.trim()) === s.chave);
const emDia = (b, s) => b.nome.trim() === s.nome && (b.trava ?? "") === (s.trava ?? "") && marca(b) === marca(s);
const daVez = (ator, blocos, s) => blocos.filter((b) => usa(b, s) && !emDia(b, s) && (ator.papel === "GESTAO" || !b.trava)); // BLO-11
const acharSalvo = async (banco, ator, id) => {
  const s = await banco.blocoSalvo.findFirst({ where: { id: texto(id), academiaId: ator.academiaId, removidoEm: null } });
  return !s ? { erro: NAO_ACHOU } : pode(ator, s) ? { s } : { erro: "Só quem salvou o bloco ou a gestão atualiza os treinos." };
};

export async function usosDoBloco(banco, ator, { id, menos }) {
  const { s, erro } = await acharSalvo(banco, ator, id);
  if (erro) return { erro };
  const antigas = new Set([marca(s), ...s.antes.map(marca)]);
  const l = await banco.treino.findMany({ where: { academiaId: ator.academiaId, arquivadoEm: null, NOT: { id: texto(menos) } }, select: { id: true, nome: true, versao: true, blocos: true, envioAtualId: true } });
  const usos = l.map((t) => ({ t, alvos: daVez(ator, limparBlocos(t.blocos) ?? [], s) })).filter((u) => u.alvos.length).map(({ t, alvos }) => ({
    id: t.id, nome: t.nome.trim() || "Sem nome", versao: t.versao, enviado: !!t.envioAtualId, ligado: alvos.every((b) => b.salvo), igual: alvos.every((b) => antigas.has(marca(b)) && chaveNome(b.nome.trim()) === s.chave),
  }));
  return { usos: usos.sort((a, b) => b.igual - a.igual || a.nome.localeCompare(b.nome, "pt-BR", { numeric: true })) };
}

// `treinos`: [{ id, versao }], com a versão que a pessoa viu. Com `enviar`, vai para a TV só o que não tinha outra mudança esperando.
export async function atualizarUsos(banco, ator, { id, treinos, enviar }, { agora = new Date() } = {}) {
  if (!Array.isArray(treinos) || !treinos.length) return { erro: "Marque pelo menos um treino." };
  if (treinos.length > 1000) return { erro: "São treinos demais de uma vez." };
  const versoes = new Map(treinos.map((t) => [texto(t?.id), t?.versao]));
  return banco.$transaction(async (tx) => {
    const { s, erro } = await acharSalvo(tx, ator, id);
    if (erro) return { erro };
    const r = { ok: true, mudou: 0, enviados: 0, pulados: [] };
    for (const [treino, versao] of [...versoes].sort(([a], [b]) => a.localeCompare(b))) { // sempre na mesma ordem: duas pessoas não se travam
      const t = await travarTreino(tx, ator, treino);
      if (!t || t.arquivadoEm) continue;
      const blocos = limparBlocos(t.blocos), alvos = new Set(daVez(ator, blocos, s));
      if (t.versao !== versao) { r.pulados.push(t.nome.trim() || "Sem nome"); continue; }
      if (!alvos.size) continue;
      const novos = blocos.map((b) => {
        if (!alvos.has(b)) return b;
        const [{ solto, ...c }] = copiarBlocos([{ nome: s.nome, formato: s.formato, minutos: s.minutos, ...(s.forca && { forca: s.forca }), ...(s.descanso && { descanso: s.descanso }), exercicios: s.exercicios, salvo: s.id, ...(s.trava && { trava: s.trava }) }]);
        return { ...c, id: b.id, ...(solto && (!b.trava || b.solto) && { solto }) }; // BLO-10
      });
      const emDiaNaTV = t.envioAtual && mesmoConteudo(t, t.envioAtual);
      const depois = await tx.treino.update({ where: { id: t.id }, data: { blocos: limparBlocos(novos), versao: { increment: 1 }, mudadoEm: agora, mudadoPorId: ator.id }, include: { envioAtual: true } });
      r.mudou++;
      if (enviar === true && !soEdita(ator) && emDiaNaTV && !(await gravarEnvio(tx, ator, depois, { versao: depois.versao }, agora)).erro) r.enviados++;
    }
    return r;
  }, { timeout: 30_000 });
}
