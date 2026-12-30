// APA-02: todas boas em tela escura, com texto escuro por cima.
export const CORES = [["laranja", "Laranja", "#ff5c1a"], ["limao", "Limão", "#e8ff3a"], ["azul", "Azul", "#38bdf8"], ["rosa", "Rosa", "#ff5a7a"], ["verde", "Verde", "#3ddc97"]];
export const LIMITE_CASA = { nome: 60, recado: 80 }; // APA-07
// APA-08: todos escuros, para o texto e as cinco cores continuarem legíveis. [id, nome, tela, cartão, linha]
export const FUNDOS = [["preto", "Preto", "#08090b", "#15171c", "#2b2e35"], ["grafite", "Grafite", "#1b1e24", "#2a2e37", "#424753"], ["azul", "Azul-noite", "#0a1628", "#15253f", "#2d4062"], ["verde", "Verde-escuro", "#07180f", "#122b1d", "#28493a"], ["vinho", "Vinho", "#1c0a10", "#301620", "#502a37"]];
export const ARRANJOS = [["auto", "Automático"], ["colunas", "Lado a lado"], ["faixas", "Um embaixo do outro"]]; // APA-09
export const POR_BLOCO = [10, 15, 20, 30, 45, 60]; // ENV-23
export const A_SEGUIR = [0, 5, 10, 15, 20, 30]; // AUL-34
export const TITULOS = [["esquerda", "À esquerda"], ["centro", "No centro"]]; // APA-10
export const fundoDe = (fundo) => (FUNDOS.find(([v]) => v === fundo) ?? FUNDOS[0]).slice(2);
export const DURACOES = [["15", "15 minutos", 15], ["60", "1 hora", 60], ["dia", "Até o fim do dia", 0]]; // REC-02
export const LIMITE_LOGO = 400_000; // APA-11
export const hexDa = (cor) => (CORES.find(([v]) => v === cor) ?? CORES[0])[2];
