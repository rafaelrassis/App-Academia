import { anotar } from "./erros.js";
import { randomInt } from "node:crypto";
import { hashCodigo, novoCodigo } from "./senha.js";
import { reservarTentativa } from "./acesso.js";
import { SO_GESTAO, travarGestao } from "./contas.js";
import { comecarTeste, estaPausada, limiteDeTVs } from "./cobranca.js";
import { limparNome } from "./validacao.js";
import { USOS } from "../anuncio.js";
import { aulaParaTela, viva } from "../aula.js";
import { horaDeAvisar } from "./celular.js";
import { contarVistos } from "./exibicoes.js";
import { chaveFoto } from "../foto.js";
import { lerFotos } from "./fotos.js";
import { caraVisual, hexDa } from "../aparencia.js";
import { comIcones } from "../equipamento.js";
import { deslocamento } from "../horario.js";
import { qrDaTV } from "./qr.js";
import { escuta } from "./aviso.js";
import { COM_AULA, CONFERE, estaConectada, mostrando, mostrandoNaAcademia } from "./noar.js";

const VALIDADE = 10 * 60_000; // CON-02
const GRAVAR_A_CADA = 5_000;
const ESPERA = { aula: 1500, fechada: 30_000 }; // sempre abaixo dos 60 s da CON-13
const VIGILIAS = ["trava", "video", "nao"]; // CON-26
const SONS = ["FUNCIONANDO", "SEM_SOM", "NAO_ATIVADO"]; // CON-10
const ERRO_CODIGO = "Código não encontrado. Confira o número na TV."; // CON-04
const ERRO_TV = "Não encontramos essa TV. Atualize a página.";
const texto = (v) => (typeof v === "string" ? v : "");

const sorteado = (agora) => ({ codigo: String(randomInt(1e6)).padStart(6, "0"), expiraEm: new Date(agora.getTime() + VALIDADE) });

// O número pode já estar em outra TV: sorteia de novo.
async function semRepetir(gravar) {
  for (let i = 0; ; i++) {
    try { return await gravar(); } catch (e) { if (e.code !== "P2002" || i >= 5) throw e; }
  }
}

// `acorda`: em quantos ms a TV volta sem ser avisada. Meia em meia hora pelo relógio, para as TVs
// da academia virem juntas e o banco descansar no resto do tempo.
function ouvir(chaveHash, agora, mudaEm) {
  const e = escuta(chaveHash);
  return e && { escuta: e, acorda: Math.max(1000, Math.min(CONFERE - (agora.getTime() % CONFERE), mudaEm - agora) + 300) };
}

// Única conversa da TV com o servidor: diz como ela está e recebe o que mostrar.
export async function sinal(banco, dados, { agora = new Date(), esquecida } = {}) {
  const chave = texto(dados?.chave);
  const chaveHash = hashCodigo(chave);
  const acharTV = () => banco.tV.findUnique({ where: { chaveHash }, include: { academia: true, ...COM_AULA } });

  let tv = chave && (await acharTV());
  if (!tv) {
    let atual = chave && (await banco.codigoTV.findUnique({ where: { chaveHash } }));
    // Entre as duas leituras a gestão pode ter conectado esta TV.
    if (chave && !atual) tv = await acharTV();
    if (!tv) {
      if (atual && atual.expiraEm <= agora) {
        await semRepetir(() => banco.codigoTV.updateMany({ where: { chaveHash, expiraEm: { lte: agora } }, data: sorteado(agora) }));
        atual = await banco.codigoTV.findUnique({ where: { chaveHash } });
      }
      let entregue = chave;
      if (!atual) {
        const nova = novoCodigo();
        entregue = nova.codigo;
        await banco.codigoTV.deleteMany({ where: { expiraEm: { lt: new Date(agora.getTime() - 24 * 60 * 60_000) } } });
        atual = await semRepetir(() => banco.codigoTV.create({ data: { chaveHash: nova.hash, ...sorteado(agora) } }));
      }
      return { estado: "codigo", chave: entregue, codigo: atual.codigo, restam: Math.ceil((atual.expiraEm - agora) / 1000), ...ouvir(chave ? chaveHash : hashCodigo(entregue), agora, atual.expiraEm) };
    }
  }

  const som = SONS.includes(dados.som) ? dados.som : tv.som;
  const vigilia = VIGILIAS.includes(dados.vigilia) ? dados.vigilia : tv.vigilia;
  if (som !== tv.som || vigilia !== tv.vigilia || agora - tv.vistaEm >= GRAVAR_A_CADA) {
    await banco.tV.updateMany({ where: { id: tv.id }, data: { som, vigilia, vistaEm: agora } });
  }
  if (dados.vistos) await contarVistos(banco, tv, dados.vistos, { agora }).catch((e) => anotar("exibições", e, { banco })); // a tela da TV não depende disto
  const { aula } = tv, avisa = viva(aula, agora) && horaDeAvisar(aula);
  if (avisa && avisa <= agora) esquecida?.(aula.id); // AUL-37
  if (await estaPausada(banco, tv.academia, { agora })) { // COB-14: só o nome da academia
    const casa = { ...tv.academia, recado: "", recadoAte: null, qrTreino: false };
    return { estado: "conectada", nome: tv.nome, ...caraDa(casa, agora, tv), som, conteudo: { tipo: "academia" }, espera: ESPERA.fechada, ...ouvir(chaveHash, agora, new Date(agora.getTime() + CONFERE)) };
  }
  const { mudaEm, ...conteudo } = await conteudoParaTela(banco, tv, agora, dados.tem);
  // Fora da aula a TV pergunta menos: o plano grátis da Vercel não aguenta 1,5 s o dia todo.
  return { estado: "conectada", nome: tv.nome, ...caraDa(tv.academia, agora, tv), som, conteudo, espera: ESPERA[conteudo.tipo] ?? 4000, ...ouvir(chaveHash, agora, tv.academia.recadoAte > agora ? new Date(Math.min(mudaEm, tv.academia.recadoAte)) : mudaEm) };
}

// Aparência (spec 12). O relógio usa a hora do servidor no fuso da academia, não a da TV.
export const caraDa = (casa, agora, tv) => ({ academia: casa.nome, cara: { recado: casa.recadoAte > agora ? casa.recadoHora : casa.recado, ...(casa.recadoAte > agora && { naHora: true }), ...(casa.qrTreino && tv && { qr: qrDaTV(tv.publico) }), ...(casa.porBloco !== 20 && { porBloco: casa.porBloco }), ...(casa.aSeguir !== 10 && { aSeguir: casa.aSeguir }), ...(casa.logoId && { logo: casa.logoId, placa: casa.logoPlaca }), ...caraVisual(tv?.cara ? { ...casa, ...tv.cara } : casa), fuso: deslocamento(agora, casa.fuso) } });

// O que desenhar. Se a TV já tem esse envio, os blocos não vão de novo.
export async function conteudoParaTela(banco, tv, agora, tem) {
  const [c] = await mostrando(banco, [tv], agora, tv.academia);
  return { ...(await desenho(banco, c, tem)), mudaEm: c.mudaEm };
}
// IMG-01 e 05
export async function comFotos(banco, academiaId, blocos) {
  const fotos = await lerFotos(banco, academiaId, blocos.flatMap((b) => b.exercicios.map((x) => x.nome)));
  return blocos.map((b) => ({ ...b, exercicios: b.exercicios.map((x) => { const foto = fotos[chaveFoto(x.nome)]; return foto ? { ...x, foto } : x; }) }));
}
async function desenho(banco, c, tem) {
  if (c.aula) {
    const estado = aulaParaTela(c.aula);
    if (c.envioId === tem) return { tipo: "aula", envio: c.envioId, estado };
    const { blocos } = await banco.aula.findUnique({ where: { id: c.aula.id }, select: { blocos: true } });
    return { tipo: "aula", envio: c.envioId, estado, nome: c.nome, blocos: await comFotos(banco, c.tv.academiaId, comIcones(blocos)) };
  }
  if (c.fechada !== undefined) return { tipo: "fechada", abre: c.fechada };
  if (c.anuncios && !c.treinoId) return { tipo: "propaganda", envio: c.envioId, ...(c.envioId !== tem && { anuncios: c.anuncios }) };
  if (!c.treinoId) return { tipo: "academia" };
  if (c.envioId === tem) return { tipo: "treino", envio: c.envioId };
  const l = await banco.envio.findMany({ where: { id: { in: c.versoes } } });
  const [um, ...outros] = c.versoes.map((id) => l.find((e) => e.id === id)).filter(Boolean).map(({ nome, blocos, duasTelas, umBloco }) => ({ nome, blocos: comIcones(blocos), duasTelas, ...(umBloco && { umBloco }) }));
  return { tipo: "treino", envio: c.envioId, ...(c.anuncios && { anuncios: c.anuncios, base: c.base }), ...um, ...(outros.length && { segundos: c.segundos, ...(c.juntos && { juntos: true }), vezes: [um, ...outros] }) };
}

// ALU-02 a 04: o que o aluno vê, sem conta. null quando o endereço não vale.
export async function treinoNoCelular(banco, publico, { agora = new Date() } = {}) {
  const tv = await banco.tV.findUnique({ where: { publico: texto(publico) }, include: { academia: true, ...COM_AULA } });
  if (!tv?.academia.qrTreino) return null;
  if (await estaPausada(banco, tv.academia, { agora })) return { academia: tv.academia.nome, cor: hexDa(tv.academia.cor), treinos: [] };
  const [c] = await mostrando(banco, [tv], agora, tv.academia);
  let l = [];
  if (c.aula) l = [{ id: c.envioId, nome: c.nome, blocos: (await banco.aula.findUnique({ where: { id: c.aula.id }, select: { blocos: true } })).blocos }];
  else if (c.treinoId) {
    const envios = await banco.envio.findMany({ where: { id: { in: c.versoes } }, select: { id: true, nome: true, blocos: true } });
    l = c.versoes.map((id) => envios.find((e) => e.id === id)).filter(Boolean);
  }
  return { academia: tv.academia.nome, cor: hexDa(tv.academia.cor), treinos: await Promise.all(l.map(async (t) => ({ ...t, blocos: await comFotos(banco, tv.academiaId, comIcones(t.blocos)) }))) };
}

const erroNome = (nome) => (!nome || nome.length > 40 ? "Informe o nome da TV, com até 40 letras." : null);
const nomeUsado = (tx, academiaId, nome, menos) =>
  tx.tV.findFirst({ where: { academiaId, nome: { equals: nome, mode: "insensitive" }, NOT: { id: menos } }, select: { id: true } });
const erroUsado = "Já existe uma TV com esse nome.";

export async function conectarTV(banco, ator, dados, { agora = new Date() } = {}) {
  if (ator.papel !== "GESTAO") return { erro: SO_GESTAO };
  const nome = limparNome(dados.nome);
  const erro = erroNome(nome);
  if (erro) return { erro };
  const codigo = texto(dados.codigo).replace(/\D/g, "");
  const tentativa = `tv:${ator.id}`; // CON-07
  if (!(await reservarTentativa(banco, tentativa, agora))) return { erro: "Muitas tentativas. Espere 15 minutos e tente de novo." };

  return travarGestao(banco, ator, async (tx) => {
    // Antes do código, para ele continuar valendo depois de desconectar uma TV.
    const limite = await limiteDeTVs(tx, ator.academiaId); // CON-23 e COB-02
    if ((await tx.tV.count({ where: { academiaId: ator.academiaId } })) >= limite) return { erro: `A academia pode ter até ${limite} ${limite === 1 ? "TV" : "TVs"}. Desconecte uma para conectar outra.` };
    const achado = await tx.codigoTV.findFirst({ where: { codigo, expiraEm: { gt: agora } } });
    if (!achado) return { erro: ERRO_CODIGO };
    await tx.tentativaLogin.deleteMany({ where: { email: tentativa } });
    if (await nomeUsado(tx, ator.academiaId, nome)) return { erro: erroUsado };
    // Quem apaga o código é quem conecta: o segundo celular não acha nada.
    const { count } = await tx.codigoTV.deleteMany({ where: { chaveHash: achado.chaveHash, codigo } });
    if (!count) return { erro: ERRO_CODIGO };
    // ALU-07: a mesma TV de volta fica com o endereço que já está no cartaz.
    const onde = { academiaId_nome: { academiaId: ator.academiaId, nome: nome.toLowerCase() } };
    const antes = await tx.enderecoDeTV.findUnique({ where: onde });
    if (antes) await tx.enderecoDeTV.delete({ where: onde });
    await comecarTeste(tx, ator.academiaId, agora);
    await tx.tV.create({ data: { academiaId: ator.academiaId, nome, chaveHash: achado.chaveHash, vistaEm: agora, ...(antes && { publico: antes.publico }) } });
    return { ok: true };
  });
}

export async function renomearTV(banco, ator, { id, nome: novo }) {
  const nome = limparNome(novo);
  return travarGestao(banco, ator, async (tx) => {
    const erro = erroNome(nome);
    if (erro) return { erro };
    if (await nomeUsado(tx, ator.academiaId, nome, texto(id))) return { erro: erroUsado };
    const { count } = await tx.tV.updateMany({ where: { id: texto(id), academiaId: ator.academiaId }, data: { nome } });
    return count ? { ok: true } : { erro: ERRO_TV };
  });
}

// ADS-16. A aula em andamento segue até o fim; o envio à mão que estava valendo cai.
export async function mudarUso(banco, ator, { id, uso }) {
  if (!USOS.some(([v]) => v === uso)) return { erro: "Escolha o que a TV passa." };
  return travarGestao(banco, ator, async (tx) => {
    const { count } = await tx.tV.updateMany({ where: { id: texto(id), academiaId: ator.academiaId }, data: { uso, manualTreinoId: null, manualMais: [], manualPropaganda: false, manualAte: null } });
    return count ? { ok: true } : { erro: ERRO_TV };
  });
}

// PRO-22
export const mudarJuntos = (banco, ator, { id, juntos }) => travarGestao(banco, ator, async (tx) => {
  const { count } = await tx.tV.updateMany({ where: { id: texto(id), academiaId: ator.academiaId }, data: { juntos: juntos === true } });
  return count ? { ok: true } : { erro: ERRO_TV };
});

export async function desconectarTV(banco, ator, { id }) {
  return travarGestao(banco, ator, async (tx) => {
    const tv = await tx.tV.findFirst({ where: { id: texto(id), academiaId: ator.academiaId } });
    if (!tv) return { erro: ERRO_TV };
    await tx.tV.delete({ where: { id: tv.id } });
    const chave = { academiaId: ator.academiaId, nome: tv.nome.toLowerCase() };
    await tx.enderecoDeTV.upsert({ where: { academiaId_nome: chave }, create: { ...chave, publico: tv.publico }, update: { publico: tv.publico } });
    return { ok: true };
  });
}

// CON-12
export async function listarTVs(banco, ator, { agora = new Date() } = {}) {
  return (await mostrandoNaAcademia(banco, ator.academiaId, agora)).map(({ tv, aula, depois = null, manual, treinoId, treinoIds, envioId, nome, motivo, ate, comAds = false }) => ({
    id: tv.id, nome: tv.nome, publico: tv.publico, uso: tv.uso, juntos: tv.juntos, som: tv.som, vigilia: tv.vigilia, conectada: estaConectada(tv, agora), manual, conteudo: nome, treinoId, treinoIds, envioId: aula ? `${envioId}-${aula.versao}` : envioId, motivo, ate, aula: aula?.id ?? null, depois, comAds,
  }));
}

export const verTV = (banco, ator, id) =>
  banco.tV.findFirst({ where: { id: texto(id), academiaId: ator.academiaId }, include: { academia: true, ...COM_AULA } });
