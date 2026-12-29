// Regras do documento do treino, usadas na tela e no servidor.
export const FORMATOS = ["Séries", "AMRAP", "EMOM", "For time", "Tabata", "Rounds", "Estações", "Tempo livre"]; // TRE-10
export const LIMITE = { nome: 80, modalidade: 40, bloco: 60, exercicio: 80, prescricao: 120, minutos: 180, blocos: 30, exercicios: 40, textoPdf: 20_000 };

export const novoId = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
export const novoExercicio = () => ({ id: novoId(), nome: "", prescricao: "" });
export const novoBloco = (dados) => ({ id: novoId(), nome: "", formato: "Séries", minutos: null, exercicios: [novoExercicio()], ...dados });
export const blocosIniciais = () => [novoBloco({ nome: "Aquecimento", formato: "Tempo livre", minutos: 10 })]; // TRE-04
export const copiarBlocos = (blocos) =>
  blocos.map((b) => ({ ...b, id: novoId(), exercicios: b.exercicios.map((e) => ({ ...e, id: novoId() })) }));

// TRE-22: maiúsculas, acentos e espaços não criam outra modalidade.
export const chaveBusca = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const chaveModalidade = (t) => chaveBusca(t).replace(/\s+/g, "");

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export const contarBlocos = (n) => plural(n, "bloco", "blocos");
export const resumoBloco = (b) =>
  [b.formato, b.minutos ? `${b.minutos} min` : b.formato === "Tempo livre" ? null : "tempo livre", plural(b.exercicios.length, "exercício", "exercícios")].filter(Boolean).join(", ");

// TRE-14: o primeiro motivo para o treino não poder ir para a TV, ou null.
export function problema({ nome, blocos }) {
  if (!nome.trim()) return { erro: "Dê um nome ao treino." };
  if (!blocos.length) return { erro: "Adicione pelo menos um bloco." };
  for (const [bloco, b] of blocos.entries()) {
    if (!b.nome.trim()) return { bloco, erro: `Dê um nome ao bloco ${bloco + 1}.` };
    if (!b.exercicios.length) return { bloco, erro: `Adicione um exercício ao bloco ${b.nome}.` };
    const exercicio = b.exercicios.findIndex((e) => !e.nome.trim());
    if (exercicio >= 0) return { bloco, exercicio, erro: `Dê um nome ao exercício ${exercicio + 1} do bloco ${b.nome}.` };
  }
  return null;
}

const ehTexto = (v, max) => typeof v === "string" && v.length <= max;
const idsUnicos = (l) => l.every((x) => ehTexto(x?.id, 40) && x.id) && new Set(l.map((x) => x.id)).size === l.length;

// Devolve só os campos conhecidos, ou null se algo estiver fora do formato.
export function limparBlocos(blocos) {
  if (!Array.isArray(blocos) || blocos.length > LIMITE.blocos || !idsUnicos(blocos)) return null;
  const limpos = [];
  for (const { id, nome, formato, minutos, exercicios } of blocos) {
    const tempo = minutos || null; // TRE-09: vazio ou 0 é tempo livre
    if (!ehTexto(nome, LIMITE.bloco) || !FORMATOS.includes(formato)) return null;
    if (tempo !== null && !(Number.isInteger(tempo) && tempo > 0 && tempo <= LIMITE.minutos)) return null;
    if (!Array.isArray(exercicios) || exercicios.length > LIMITE.exercicios || !idsUnicos(exercicios)) return null;
    if (!exercicios.every((e) => ehTexto(e.nome, LIMITE.exercicio) && ehTexto(e.prescricao, LIMITE.prescricao))) return null;
    limpos.push({ id, nome, formato, minutos: tempo, exercicios: exercicios.map((e) => ({ id: e.id, nome: e.nome, prescricao: e.prescricao })) });
  }
  return limpos;
}

// O banco devolve as chaves do Json em outra ordem: compara sempre na mesma.
export const mesmoConteudo = (a, b) => {
  const s = (t) => JSON.stringify([t.nome.trim(), t.modalidade, limparBlocos(t.blocos)]);
  return s(a) === s(b);
};

// AUL-16: o descanso vem depois das séries ("4 × 10 · 90s"). Em "3 × 40s" o tempo é do exercício.
export function descansoDe(prescricao) {
  const depois = /\d+\s*[×x]\s*\S+(.*)/i.exec(prescricao)?.[1] ?? "";
  const m = /(\d+)\s*(min|m(?=\d)|['’]|seg|s\b|["”])\s*(\d+)?/i.exec(depois);
  if (!m) return 60;
  const seg = /^(m|['’])/i.test(m[2]) ? Number(m[1]) * 60 + Number(m[3] ?? 0) : Number(m[1]);
  return Math.max(5, Math.min(600, seg));
}

// ENV-12: entrou, saiu ou mudou de ordem ou de nome algum bloco ou exercício. O resto é só texto (ENV-11).
export function mudouEstrutura(a, b) {
  const s = (bs) => JSON.stringify(bs.map((x) => [x.id, x.exercicios.map((e) => e.nome.trim())]));
  return s(a) !== s(b);
}

// TRE-16. `tvs`: as que mostram o treino agora, de ondeEsta().
export function estadoTreino(t, tvs = []) {
  if (tvs.some((v) => v.aula)) return "Em aula";
  if (!t.envioAtual) return "Rascunho";
  if (!mesmoConteudo(t, t.envioAtual)) return "Mudanças não enviadas";
  return tvs.some((v) => v.conectada) ? "Na TV" : "Fora da TV";
}

// "A TV Sala 1 mostra" ou "As TVs Sala 1 e Sala 2 mostram".
export const frase = (nomes, um, varios) => (nomes.length > 1 ? `As TVs ${juntar(nomes)} ${varios}` : `A TV ${juntar(nomes)} ${um}`);

export const juntar = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l.at(-1)}`);
