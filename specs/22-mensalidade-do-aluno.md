# 22. Matrícula e mensalidade do aluno

**Status:** Aprovada (30/12/2026)

## Objetivo

A gestão matricula o aluno em um plano da academia, vê quem pagou e cobra pelo WhatsApp.

## Regras

- **MEN-01** Só a gestão vê e mexe em Mensalidades. Professor não vê valores.
- **MEN-02** A gestão cria planos com nome e valor por mês. Mudar o valor não muda cobrança já criada.
- **MEN-03** Matricular é escolher o plano e o dia do vencimento, de 1 a 28. Pode ter uma taxa de matrícula, cobrada uma vez, com vencimento no dia. Tirar do plano para as próximas cobranças e guarda as antigas.
- **MEN-04** A cobrança do mês aparece sozinha. A primeira é a do próximo vencimento. Aluno arquivado não gera cobrança, e quando volta não é cobrado pelo tempo fora.
- **MEN-05** A gestão marca como paga (Pix, dinheiro ou cartão), desfaz, ou dispensa uma cobrança.
- **MEN-06** "Cobrar" abre o WhatsApp com o link de uma página só daquela cobrança: academia, primeiro nome, mês, valor e como pagar. Nada é enviado sozinho.
- **MEN-07** A academia cadastra a própria chave Pix. O dinheiro vai direto para a conta dela, sem passar pelo Treino na TV.
- **MEN-08** Atraso avisa no Início da gestão. A ficha do aluno nunca é bloqueada.
- **MEN-09** Apagar o aluno apaga as cobranças dele, e a tela diz isso antes.
- **MEN-10** O Início da gestão avisa quantos alunos têm mensalidade para vencer em até 3 dias. O lembrete de WhatsApp é o mesmo botão Cobrar.

## Critérios de aceite

1. Dado um professor, quando abre Mensalidades, então é recusado.
2. Dado um aluno arquivado por três meses, quando volta, então esses meses não são cobrados.
3. Dada uma cobrança paga, quando alguém abre o link dela, então vê "Paga" e nenhum código para pagar.

## Fora desta spec

Nota fiscal, multa e juros, desconto por aluno, catraca e envio automático de cobrança.

## Decisões

- 30/12/2026, Rafael: "Agora faça todas as ideias". Os detalhes são proposta do Claude.
