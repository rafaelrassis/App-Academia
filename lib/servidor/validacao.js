const texto = (v) => (typeof v === "string" ? v : "");

export const limparEmail = (v) => texto(v).trim().toLowerCase();
export const limparSenha = (v) => texto(v);
export const limparNome = (v) => texto(v).replace(/\s+/g, " ").trim();

export const erroNome = (nome) => (!nome || nome.length > 80 ? "Informe seu nome, com até 80 letras." : null);
export const erroEmail = (email) =>
  email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ? "Informe um e-mail válido." : null;
export const erroSenha = (senha) =>
  senha.length < 8 ? "A senha precisa de pelo menos 8 caracteres." : senha.length > 200 ? "Use uma senha de até 200 caracteres." : null;
