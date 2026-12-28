# Plano: treinos

**Spec:** [03-treinos.md](../03-treinos.md)
**Objetivo:** criar, editar e arquivar treinos no celular, salvando sozinho e sem perder o que foi digitado.
**Execução:** nativa, com teste antes do código.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| Blocos e exercícios em um documento (`Json`) dentro do treino | São sempre lidos e gravados juntos, e a versão enviada para a TV (spec 4) será uma cópia do documento |
| Cada gravação informa a versão em que se baseou; versão velha é recusada | Uma pessoa nunca grava por cima da outra sem saber (TRE-18) |
| Gravação sem resposta é repetida igual antes de mandar a próxima | Se a internet cair depois de salvar, a pessoa não recebe aviso de conflito com ela mesma |
| O que ainda não foi salvo fica guardado no aparelho, por conta | Fechar a página ou perder a sessão não perde o texto (TRE-13) |
| Modalidade é gravada ao sair do campo | Evita "Cr", "Cros" nas sugestões |
| Regras do documento em `lib/treino.js`, usadas na tela e no servidor | Mesma validação dos dois lados |

## Tarefas

- [x] **1. Regras do documento.** `lib/treino.js`: formatos, limites, `problema`, `chaveModalidade`. TRE-04, 09, 10, 14.
- [x] **2. Banco e gravação.** `lib/servidor/treinos.js`: criar, copiar, salvar, arquivar, recuperar, listar. TRE-02 a 06, 17, 18, 20, 22.
- [x] **3. Telas.** `/sistema/treinos`, `/sistema/treinos/[id]`, `/sistema/treinos/arquivados`. TRE-01, 07, 08, 12, 13, 15, 19, 23.
- [x] **4. Verificação.** Critérios de aceite 2, 3, 4 e 6.

## Fica para as próximas specs

- Estados além de Rascunho (TRE-16) e critério 1: spec 4, que cria a versão enviada.
- Recusar arquivar treino em uso (TRE-21) e critério 5: specs 4, 5 e 6, que criam os usos.
- Iniciar aula (TRE-01): spec 6. Ícone de equipamento (TRE-11): spec 9. Importar PDF (TRE-02): spec 10.
