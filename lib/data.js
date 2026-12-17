export const academia = {
  nome: "[NOME DA ACADEMIA]",
  recado: "Devolva as anilhas no suporte depois da série.",
};

export const treinos = [
  {
    letra: "A",
    grupo: "Peito e tríceps",
    duracao: "50 min",
    obs: "Aquecer 5 min na esteira antes de começar.",
    exercicios: [
      { nome: "Supino reto com barra", series: 4, reps: 10, descanso: "90s" },
      { nome: "Supino inclinado halteres", series: 4, reps: 12, descanso: "75s" },
      { nome: "Crucifixo na máquina", series: 3, reps: 12, descanso: "60s" },
      { nome: "Tríceps na polia alta", series: 4, reps: 12, descanso: "60s" },
      { nome: "Tríceps francês", series: 3, reps: 12, descanso: "60s" },
      { nome: "Mergulho no banco", series: 3, reps: 15, descanso: "45s" },
    ],
  },
  {
    letra: "B",
    grupo: "Costas e bíceps",
    duracao: "55 min",
    obs: "Segurar 1s na contração em todas as remadas.",
    exercicios: [
      { nome: "Puxada frontal aberta", series: 4, reps: 10, descanso: "90s" },
      { nome: "Remada curvada com barra", series: 4, reps: 10, descanso: "90s" },
      { nome: "Remada baixa triângulo", series: 3, reps: 12, descanso: "60s" },
      { nome: "Rosca direta barra W", series: 4, reps: 12, descanso: "60s" },
      { nome: "Rosca martelo", series: 3, reps: 12, descanso: "45s" },
      { nome: "Face pull na polia", series: 3, reps: 15, descanso: "45s" },
    ],
  },
  {
    letra: "C",
    grupo: "Pernas e glúteos",
    duracao: "60 min",
    obs: "Descer devagar no agachamento, 3s na fase negativa.",
    exercicios: [
      { nome: "Agachamento livre", series: 4, reps: 8, descanso: "120s" },
      { nome: "Leg press 45°", series: 4, reps: 12, descanso: "90s" },
      { nome: "Cadeira extensora", series: 3, reps: 15, descanso: "60s" },
      { nome: "Mesa flexora", series: 4, reps: 12, descanso: "60s" },
      { nome: "Elevação pélvica", series: 4, reps: 12, descanso: "75s" },
      { nome: "Panturrilha em pé", series: 4, reps: 20, descanso: "45s" },
    ],
  },
];

export const grade = {
  dias: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"],
  faixas: [
    { ini: "06:00", fim: "09:00", celulas: ["T", "T", "T", "T", "T", "T", "-"] },
    { ini: "09:00", fim: "12:00", celulas: ["P", "P", "P", "P", "P", "M", "-"] },
    { ini: "12:00", fim: "15:00", celulas: ["M", "M", "M", "M", "M", "P", "-"] },
    { ini: "15:00", fim: "18:00", celulas: ["P", "P", "P", "P", "P", "-", "-"] },
    { ini: "18:00", fim: "22:00", celulas: ["T", "T", "T", "T", "T", "P", "-"] },
  ],
  tipos: {
    T: { nome: "Treino", classe: "cel-treino" },
    P: { nome: "Propaganda", classe: "cel-prop" },
    M: { nome: "Misto", classe: "cel-misto" },
    "-": { nome: "Fechado", classe: "cel-off" },
  },
};
