# Plano: equipamentos

**Spec:** [09](../09-equipamentos.md)
**Objetivo:** reconhecer o exercício de longe e separar o material antes da aula.
**Execução:** nativa, com teste antes de publicar.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| O ícone automático não é gravado; só a escolha à mão (`eq`) fica no documento | Melhorar a lista de nomes melhora os treinos antigos, e a escolha à mão nunca muda (EQP-05) |
| O servidor manda o ícone decidido para a TV | A TV antiga só desenha, e as regras ficam em um lugar só |
| Alunos e quantidades ajustadas valem só na tela de revisão | A spec pede que comece em "Sem quantidade específica" |

## Tarefas

- [x] **1. Regras.** `lib/equipamento.js`. EQP-01 a 04, 06 a 10, 13.
- [x] **2. Telas.** Edição, revisão, resumo do envio e `/sistema/equipamentos`. EQP-05, 11, 12.
- [x] **3. Verificação.** Os 4 critérios, em `testes/casa.test.js`.

## Fica para depois

- Guardar o número de alunos por treino, se os professores pedirem.
