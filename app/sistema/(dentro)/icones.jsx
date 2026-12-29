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
  "/sistema/contas": "M9 4a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM2.500 20c0-3.500 3-5.500 6.500-5.500s6.500 2 6.500 5.500M16 4.500a3.500 3.500 0 0 1 0 6.500M18 15c2 .8 3.500 2.500 3.500 5",
  "/sistema/conta": "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6",
};
export const IconeMenu = ({ nome }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={DESENHO[nome]} /></svg>
);
