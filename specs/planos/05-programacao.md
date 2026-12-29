# Plano: programação

**Specs:** [05](../05-programacao.md); ENV-07 e ENV-08 da [04](../04-envio-para-a-tv.md); INI-02 da [07](../07-inicio-e-menu.md)
**Objetivo:** cada TV segue a sua semana sozinha, e a gestão agenda um treino sem sair do envio.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| Horário guarda minutos do dia (0 a 1440) e o dia da semana ou uma data | Sem fuso no banco; a conta do fuso fica em um lugar só (`lib/horario.js`) |
| Uma função decide o que a TV mostra e por quê (`mostrando`) | TV, lista, Início e "onde está o treino" nunca discordam |
| O servidor decide a cada consulta da TV | A troca acontece em até 2 segundos, sem relógio na TV |
| Horário de uma data vence o da semana só naquele período (PRO-14) | Feriado e evento sem mexer na semana |
| Toda mudança trava a academia | Duas pessoas não criam horários sobrepostos |

## Tarefas

- [x] **1. Tempo.** `lib/horario.js`: minuto e data no fuso, instante, texto, sobreposição, horários do dia. PRO-05, 06, 11, 14.
- [x] **2. Regras.** `lib/servidor/programacao.js` e `envios.js`. PRO-01 a 04, 07, 08, 10, 12, 13; ENV-07, 08; TRE-21.
- [x] **3. Telas.** `/sistema/programacao`, "Agendar" na revisão, "Hoje nas TVs". PRO-09, INI-02.
- [x] **4. Verificação.** Critérios 1 e 2 desta spec e critério 3 da spec 4.

## Fica para depois

- Propaganda como conteúdo (PRO-04): spec 11. Aula (PRO-01.1, critério 3): spec 6.
- TV sem internet fica no último conteúdo e não troca de horário sozinha.
