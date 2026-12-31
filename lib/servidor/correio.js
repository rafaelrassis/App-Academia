// Só texto simples: nada do que a pessoa digita vira HTML.
export function endereco() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

const carta = (para, assunto, ...linhas) => ({ para, assunto, texto: linhas.join("\n\n") });
export const link = (caminho, codigo) => `${endereco()}/sistema/${caminho}?codigo=${codigo}`;

export const cartas = {
  confirmar: (para, codigo) => carta(para, "Confirme seu e-mail",
    "Falta um passo para pedir acesso ao Treino na TV. Abra o link e confirme:", link("confirmar", codigo),
    "O link vale 24 horas. Se não foi você, ignore este e-mail."),
  jaTemConta: (para) => carta(para, "Você já tem conta",
    "Alguém tentou criar uma conta com este e-mail, mas você já tem conta no Treino na TV.",
    `Para entrar ou criar outra senha: ${endereco()}/sistema/entrar`, "Se não foi você, ignore este e-mail."),
  novaSenha: (para, codigo) => carta(para, "Crie uma nova senha",
    "Abra o link para criar outra senha:", link("nova-senha", codigo),
    "O link vale 1 hora e uma única vez. Se não foi você, ignore este e-mail."),
  aprovado: (para) => carta(para, "Seu acesso foi aprovado",
    "Seu pedido foi aprovado pela gestão. Já pode entrar:", `${endereco()}/sistema/entrar`),
  recusado: (para) => carta(para, "Sobre o seu pedido de acesso",
    "Seu pedido de acesso ao Treino na TV não foi aprovado. Se achar que foi engano, fale com a gestão da academia."),
  // ARE-11
  acessoDoAluno: (para, { codigo, academia }) => carta(para, `Crie uma nova senha: ${academia}`,
    `Abra o link para criar outra senha da área do aluno da ${academia}:`, `${endereco()}/aluno/acesso?codigo=${codigo}`,
    "O link vale 1 hora e uma única vez. Se não foi você, ignore este e-mail."),
  formatoNovo: (para, { arquivo, academia, por }) => ({ ...carta(para, `Formato novo: ${academia}`,
    `${por}, da academia ${academia}, enviou um documento que o sistema ainda não lê: ${arquivo}.`,
    `Para baixar e liberar: ${endereco()}/sistema/equipe`, "A academia foi avisada de que a equipe libera em breve."), equipe: true }),
};

// Sem domínio próprio (EMAIL_REMETENTE), o Resend só entrega ao dono da conta dele: serve para a equipe, não para os usuários.
const DA_RESEND = "Treino na TV <onboarding@resend.dev>";
// ACE-23. Fora de produção as cartas saem no terminal.
export const temEmail = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_REMETENTE) || process.env.NODE_ENV !== "production";

export async function enviarEmail({ para, assunto, texto, equipe }) {
  const chave = process.env.RESEND_API_KEY;
  if (!chave) {
    // O link dá acesso à conta: em produção nunca vai para o log.
    if (process.env.NODE_ENV === "production") throw new Error("E-mail não enviado: falta RESEND_API_KEY.");
    console.log(`\n--- e-mail para ${para}: ${assunto}\n${texto}\n---\n`);
    return;
  }
  const de = process.env.EMAIL_REMETENTE || (equipe && DA_RESEND);
  if (!de) throw new Error("E-mail não enviado: falta EMAIL_REMETENTE.");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: de, to: [para], subject: assunto, text: texto }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`E-mail não enviado: Resend respondeu ${r.status}.`);
}
