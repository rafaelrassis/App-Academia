# 5. Programação

**Status:** Rascunho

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
  3. Horário de uma data específica
  4. Horário da semana
  5. Conteúdo padrão da TV
- **PRO-02** A lista de TVs sempre explica o motivo: "Programação, 14:00 às 22:00".

### Montar a semana

- **PRO-03** Cada TV tem uma grade própria, de segunda a domingo, que se repete toda semana.
- **PRO-04** Cada horário tem início, fim e conteúdo: treino já enviado, Propaganda ou Tela da academia.
- **PRO-05** O início faz parte do horário; o fim não. Das 12:00 às 14:00, às 14:00 já vale o próximo.
- **PRO-06** O fim é depois do início e não passa da meia-noite. Horários da mesma TV não se sobrepõem. Mudança inválida é recusada com o motivo e o valor anterior volta.
- **PRO-07** "Adicionar horário" sugere 1 hora depois do último, ou 06:00 em um dia vazio, com Tela da academia.
- **PRO-08** "Copiar para segunda a sexta" substitui esses dias, com confirmação.
- **PRO-09** Uma linha do tempo mostra o dia e destaca o horário atual.
- **PRO-10** A gestão define o conteúdo padrão de cada TV.
- **PRO-11** A programação segue o fuso da academia, não o do relógio da TV. **[novo]**
- **PRO-12** Mudança na grade vale na hora e não interrompe aula nem envio manual em andamento.

### Datas específicas

O protótipo ainda não tem. Vem da decisão de agendar só uma data (ENV-08, no [envio](04-envio-para-a-tv.md)).

- **PRO-13** Um horário pode valer só em uma data. Ele aparece na Programação com a data e pode ser mudado ou removido.
- **PRO-14** No período em que coincide com a semana, vale o da data; no resto do dia, a semana segue normal. A tela avisa o que será substituído. **[novo]**
- **PRO-15** Dois horários da mesma TV na mesma data não se sobrepõem. **[novo]**
- **PRO-16** Horário de data que já passou some da Programação sozinho. **[novo]**

## Critérios de aceite

1. Dada a grade com treino até 12:00 e propaganda das 12:00 às 14:00, quando dá 12:00, então a TV troca sozinha.
2. Dado um horário das 09:00 às 12:00, quando a gestão cria outro das 11:00 às 13:00 na mesma TV, então é recusado.
3. Dada uma aula que passa do fim do horário, quando o horário acaba, então a TV continua na aula.
4. Dado um evento das 10:00 às 11:00 só no dia 15 e um treino das 09:00 às 12:00 toda semana, então no dia 15 a TV mostra treino, evento e treino, e na semana seguinte só o treino.

## Decisões

- 28/12/2026, Rafael: ao agendar, a gestão escolhe só a data ou toda semana (ENV-08). Daí vem PRO-13.

## Em aberto

- Data específica que coincide com a semana: vale a data ou recusa? Recomendo valer a data (PRO-14), o que ajusta ENV-08, que hoje recusa todo conflito.
- A academia funciona depois da meia-noite? Se não, mantemos o limite de PRO-06.
