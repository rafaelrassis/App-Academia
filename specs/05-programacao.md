# 5. Programação

**Status:** Em construção; aprovada (28/12/2026)

## Objetivo

As TVs mostram a coisa certa em cada horário, sem ninguém trocar à mão.

## Histórias

- Como gestão, defino por TV e por dia o que aparece em cada horário.
- Como professor, chego e a TV já mostra o treino da minha aula.

## Regras

### O que a TV mostra

- **PRO-01** A TV mostra o primeiro item disponível desta ordem:
  1. Aula em andamento
  2. Envio ou troca manual, enquanto valer
  3. Horário da programação
  4. Conteúdo padrão da TV
- **PRO-02** A lista de TVs sempre explica o motivo: "Programação, 14:00 às 22:00".

### Montar a semana

- **PRO-03** Cada TV tem uma grade própria, de segunda a domingo, que se repete toda semana.
- **PRO-04** Cada horário tem início, fim e conteúdo: treino já enviado, Propaganda ou Tela da academia.
- **PRO-05** O início faz parte do horário; o fim não. Das 12:00 às 14:00, às 14:00 já vale o próximo.
- **PRO-06** O fim é depois do início e não passa da meia-noite. Horários da mesma TV não se sobrepõem. Mudança inválida é recusada com o motivo e o valor anterior volta.
- **PRO-07** "Adicionar horário" sugere 1 hora depois do último, ou 06:00 em um dia vazio, com Tela da academia.
- **PRO-08** "Copiar para segunda a sexta" substitui esses dias, com confirmação.
- **PRO-20** Até 6 treinos já enviados podem revezar na mesma TV, um de cada vez e na ordem escolhida, em um horário, no conteúdo padrão, em uma troca ou em um envio. As TVs trocam juntas, pelo relógio, e mostram "Treino 2 de 3". Mudança enviada em um deles atualiza só ele. Aula é sempre de um treino só.
- **PRO-21** A gestão define quanto tempo cada treino fica, de 10 a 600 segundos (padrão: 30). Treino dividido em duas telas usa metade do tempo em cada uma.
- **PRO-22** A gestão escolhe, em cada TV, se vários treinos aparecem um de cada vez (padrão) ou lado a lado, com até 3 por tela. Com 4 a 6 treinos, as telas se alternam no tempo de PRO-21. Se a letra ficar menor que 1,2% da largura da tela, a TV volta sozinha a mostrar um de cada vez.
- **PRO-19** A gestão copia a semana de uma TV para outra, com confirmação. Os horários da semana, o conteúdo padrão e [o que a TV passa](11-propaganda.md) são substituídos; os de uma data só ficam. A cópia é de uma vez: mudar uma TV depois não muda a outra.
- **PRO-09** Uma linha do tempo mostra o dia e destaca o horário atual.
- **PRO-10** A gestão define o conteúdo padrão de cada TV.
- **PRO-11** A programação segue o fuso da academia, não o do relógio da TV. **[novo]**
- **PRO-12** Mudança na grade vale na hora e não interrompe aula nem envio manual em andamento.
- **PRO-13** Feriado ou data especial usa a troca "só esta data" do [envio](04-envio-para-a-tv.md), sem grade própria. **[novo]**
- **PRO-14** Horário de uma data só vence o da semana naquele período; no resto do dia vale a semana. Dois horários da mesma data não se sobrepõem.

### Horário de funcionamento

- **PRO-15** A gestão define, para cada dia da semana, se a academia abre e de que horas a que horas. Sem horário definido, a academia conta como sempre aberta. O fechamento não passa da meia-noite.
- **PRO-16** Fora do horário, a TV mostra a tela "Academia fechada", escura, com a próxima abertura, no lugar do conteúdo padrão. Aula, envio manual e horário da programação continuam valendo. Sem o aviso às TVs (CON-24), nessa tela a TV leva até 30 segundos para reagir.
- **PRO-17** Envio ou troca manual acaba quando a academia fecha, se não houver troca da programação antes.
- **PRO-18** Com a academia fechada, TV sem conexão não aparece em "Precisa de atenção".

## Critérios de aceite

1. Dada a grade com treino até 12:00 e propaganda das 12:00 às 14:00, quando dá 12:00, então a TV troca sozinha.
2. Dado um horário das 09:00 às 12:00, quando a gestão cria outro das 11:00 às 13:00 na mesma TV, então é recusado.
3. Dada uma aula que passa do fim do horário, quando o horário acaba, então a TV continua na aula.

## Decisões

- 28/12/2026, Rafael: spec aprovada. Feriado ou data especial usa a trava "só esta data" do envio, sem grade própria (PRO-13).
- 28/12/2026, Rafael: a academia não funciona depois da meia-noite; mantém o limite (PRO-06).
- 28/12/2026, Rafael: a gestão define o horário de funcionamento por dia da semana (PRO-15). O efeito na TV (PRO-16 a 18) é proposta do Claude, a confirmar.
- 28/12/2026, leitura do Claude ao codificar, a confirmar: para o feriado funcionar (PRO-13), o horário de uma data vence o da semana em vez de ser recusado (PRO-14, ENV-08).
- 29/12/2026, Rafael: "pode fazer", sobre copiar a programação de uma TV para a outra (PRO-19).
- 29/12/2026, Rafael: "pode fazer", sobre os treinos A, B e C revezando na mesma TV (PRO-20). O padrão de 30 segundos é proposta do Claude: com três treinos, o aluno espera no máximo um minuto pelo dele (PRO-21).
- 30/12/2026, Rafael: "Sim" à etapa 3, com os treinos lado a lado (PRO-22). O limite de letra é estimativa, a conferir em TV real.
