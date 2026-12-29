# Plano: aparência

**Spec:** [12](../12-aparencia.md)
**Objetivo:** as TVs têm a cara da academia.
**Execução:** nativa, com teste antes de publicar.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| A cor vai em uma folha de estilo à parte na TV | Trocar a cor não refaz a tela nem mexe no cronômetro; funciona em TV antiga |
| O relógio usa a hora do servidor no fuso da academia | TV com hora errada mostra a hora certa |
| A prévia recebe o texto a cada tecla; o servidor, 1 segundo depois | APA-04 e APA-05 |

## Tarefas

- [x] **1. Servidor.** `lib/aparencia.js`, `lib/servidor/casa.js`. APA-01 a 03, 07.
- [x] **2. TV.** Cor, recado e relógio. APA-06.
- [x] **3. Tela.** `/sistema/aparencia`. APA-04, 05.
- [x] **4. Verificação.** Os 2 critérios, em `testes/casa.test.js` e no navegador.

## Fica para depois

- Logo da academia na TV: segunda etapa (decisão da spec).
