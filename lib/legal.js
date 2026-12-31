// Termos de uso e política de privacidade (spec 26). Mudou o sentido do texto? Mude VERSAO: todos são chamados a ler de novo.
export const VERSAO = "2026-12-31";
export const LIMITE_LEGAL = { nome: 120, documento: 18, email: 254, cidade: 80 };

// Cada seção: [título, ...parágrafos]. Lista vira tópicos.
export const termos = (d) => [
  ["Quem somos", `O Treino na TV é um sistema para academias montarem treinos, mostrarem na TV, acompanharem alunos e controlarem mensalidades. É oferecido por ${d.nome}, ${d.documento}, de ${d.cidade}. Contato: ${d.email}.`],
  ["Quem usa", ["Academia: contrata o sistema. Quem tem conta de gestão aceita estes termos em nome dela e declara que pode fazer isso.", "Professor: usa a conta que a gestão aprovou.", "Aluno: usa a ficha e a área do aluno que a academia liberou."]],
  ["Sua conta", "Os dados do cadastro precisam ser verdadeiros. A senha é só sua: não empreste. Se achar que alguém entrou na sua conta, troque a senha e avise a gestão ou o nosso contato.", "Menor de 18 anos usa a área do aluno com o conhecimento e a concordância do responsável."],
  ["O que não pode", ["Pôr no sistema conteúdo ilegal, ofensivo ou de outra pessoa sem permissão, incluindo fotos, vídeos e músicas.", "Guardar dados de saúde em campos de texto livre, como anotações e mensagens.", "Tentar entrar em dados de outra academia, atrapalhar o funcionamento ou copiar o sistema."]],
  ["Treino e saúde", "O sistema mostra o que o professor escreveu. Ele não prescreve exercício nem substitui avaliação médica ou de profissional de Educação Física. A orientação e a segurança do treino são da academia e do professor."],
  ["Plano e pagamento da academia", "O teste grátis conta da primeira TV conectada, ou de 30 dias depois da abertura, e vai até a data mostrada em Plano e cobrança. Nada é cobrado por ele, e ele não vira plano sozinho. Sem um plano escolhido, o sistema avisa e depois pausa, na data mostrada na mesma tela. A pausa não apaga nada.", "O valor, os limites e o vencimento do plano aparecem em Plano e cobrança. Um valor novo só vale para as mensalidades seguintes, e avisamos com pelo menos 30 dias.", "A academia pode ligar a cobrança automática no cartão, feita pelo Mercado Pago todo mês, no dia do vencimento. O valor cobrado é o do plano e muda junto com ele, com o mesmo aviso de 30 dias. Dá para desligar a qualquer hora em Plano e cobrança.", "Quem indica outra academia pelo próprio link ganha um mês grátis quando ela paga a primeira mensalidade. O mês não vira dinheiro. Podemos encerrar a indicação com aviso, e o que já foi ganho continua valendo.", "Hoje, o atraso gera aviso e não desliga as TVs. Se a dívida passar de 60 dias, podemos suspender o acesso, com aviso de pelo menos 15 dias.", "A academia pode cancelar quando quiser, pelo nosso contato. Não há multa, e as mensalidades futuras param. O que já venceu continua devido."],
  ["Pagamento do aluno à academia", "A mensalidade do aluno é um acordo entre ele e a academia. O dinheiro vai direto para a conta da academia, por Pix ou pelo Mercado Pago. Preço, cancelamento e devolução se resolvem com ela. O Treino na TV não recebe nem guarda esse dinheiro."],
  ["O conteúdo é de quem criou", "Treinos, fotos, vídeos e anúncios continuam da academia ou de quem os fez. Você só nos autoriza a guardar e mostrar esse conteúdo para o sistema funcionar. O sistema, a marca e o código são do Treino na TV."],
  ["Funcionamento", "Trabalhamos para o sistema ficar no ar e fazemos cópias de segurança, mas ele depende de internet e de serviços de terceiros e pode parar. Tenha um plano para a aula se a TV ficar sem conexão.", "Cada parte responde pelos danos que causar, na forma da lei. Nada aqui tira direitos que o Código de Defesa do Consumidor ou a LGPD garantem a você."],
  ["Fim do uso", "Ao cancelar, a academia tem 30 dias para pedir uma cópia dos dados. Depois, eles são apagados, menos o que a lei manda guardar. Podemos encerrar a conta de quem descumprir estes termos, com aviso, salvo caso grave ou urgente."],
  ["Mudanças e lei", "Se os termos mudarem, o sistema avisa e pede para ler de novo. Vale a lei brasileira. Quem é consumidor pode usar o foro da própria cidade; nos outros casos, vale o de " + d.cidade + "."],
];

export const privacidade = (d) => [
  ["Quem cuida dos seus dados", `Dados de alunos, professores no dia a dia e pessoas interessadas: quem decide é a academia (controladora). O Treino na TV só os guarda e processa para ela (operador).`, `Dados da conta de acesso, da contratação e da segurança do sistema: quem decide é o Treino na TV, de ${d.nome}, ${d.documento}, ${d.cidade}.`, `Para falar sobre privacidade: ${d.email}. Se o assunto for a sua ficha ou a sua mensalidade, fale primeiro com a sua academia.`],
  ["O que guardamos", [
    "Gestão e professor: nome, e-mail, senha embaralhada, CREF e foto, se informados, e o que fez no sistema, como treinos e aulas.",
    "Aluno: nome, WhatsApp e anotação da academia, ficha, cargas, dias de treino, mensalidades e, se tiver login, e-mail e senha embaralhada.",
    "Medidas do corpo do aluno: peso, altura, gordura e circunferências. São dado sensível, e só entram se o aluno autorizar na área dele.",
    "Interessado que usa o site da academia: nome, WhatsApp e mensagem.",
    "Contratação: nome ou razão social, CPF ou CNPJ, WhatsApp e e-mail de quem cuida do plano, e o e-mail da conta do Mercado Pago, se ligar o cartão automático.",
    "Quem pede um teste na nossa página: nome, WhatsApp e nome da academia.",
    "Segurança: tentativas de entrar, com o e-mail digitado, e registro de falhas, sem nomes nem contatos.",
    "Aparelho: se você ligar os avisos, o endereço de entrega do seu navegador.",
  ], "Número de cartão nunca passa por aqui: fica só no Mercado Pago."],
  ["Para que usamos", [
    "Fazer o sistema funcionar e cumprir o contrato com a academia e o aluno.",
    "Cobrar e registrar pagamentos, e cumprir obrigações da lei.",
    "Proteger as contas e corrigir falhas, por legítimo interesse.",
    "Mostrar a evolução das medidas, só com o consentimento do aluno, que pode ser retirado a qualquer hora.",
  ], "Não vendemos dados, não fazemos propaganda com eles e não tomamos decisões automáticas sobre pessoas."],
  ["Com quem dividimos", "A equipe da sua academia vê os seus dados conforme o papel de cada um. Fora dela, só empresas que fazem o sistema funcionar:", [
    "Vercel (Estados Unidos): hospeda o sistema e as cópias de segurança.",
    "Neon (Estados Unidos): guarda o banco de dados.",
    "Pusher: avisa a TV que algo mudou, sem dados pessoais.",
    "Mercado Pago: processa o pagamento de quem escolhe pagar por ele.",
    "Focus NFe: emite a nota fiscal da academia, com os dados da contratação.",
    "Google: entrega as letras usadas nas páginas e recebe o endereço de internet do seu aparelho.",
    "Google, Apple, Mozilla ou Microsoft: entregam os avisos no celular, se você ligar.",
    "Serviço de envio de e-mail, quando o sistema manda uma mensagem para você.",
  ], "Também entregamos dados quando a lei ou a Justiça obriga. Como parte dessas empresas fica nos Estados Unidos, há transferência internacional, feita conforme a LGPD e as regras da ANPD."],
  ["Por quanto tempo", [
    "Conta e ficha: enquanto a academia usar o sistema ou até alguém pedir para apagar.",
    "Medidas: até o aluno retirar a autorização. Elas somem na hora.",
    "Pedido de interessado: a academia pode apagar a qualquer hora. O respondido sai depois de 180 dias, e o pedido de teste também.",
    "Registro de falhas: 90 dias sem repetir. Tentativas de entrar: 1 dia ou até a próxima entrada.",
    "Cópias de segurança: até cerca de 5 semanas. O que foi apagado do sistema some delas nesse prazo.",
    "Registros de pagamento: pelo tempo que a lei fiscal exige.",
  ]],
  ["Seus direitos", "Você pode pedir confirmação, acesso, correção, cópia, exclusão e informação sobre com quem dividimos, retirar o consentimento e reclamar na ANPD (gov.br/anpd).", "O aluno com login baixa os próprios dados em Área do aluno. Para o resto, fale com a academia ou com o nosso contato. Podemos confirmar quem você é antes de responder."],
  ["Menores de 18 anos", "Quem cadastra o aluno é a academia, que combina com o responsável. O responsável pode pedir para ver, corrigir ou apagar os dados. As medidas do corpo só devem ser autorizadas junto com ele."],
  ["Segurança", "A conexão é cifrada, as senhas não podem ser lidas nem por nós, cada academia só vê o que é dela, e fazemos cópias de segurança privadas. Nenhum sistema é infalível: se houver um incidente com risco para você, avisamos a academia, os afetados e a ANPD nos prazos da lei."],
  ["Cookies", "Usamos só o cookie que mantém você dentro da conta. No aparelho também ficam rascunhos de treino e as marcas de exercício feito. Não há cookie de propaganda nem de rastreamento."],
  ["Compromisso com a academia", "Quando tratamos dados em nome da academia, seguimos as instruções dela dadas pelo sistema, usamos só as empresas listadas acima, ajudamos a responder aos pedidos dos alunos, avisamos de incidente sem demora e apagamos ou devolvemos os dados no fim do uso."],
  ["Mudanças", "Se esta política mudar de forma importante, o sistema avisa e pede para ler de novo."],
];
