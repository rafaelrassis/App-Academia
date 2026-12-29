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
- **REL-06** Só a gestão vê, e só da própria academia.

## Critérios de aceite

1. Dada uma aula de 60 minutos do Lucas ontem, então o relatório de 7 dias mostra "1 aula" e "1 h" para ele.
2. Dada uma aula de 3 minutos, então ela não aparece.

## Decisões

- 29/12/2026, Rafael: "continue olhando os prototipos e vamos avançar nas funcionalidades", com o relatório de uso.
- O histórico começa em 29/12/2026: antes disso as aulas eram apagadas depois de 24 horas.
