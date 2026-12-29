# Plano: aula ao vivo

**Specs:** [06](../06-aula-ao-vivo.md); ENV-03, 06, 09 e 17 da [04](../04-envio-para-a-tv.md); CON-14, 15, 17 e 21 da [02](../02-conexao-da-tv.md); INI-01 e 09 da [07](../07-inicio-e-menu.md)
**Objetivo:** o professor conduz pelo celular, e a TV acompanha o tempo sozinha.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| O banco guarda instantes (começo, pausa, fim do descanso), não segundos contados | Celular e TVs fazem a mesma conta; nada se perde se um deles cair |
| Cada aparelho mede a diferença do seu relógio para o do servidor | TV com hora errada mostra o tempo certo (AUL-10) |
| O comando diz aonde chegar ("bloco 3"), não "avance" | Toque repetido ou atrasado não pula bloco |
| A aula fica ligada na TV (`TV.aulaId`) | Uma por TV sem regra extra (AUL-06) |
| Aula esquecida deixa de valer pela hora do último toque | Encerra em 3 horas sem depender de tarefa agendada (AUL-22) |
| A TV consulta a cada 1,5 s na aula e a cada 4 s fora dela | De 1,2 milhão para cerca de 460 mil consultas por mês por TV |

## Tarefas

- [x] **1. Tempo e comandos.** `lib/aula.js`, `lib/servidor/aulas.js`. AUL-02 a 09, 13, 15, 16, 19, 20, 22, 23.
- [x] **2. TV.** `public/sistema/tv.js`: contagem, bloco inteiro, um exercício, descanso com três toques, sem internet. AUL-07, 10 a 12, 17, 21; CON-14, 15.
- [x] **3. Telas.** Iniciar, controle, faixa, Início, TVs, lista e revisão. AUL-01, 14, 18; CON-21; INI-01, 09.
- [x] **4. Verificação.** Os 4 critérios desta spec e o critério 4 da spec 2.

## Fica para depois

- Avisar da aula esquecida com o app fechado: hoje o aviso aparece ao abrir o app (AUL-22).
- Intervalos com som no EMOM e no Tabata: segunda etapa.
- Plano da Vercel: três ou mais TVs ligadas o dia todo ainda passam de 1 milhão de consultas por mês.
