export default function manifest() {
  return {
    name: "Treino na TV",
    short_name: "Treino na TV",
    description: "O professor cria o treino, a TV da academia exibe para os alunos.",
    lang: "pt-BR",
    start_url: "/sistema",
    scope: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#0c0d10",
    icons: [
      { src: "/icones/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icones/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icones/512-recorte.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
