// Um desenho por item do menu. O kettlebell é o dos treinos (INI-07).
const DESENHO = {
  "/sistema": "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  "/sistema/treinos": "M8.4 10.2 7.2 6.1C6.8 4.5 7.8 3.2 9.4 3.2h5.2c1.6 0 2.6 1.3 2.2 2.9l-1.2 4.1M12 9.4a6.1 6.1 0 0 0-4.4 10.3c.4.5 1 .8 1.7.8h5.4c.7 0 1.3-.3 1.7-.8A6.1 6.1 0 0 0 12 9.4z",
  "/sistema/calendario": "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 14h3M13 14h3M8 17.5h3",
  "/sistema/exercicios": "M3 5h18v14H3zM10 9l5 3-5 3z",
  "/sistema/tvs": "M3 5h18v12H3zM8 21h8",
  "/sistema/programacao": "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4",
  "/sistema/propaganda": "M4 10v4h3l8 5V5l-8 5zM19 9v6",
  "/sistema/aparencia": "M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18",
  "/sistema/equipamentos": "M8 12h8M4 7h4v10H4zM16 7h4v10h-4z",
  "/sistema/funcionamento": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  "/sistema/relatorio": "M4 4v16h16M9 16v-5M13 16V8M17 16v-3",
  "/sistema/equipe": "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6",
  "/sistema/alunos": "M5 4h14v17H5zM9 2h6v4H9zM8.500 11h7M8.500 15h7",
  "/sistema/site": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  "/sistema/interessados": "M4 5h16v12H9l-5 4zM8 9h8M8 13h5",
  "/sistema/mensalidades": "M4 6h16v12H4zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM7 9v0M17 15v0",
  "/sistema/plano": "M3 6h18v13H3zM3 10h18M7 15h4",
  "/sistema/equipe/academias": "M4 21V5l8-3v19M12 9h8v12M3 21h18M8 8v0M8 12v0M8 16v0M16 13v0M16 17v0",
  "/sistema/equipe/planos": "M12 3v18M16.500 7c-.5-1.500-2-2.500-4.500-2.500S7.500 6 7.500 8s1.500 3 4.500 3.700 4.500 1.700 4.500 3.800-2 3.500-4.500 3.500S7.800 18 7.300 16.300",
  "/sistema/equipe/painel": "M4 20V10M10 20V4M16 20v-7M21 20H3",
  "/sistema/equipe/pronto": "M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M12 6h8M12 12h8M12 18h8",
  "/sistema/equipe/vendas": "M4 4h16v12H9l-5 4zM12 7v6M9 10h6",
  "/sistema/equipe/nota": "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  "/sistema/equipe/saude": "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5",
  "/sistema/equipe/legal": "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3",
  "/sistema/contas": "M9 4a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM2.500 20c0-3.500 3-5.500 6.500-5.500s6.500 2 6.500 5.500M16 4.500a3.500 3.500 0 0 1 0 6.500M18 15c2 .8 3.500 2.500 3.500 5",
  "/sistema/conta": "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6",
};
export const IconeMenu = ({ nome }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={DESENHO[nome]} /></svg>
);
