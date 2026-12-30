# 14. Calendário

**Status:** Aprovada (29/12/2026)

## Objetivo

Ver o mês de treinos de uma vez e mudar o dia de um, como em feriado.

## Regras

- **CAL-01** O menu tem Calendário, para os dois papéis: o mês com os treinos de cada dia, e a TV e o horário quando houver. No celular é uma lista de dias.
- **CAL-02** Dá para mudar um treino para outro dia, por toque ou arrastando no computador. Só de hoje em diante.
- **CAL-03** Se o outro dia já tem treino, a pessoa escolhe: trocar os dois de dia ou deixar os dois no mesmo.
- **CAL-04** O horário das TVs naquele dia vai junto. Se bater com outro horário da TV, nada muda e o motivo aparece.
- **CAL-05** Treino que está na programação das TVs só muda de dia pela gestão, como em PRO e ENV-08. Os outros, qualquer papel.
- **CAL-06** Dá para pôr qualquer treino em um dia e tirar de um dia. Tirar não apaga o treino, e tira também o horário das TVs daquele dia.
- **CAL-07** Se o nome do treino termina com a data ("Costas · 04/01"), ela acompanha a mudança, também na TV. Mudanças não enviadas continuam não enviadas.
- **CAL-08** Treino agendado para uma data em "Enviar para a TV" aparece no calendário.
- **CAL-09** A gestão marca um dia como feriado. O treino dele vai para o próximo dia de treino, e cada um dos seguintes anda junto, até haver um dia vazio. Antes de confirmar, a tela diz quantos mudam e onde fica o último.
- **CAL-10** Dia de treino é o dia da semana que se repete no calendário. Um sábado especial não recebe treino, e outro feriado também não.
- **CAL-11** Dá para desmarcar o feriado e trazer os treinos de volta, se ninguém mudou esses dias depois. Se mudou, só desmarca.
- **CAL-12** O calendário mostra os feriados nacionais, e o Carnaval e o Corpus Christi como facultativos. São só sugestão: nada muda até a gestão tocar e confirmar (CAL-09). Feriado da cidade ou do estado é marcado à mão.
- **CAL-13** Uma semana antes de um feriado nacional ou facultativo, o Início avisa a gestão e pergunta se a academia abre. "A academia abre nesse dia" encerra o aviso e não muda nenhum treino.

## Critérios de aceite

1. Dado um treino em 04/01 com a TV das 6h às 22h, quando a gestão muda para 05/01, então a TV mostra ele em 05/01, no mesmo horário.
2. Dado um treino em cada dia, quando a pessoa troca os dois, então cada um fica no dia do outro, com o horário das TVs.
3. Dados treinos de segunda a sexta por um mês, quando a gestão marca feriado na segunda, então cada treino fica um dia de treino depois, sem cair no fim de semana, com o horário das TVs.

## Decisões

- 29/12/2026, Rafael: "vamos avançar", com o calendário recomendado. As regras são proposta do Claude.
- 29/12/2026, Rafael: "pode fazer tudo", com o feriado (CAL-09 a 11). As regras são proposta do Claude.
- 30/12/2026, Rafael: "Testei funcionou, iniciei o 2", com a etapa 2. Entram os feriados sugeridos (CAL-12) e a importação que pula feriados (PDF-36).
- 30/12/2026, Rafael: "Sim" à etapa 3, com o aviso de feriado no Início (CAL-13).
