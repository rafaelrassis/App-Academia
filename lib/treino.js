// Regras do documento do treino, usadas na tela e no servidor.
export const FORMATOS = ["Séries", "AMRAP", "EMOM", "For time", "Tabata", "Rounds", "Estações", "Tempo livre"]; // TRE-10
export const LIMITE = { nome: 80, modalidade: 40, bloco: 60, exercicio: 80, prescricao: 120, minutos: 180, blocos: 30, exercicios: 40, textoPdf: 20_000, salvos: 200 };

export const ICONES = ["", "barra", "halter", "kettlebell", "polia", "corda", "elastico", "corpo", "cardio", "outro"]; // EQP-01; vazio é sem ícone

// TRE-25: segundos de força e descanso no bloco. No EMOM o descanso é o que sobra do minuto.
export const RITMO = { EMOM: 59, Tabata: 600 }; // o maior valor de cada um
export const ritmo = ({ formato, forca, descanso }) => (formato === "Tabata" ? [forca || 20, descanso || 10] : formato === "EMOM" ? (forca ? [forca, 60 - forca] : [60, 0]) : null);
export const rotuloFormato = (b) => (RITMO[b.formato] && (b.forca || b.descanso) ? `${b.formato} ${ritmo(b).join("/")}` : b.formato);
export function explicaRitmo(b) {
  const [f, d] = ritmo(b);
  if (b.formato === "EMOM") return d ? `Cada minuto tem ${f} s de força e ${d} s de descanso.` : "Sem descanso, o relógio conta o minuto inteiro.";
  if (!b.minutos) return `Cada série dura ${f + d} segundos.`;
  const n = (b.minutos * 60) / (f + d);
  return n < 1 ? `Uma série dura ${f + d} segundos e não cabe em ${b.minutos} min.` : `${b.minutos} min dão ${plural(Math.floor(n), "série", "séries")}${Number.isInteger(n) ? "" : ", e sobra uma incompleta"}.`;
}

export const novoId = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
export const novoExercicio = () => ({ id: novoId(), nome: "", prescricao: "" });
export const novoBloco = (dados) => ({ id: novoId(), nome: "", formato: "Séries", minutos: null, exercicios: [novoExercicio()], ...dados });
export const blocosIniciais = () => [novoBloco({ nome: "Aquecimento", formato: "Tempo livre", minutos: 10 })]; // TRE-04
// BLO-09 e BLO-10: a cópia mantém a trava, mas pode sair do treino.
export const copiarBlocos = (blocos) =>
  blocos.map((b) => ({ ...b, id: novoId(), ...(b.trava && { solto: true }), exercicios: b.exercicios.map((e) => ({ ...e, id: novoId() })) }));

// BLO-18. No bloco, `salvo` é o id do bloco salvo de onde veio a cópia.
// BLO-08. No bloco: `trava` é o nível, `solto` diz que o professor pode remover. No exercício: `era` guarda a prescrição original, e `eq` o ícone escolhido à mão (EQP-05).
export const TRAVAS = [["", "Mudar tudo"], ["base", "Mudar só carga e repetições"], ["tudo", "Só usar"]];
export const completo = (b) => !!b.nome.trim() && b.exercicios.length > 0 && b.exercicios.every((e) => e.nome.trim()); // BLO-02
export const contarMudancas = (blocos) => blocos.reduce((n, b) => n + b.exercicios.filter((e) => e.era !== undefined).length, 0);
export const paraConferir = (n) => plural(n, "mudança para conferir", "mudanças para conferir");
export const semMarca = ({ era, ...e }) => e;
const semTrava = ({ trava, solto, ...b }) => ({ ...b, exercicios: b.exercicios.map(semMarca) });
export const soConteudo = (blocos) => blocos.map(({ salvo, ...b }) => semTrava(b)); // o que vai para a TV
export const travar = (b, nivel) => (nivel ? { ...b, trava: nivel } : semTrava(b)); // BLO-16

// BLO-12 e BLO-14: a primeira mudança guarda o original; digitar o original de novo tira a marca.
export function ajustar(e, prescricao) {
  const era = e.era ?? e.prescricao;
  return prescricao === era ? { ...semMarca(e), prescricao } : { ...e, prescricao, era };
}

// O que o professor gravou, respeitando as travas do que está no banco. Vale mesmo se a tela dele for antiga.
export function aplicarTravas(antes, depois) {
  const velhos = new Map(antes.map((b) => [b.id, b]));
  const novos = depois.map((b) => {
    const v = velhos.get(b.id);
    if (!v) return b.trava ? { ...b, solto: true } : b;
    if (!v.trava) return semTrava(b);
    if (v.trava === "tudo") return v;
    const digitado = new Map(b.exercicios.map((e) => [e.id, e.prescricao]));
    return { ...v, exercicios: v.exercicios.map((e) => (digitado.has(e.id) ? ajustar(e, digitado.get(e.id)) : e)) };
  });
  antes.forEach((v, n) => { if (v.trava && !v.solto && !depois.some((b) => b.id === v.id)) novos.splice(n, 0, v); }); // BLO-10
  return novos;
}

// BLO-03 e BLO-04
const vazio = (b) => ["", "Aquecimento"].includes(b.nome.trim()) && b.exercicios.every((e) => !e.nome.trim() && !e.prescricao.trim());
export const usarSalvos = (blocos, salvos) =>
  [...blocos.filter((b) => b.trava || !vazio(b)), ...copiarBlocos(salvos.map(({ nome, formato, minutos, forca, descanso, exercicios, trava, id }) => ({ nome, formato, minutos, ...(id && { salvo: id }), ...(forca && { forca }), ...(descanso && { descanso }), exercicios, ...(trava && { trava }) })))];

// TRE-22: maiúsculas, acentos e espaços não criam outra modalidade.
export const chaveBusca = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const chaveModalidade = (t) => chaveBusca(t).replace(/\s+/g, "");

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export const contarBlocos = (n) => plural(n, "bloco", "blocos");
export const resumoBloco = (b) =>
  [rotuloFormato(b), b.minutos ? `${b.minutos} min` : b.formato === "Tempo livre" ? null : "tempo livre", plural(b.exercicios.length, "exercício", "exercícios")].filter(Boolean).join(", ");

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
  for (const { id, nome, formato, minutos, forca, descanso, exercicios, trava, solto, salvo } of blocos) {
    const tempo = minutos || null; // TRE-09: vazio ou 0 é tempo livre
    if (!ehTexto(nome, LIMITE.bloco) || !FORMATOS.includes(formato)) return null;
    if (tempo !== null && !(Number.isInteger(tempo) && tempo > 0 && tempo <= LIMITE.minutos)) return null;
    // Em formato sem intervalos, os segundos não valem e saem.
    const max = RITMO[formato], segundos = max ? { ...(forca && { forca }), ...(descanso && formato === "Tabata" && { descanso }) } : {};
    if (!Object.values(segundos).every((s) => Number.isInteger(s) && s > 0 && s <= max)) return null;
    if (!Array.isArray(exercicios) || exercicios.length > LIMITE.exercicios || !idsUnicos(exercicios)) return null;
    if (!exercicios.every((e) => ehTexto(e.nome, LIMITE.exercicio) && ehTexto(e.prescricao, LIMITE.prescricao) && (e.eq === undefined || ICONES.includes(e.eq)))) return null;
    if (salvo !== undefined && !ehTexto(salvo, 40)) return null;
    if (trava && !TRAVAS.some(([v]) => v === trava)) return null;
    if (!exercicios.every((e) => e.era === undefined || ehTexto(e.era, LIMITE.prescricao))) return null;
    limpos.push({
      id, nome, formato, minutos: tempo, ...segundos, ...(salvo && { salvo }), ...(trava && { trava }), ...(trava && solto === true && { solto }),
      exercicios: exercicios.map((e) => ({ id: e.id, nome: e.nome, prescricao: e.prescricao, ...(e.eq !== undefined && { eq: e.eq }), ...(trava && e.era !== undefined && e.era !== e.prescricao && { era: e.era }) })),
    });
  }
  return limpos;
}

// O banco devolve as chaves do Json em outra ordem: compara sempre na mesma.
const iguais = (a, b, blocos) => {
  const s = (t) => JSON.stringify([t.nome.trim(), t.modalidade, blocos(limparBlocos(t.blocos))]);
  return s(a) === s(b);
};
export const mesmoConteudo = (a, b) => iguais(a, b, soConteudo); // o que a TV mostra
export const mesmoDocumento = (a, b) => iguais(a, b, (bs) => bs); // também as travas e os originais

// AUL-35: "4 × 10 · cad 2-1-2" separa a cadência. A palavra é obrigatória, porque "3-2-1" sozinho pode ser repetição. tv.js repete em ES5.
export function cadencia(prescricao) {
  const m = /(?:^|[\s·,;|(]+)(?:cad[êe]ncia|cad\.?|tempo)\s*:?\s*([\dx](?:[-/][\dx]){2,3})(?![-/\d])\)?/i.exec(prescricao);
  return m ? { cad: m[1].replace(/\//g, "-").toUpperCase(), resto: `${prescricao.slice(0, m.index)}${prescricao.slice(m.index + m[0].length)}`.replace(/^[\s·,;|]+|[\s·,;|]+$/g, "") } : { cad: "", resto: prescricao };
}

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
