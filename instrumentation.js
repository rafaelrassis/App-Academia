// ERR-01: todo erro do servidor que ninguém tratou. `routePath` é o molde da página, sem os códigos do endereço.
export async function onRequestError(erro, _, { routePath }) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { anotar } = await import("./lib/servidor/erros.js");
  await anotar(routePath || "servidor", erro);
}
