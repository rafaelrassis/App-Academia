# Plano: envio para a TV

**Spec:** [04-envio-para-a-tv.md](../04-envio-para-a-tv.md)
**Objetivo:** a TV mostra só o que alguém enviou, com prévia, desfazer e troca de conteúdo.
**Execução:** nativa, com teste antes do código.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| Cada envio é um registro que nunca muda; o treino aponta para o atual | Desfazer é apontar para o anterior, e o histórico sai de graça (ENV-13, 18) |
| Envio informa a versão do treino que a pessoa viu | Ninguém envia sem querer a mudança que outro acabou de salvar |
| A TV guarda o conteúdo e recebe de novo só quando o envio muda | Resposta pequena a cada consulta |
| Um só desenho da TV (`public/sistema/tv.js`); prévia, lista e tela cheia abrem a mesma página em um quadro | A prévia nunca fica diferente da TV |
| A letra é a maior que cabe, medida na própria tela | Vale para qualquer TV e quantidade de blocos |
| A página da TV fica guardada no aparelho (service worker) com o último conteúdo | A TV liga sem internet e já mostra o treino |
| "Fim do dia" usa o fuso da academia | O relógio da TV e o do servidor não decidem |

## Tarefas

- [x] **1. Regras.** `lib/servidor/envios.js`: `enviarTreino`, `desfazerEnvio`, `trocarConteudo`, `voltarProgramacao`, `conteudoDaTV`, `ondeEsta`. ENV-01, 02, 05 a 07, 13, 15, 16, 18; TRE-16, 21.
- [x] **2. TV.** `tv.js`, `/sistema/tv/previa`, `tv-guarda.js`. ENV-01, CON-14.
- [x] **3. Telas.** Editor com aviso fixo, `/sistema/treinos/[id]/revisar`, troca na lista de TVs. ENV-04, 05, 06, 09 a 12, 14, 15, 16.
- [x] **5. Duas telas.** `Envio.duasTelas`, `tv.js`, Revisar. ENV-19 a 21 e critério 5.
- [x] **4. Verificação.** Critérios 1 e 2 da spec 4 e critério 1 da spec 3.

## Fica para as próximas specs

- Agendar (ENV-08), "até a próxima troca da programação" (ENV-07) e critério 3: spec 5. Até lá, o envio vale até o fim do dia.
- Aula (ENV-03, 17, "Iniciar aula" em ENV-09) e critério 4: spec 6.
- O que separar para a aula (ENV-04): spec 9. Propaganda como conteúdo (ENV-15): spec 11.
