# 15. Relatório de uso

**Status:** Aprovada (29/12/2026)

## Objetivo

A gestão vê se o sistema está sendo usado: quantas aulas, por quem e com quais treinos.

## Regras

- **REL-01** Cada aula iniciada pelo app fica no histórico. Um dia depois do último toque, os exercícios dela são apagados e ficam só nome, professor, início e fim.
- **REL-02** Contam as aulas de 5 minutos ou mais, para os testes não entrarem. **[novo]**
- **REL-03** Período de 7, 30 (padrão) ou 90 dias, até hoje, no fuso da academia.
- **REL-04** Mostra aulas e tempo por professor, os 10 treinos mais usados e as aulas por dia da semana.
- **REL-05** Aula esquecida aberta conta até o último toque no controle. **[novo]**
- **REL-07** "Anunciantes" mostra, no período, quantas vezes cada anunciante passou e o tempo total na tela, somando as TVs, com a conta de cada anúncio. Anúncio sem anunciante aparece pelo título, e o que já foi removido continua na conta. **[novo]**
- **REL-08** Quem conta é a própria TV, quando o anúncio entra na tela; prévia não conta. Ela manda a conta de tempos em tempos, em até 30 minutos, e guarda o que passou sem internet por até 7 dias. **[novo]**
- **REL-09** Cada anunciante tem um comprovante: uma imagem com o nome da academia, o anunciante, o período, quantas vezes passou, o tempo na tela e a conta de cada anúncio. O período pode ser este mês, o mês passado ou os últimos 7, 30 ou 90 dias. No celular, a imagem vai direto para o WhatsApp; no computador, baixa. Também dá para mandar só o texto. **[novo]**
- **REL-06** Só a gestão vê, e só da própria academia.
- **REL-10** Quem é gestão em mais de uma unidade vê também Todas as unidades: aulas, tempo e anúncios de cada uma, e a soma por professor e por anunciante. Só entram as unidades em que a pessoa é gestão agora.

## Critérios de aceite

1. Dada uma aula de 60 minutos do Lucas ontem, então o relatório de 7 dias mostra "1 aula" e "1 h" para ele.
2. Dada uma aula de 3 minutos, então ela não aparece.

## Decisões

- 29/12/2026, Rafael: "continue olhando os prototipos e vamos avançar nas funcionalidades", com o relatório de uso.
- O histórico começa em 29/12/2026: antes disso as aulas eram apagadas depois de 24 horas.
- 30/12/2026, Rafael: "Sim" à ideia de contar quantas vezes cada anunciante passou (REL-07 e 08). A contagem começa em 30/12/2026.
- 30/12/2026, Rafael: "Sim" ao comprovante do anunciante (REL-09).
- 30/12/2026, Rafael: "Faça todas as pequenas e médias". Entra a soma das unidades (REL-10). Os detalhes são proposta do Claude.
