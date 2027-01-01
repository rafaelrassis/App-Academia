// Pronto para vender (VEN-07 e 08): o que o sistema confere sozinho e o que só a equipe pode dizer que testou.
import { daEquipe } from "./cobranca.js";
import { lerBackups } from "./backup.js";
import { temEmail } from "./correio.js";
import { legalNoAr } from "./legal.js";
import { EQUIPE, lerContaMP } from "./pagamento.js";
import { lerPagina } from "./vendas.js";

const E = "/sistema/equipe";
// A ordem é a de fazer. `mao`: marcado pela equipe.
const ITENS = [
  ["ligar", "vercel", "Plano Pro na Vercel", "O plano grátis de lá é só para uso pessoal. Para cobrar, precisa do Pro.", "https://vercel.com/dashboard", true],
  ["ligar", "chaves", "Chaves e senhas novas", "Troque as que foram usadas no desenvolvimento, na Vercel e nas contas.", "https://vercel.com/dashboard", true],
  ["ligar", "termos", "Termos e privacidade no ar", "Preencha os seus dados e coloque no ar.", `${E}/legal`],
  ["ligar", "plano", "Um plano com preço", "Aberto a todas as academias.", `${E}/planos`],
  ["ligar", "receber", "Mercado Pago ou chave Pix", "Com o Mercado Pago, o pagamento se confirma sozinho.", `${E}/planos`],
  ["ligar", "backup", "Backup em dia", "A última cópia do banco tem menos de 36 horas.", `${E}/saude`],
  ["ligar", "celular", "Avisos no seu celular", "Você fica sabendo na hora quando alguém pede o teste.", "/sistema/conta"],
  ["testar", "tv", "Uma aula inteira em uma TV de verdade", "Com som, cronômetro e troca de bloco.", "/sistema/tvs", true],
  ["testar", "pagamento", "Um pagamento de verdade", "Crie um plano de R$ 1 reservado à sua academia e pague. Depois, volte ela para Isenta.", `${E}/planos`, true],
  ["testar", "cartao", "O cartão automático", "Ligue em Plano e cobrança, espere a primeira cobrança e desligue.", "/sistema/plano", true],
  ["testar", "aviso", "Um aviso chegando no celular", "Ao ligar os avisos em Minha conta, um de teste chega na hora.", "/sistema/conta", true],
  ["vender", "pagina", "Página de venda no ar", "Deixe por último. O link de indicação também depende dela.", `${E}/vendas`],
  ["depois", "nota", "Nota fiscal", "Precisa de CNPJ, certificado digital e a Focus NFe.", `${E}/nota`],
  ["depois", "email", "Envio de e-mail", "Recuperar senha por e-mail. Precisa de domínio e do Resend."],
  ["depois", "advogado", "Termos lidos por um advogado", "O texto é um bom começo, não um parecer.", `${E}/legal`, true],
];
const DE_MAO = new Set(ITENS.filter((i) => i[5]).map((i) => i[1]));

export async function lerPronto(banco, ator, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return null;
  const [marcas, legal, planos, recebedor, mp, backups, aparelhos, pagina, nota, online] = await Promise.all([
    banco.marcaDePronto.findMany(), legalNoAr(banco), banco.plano.count({ where: { arquivadoEm: null, reservadoId: null, centavos: { gt: 0 } } }), banco.recebedor.count(), lerContaMP(banco, EQUIPE),
    lerBackups(banco, ator, { agora }), banco.aparelho.count({ where: { conta: { equipe: true, situacao: "ATIVA" } } }), lerPagina(banco), banco.configDeNota.findUnique({ where: { id: 1 }, select: { producao: true } }),
    banco.mensalidade.count({ where: { forma: "online", centavos: { gt: 0 } } }),
  ]);
  const feito = { termos: !!legal, plano: planos > 0, receber: recebedor > 0 || !!mp, backup: !backups.atrasado, celular: aparelhos > 0, pagina: pagina.noAr, nota: !!nota?.producao, email: temEmail(), pagamento: online > 0, ...Object.fromEntries(marcas.map((m) => [m.chave, true])) };
  const itens = ITENS.map(([parte, chave, titulo, texto, href, mao]) => ({ parte, chave, titulo, texto, href, feito: !!feito[chave], mao: !!mao && !(chave === "pagamento" && online > 0) }));
  return { itens, faltam: itens.filter((i) => i.parte !== "depois" && !i.feito).length };
}
export async function marcarPronto(banco, ator, { chave, feito }, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return { erro: "Essa área é da equipe." };
  if (!DE_MAO.has(chave)) return { erro: "Este item o sistema confere sozinho." };
  if (feito === true) await banco.marcaDePronto.createMany({ data: [{ chave, em: agora }], skipDuplicates: true });
  else await banco.marcaDePronto.deleteMany({ where: { chave } });
  return { ok: true };
}
