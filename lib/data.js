export const academia = {
  nome: "[NOME DA ACADEMIA]",
  recado: "Devolva as anilhas no suporte depois da série.",
};

// Um treino é uma lista de BLOCOS. Cada bloco tem um formato próprio
// (séries, AMRAP, EMOM, for time, estações) e os exercícios dentro dele.
export const modalidades = [
  {
    id: "musculacao",
    nome: "Musculação",
    treino: {
      nome: "Treino B · Costas e bíceps",
      duracao: "55 min",
      obs: "Segurar 1s na contração em todas as remadas.",
      blocos: [
        {
          id: "mus-1",
          nome: "Aquecimento",
          formato: "10 min", minutos: 10,
          itens: [
            { id: "m1a", nome: "Esteira em ritmo leve", prescricao: "5 min" },
            { id: "m1b", nome: "Rotação de ombro com elástico", prescricao: "2 × 15" },
            { id: "m1c", nome: "Remada leve na polia", prescricao: "2 × 15" },
          ],
        },
        {
          id: "mus-2",
          nome: "Força",
          formato: "4 séries",
          itens: [
            { id: "m2a", nome: "Puxada frontal aberta", prescricao: "4 × 10 · 90s" },
            { id: "m2b", nome: "Remada curvada com barra", prescricao: "4 × 10 · 90s" },
            { id: "m2c", nome: "Remada baixa triângulo", prescricao: "3 × 12 · 60s" },
          ],
        },
        {
          id: "mus-3",
          nome: "Acessórios",
          formato: "3 séries",
          itens: [
            { id: "m3a", nome: "Rosca direta barra W", prescricao: "4 × 12 · 60s" },
            { id: "m3b", nome: "Rosca martelo", prescricao: "3 × 12 · 45s" },
            { id: "m3c", nome: "Face pull na polia", prescricao: "3 × 15 · 45s" },
          ],
        },
      ],
    },
  },
  {
    id: "crossfit",
    nome: "CrossFit",
    treino: {
      nome: "WOD de quinta",
      duracao: "60 min",
      obs: "Escalar carga e movimento conforme o nível da turma.",
      blocos: [
        {
          id: "cf-1",
          nome: "Aquecimento",
          formato: "2 rounds",
          itens: [
            { id: "c1a", nome: "Remo", prescricao: "300 m" },
            { id: "c1b", nome: "Air squat", prescricao: "15 reps" },
            { id: "c1c", nome: "Band pull apart", prescricao: "15 reps" },
          ],
        },
        {
          id: "cf-2",
          nome: "Força",
          formato: "EMOM 10", minutos: 10,
          itens: [
            { id: "c2a", nome: "Agachamento frontal", prescricao: "3 reps a 70%" },
          ],
        },
        {
          id: "cf-3",
          nome: "Metcon",
          formato: "AMRAP 12", minutos: 12,
          itens: [
            { id: "c3a", nome: "Thruster 40/30 kg", prescricao: "9 reps" },
            { id: "c3b", nome: "Barra fixa", prescricao: "12 reps" },
            { id: "c3c", nome: "Burpee box jump", prescricao: "15 reps" },
          ],
        },
      ],
    },
  },
  {
    id: "hyrox",
    nome: "Hyrox",
    treino: {
      nome: "Simulado de estações",
      duracao: "70 min",
      obs: "1 km de corrida antes de cada estação.",
      blocos: [
        {
          id: "hx-1",
          nome: "Base de corrida",
          formato: "8 × 1 km",
          itens: [{ id: "h1a", nome: "Corrida entre estações", prescricao: "1 km cada" }],
        },
        {
          id: "hx-2",
          nome: "Estações 1 a 4",
          formato: "Na ordem",
          itens: [
            { id: "h2a", nome: "SkiErg", prescricao: "1000 m" },
            { id: "h2b", nome: "Empurrar trenó", prescricao: "50 m" },
            { id: "h2c", nome: "Puxar trenó", prescricao: "50 m" },
            { id: "h2d", nome: "Burpee com salto à frente", prescricao: "80 m" },
          ],
        },
        {
          id: "hx-3",
          nome: "Estações 5 a 8",
          formato: "Na ordem",
          itens: [
            { id: "h3a", nome: "Remo", prescricao: "1000 m" },
            { id: "h3b", nome: "Farmer's carry", prescricao: "200 m" },
            { id: "h3c", nome: "Afundo com sandbag", prescricao: "100 m" },
            { id: "h3d", nome: "Wall ball", prescricao: "100 reps" },
          ],
        },
      ],
    },
  },
  {
    id: "hero",
    nome: "Hero WOD",
    treino: {
      nome: "Murph",
      duracao: "até 60 min",
      obs: "Colete de 9 kg é opcional. Particionar as repetições é permitido.",
      blocos: [
        {
          id: "hr-1",
          nome: "Abertura",
          formato: "For time",
          itens: [{ id: "r1a", nome: "Corrida", prescricao: "1,6 km" }],
        },
        {
          id: "hr-2",
          nome: "Miolo",
          formato: "20 rounds particionados",
          itens: [
            { id: "r2a", nome: "Barra fixa", prescricao: "100 reps" },
            { id: "r2b", nome: "Flexão de braço", prescricao: "200 reps" },
            { id: "r2c", nome: "Agachamento livre", prescricao: "300 reps" },
          ],
        },
        {
          id: "hr-3",
          nome: "Fechamento",
          formato: "For time",
          itens: [{ id: "r3a", nome: "Corrida", prescricao: "1,6 km" }],
        },
      ],
    },
  },
  {
    id: "funcional",
    nome: "Funcional",
    treino: {
      nome: "Circuito de quinta",
      duracao: "45 min",
      obs: "30s de trabalho e 30s de transição entre as estações.",
      blocos: [
        {
          id: "fn-1",
          nome: "Mobilidade",
          formato: "6 min", minutos: 6,
          itens: [
            { id: "f1a", nome: "Mobilidade de quadril", prescricao: "2 × 10" },
            { id: "f1b", nome: "Prancha com toque no ombro", prescricao: "2 × 20" },
          ],
        },
        {
          id: "fn-2",
          nome: "Circuito",
          formato: "4 rounds",
          itens: [
            { id: "f2a", nome: "Kettlebell swing", prescricao: "20 reps" },
            { id: "f2b", nome: "Salto na caixa", prescricao: "12 reps" },
            { id: "f2c", nome: "Corda naval", prescricao: "30s" },
            { id: "f2d", nome: "Abdominal remador", prescricao: "15 reps" },
          ],
        },
        {
          id: "fn-3",
          nome: "Finalizador",
          formato: "Tabata", minutos: 4,
          itens: [{ id: "f3a", nome: "Burpee", prescricao: "8 × 20s / 10s" }],
        },
      ],
    },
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

export const formatos = [
  "Séries",
  "AMRAP",
  "EMOM",
  "For time",
  "Tabata",
  "Rounds",
  "Estações",
  "Tempo livre",
];

// Blocos prontos que o professor reaproveita em qualquer modalidade.
export const blocosSalvos = [
  {
    id: "sv-1",
    nome: "Aquecimento padrão",
    formato: "Tempo livre",
    minutos: 8,
    itens: [
      { id: "s1a", nome: "Esteira ou bike em ritmo leve", prescricao: "5 min" },
      { id: "s1b", nome: "Mobilidade de ombro e quadril", prescricao: "2 × 10" },
    ],
  },
  {
    id: "sv-2",
    nome: "Metcon 12 min",
    formato: "AMRAP",
    minutos: 12,
    itens: [
      { id: "s2a", nome: "Burpee", prescricao: "10 reps" },
      { id: "s2b", nome: "Kettlebell swing", prescricao: "15 reps" },
      { id: "s2c", nome: "Remo", prescricao: "200 m" },
    ],
  },
  {
    id: "sv-3",
    nome: "Core rápido",
    formato: "Rounds",
    minutos: 6,
    itens: [
      { id: "s3a", nome: "Prancha isométrica", prescricao: "3 × 40s" },
      { id: "s3b", nome: "Abdominal remador", prescricao: "3 × 15" },
    ],
  },
  {
    id: "sv-4",
    nome: "Finalizador Tabata",
    formato: "Tabata",
    minutos: 4,
    itens: [{ id: "s4a", nome: "Burpee ou air bike", prescricao: "8 × 20s / 10s" }],
  },
];
