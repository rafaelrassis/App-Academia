# 3. Treinos

**Status:** Rascunho

## Objetivo

Montar e ajustar um treino rápido, no celular, sem medo de mudar a TV sem querer.

## Histórias

- Como professor, crio um treino em branco ou a partir de outro.
- Como professor, mudo a ordem, a carga e os exercícios entre uma aula e outra.

## Regras

### Criar e listar

- **TRE-01** A lista mostra nome, modalidade, número de blocos e estado de cada treino, com Editar e Iniciar aula.
- **TRE-02** "Novo treino" começa em branco, copiando um treino ou [importando um PDF](10-importar-pdf.md).
- **TRE-03** Em branco e em cópia, o nome é obrigatório. Modalidade vazia vira "Geral".
- **TRE-04** Em branco, o treino começa com o bloco Aquecimento, Tempo livre, 10 min.
- **TRE-05** A cópia é independente do original e nasce como Rascunho.
- **TRE-06** Dá para arquivar um treino e recuperá-lo. Treino na programação ou em aula não pode ser arquivado; o sistema diz onde ele está. **[novo]**

### Editar

- **TRE-07** Tudo salva sozinho e mostra "Salvo automaticamente".
- **TRE-08** Um bloco aberto por vez; os outros mostram um resumo (formato, minutos, número de exercícios).
- **TRE-09** O bloco tem nome, formato e minutos de 0 a 180. Vazio ou 0 significa tempo livre.
- **TRE-10** Formatos: Séries, AMRAP, EMOM, For time, Tabata, Rounds, Estações, Tempo livre.
- **TRE-11** O exercício tem nome, prescrição em texto livre e [ícone de equipamento](09-equipamentos.md).
- **TRE-12** Blocos e exercícios mudam de ordem por setas e podem ser removidos. Remover bloco pede confirmação.
- **TRE-13** Falha ao salvar aparece na hora e o texto digitado não se perde. **[novo]**
- **TRE-17** Qualquer professor edita qualquer treino da academia. A lista e a edição mostram quem mudou por último e quando.

### Validar

- **TRE-14** Para enviar ou iniciar aula, o treino precisa de nome, pelo menos um bloco, todo bloco com nome e exercício, e todo exercício com nome. Prescrição pode ficar vazia.
- **TRE-15** Ao falhar no envio, a tela abre o bloco com problema e diz o que falta.

### Estado

- **TRE-16** O treino mostra um só estado, nesta ordem de prioridade:

| Estado | Quando |
| --- | --- |
| Em aula | Há uma aula com ele |
| Rascunho | Nunca foi enviado |
| Mudanças não enviadas | O texto salvo difere da versão enviada |
| Na TV | Alguma TV conectada o mostra agora |
| Fora da TV | Já enviado, mas nenhuma TV conectada o mostra |

## Critérios de aceite

1. Dado um treino na TV, quando o professor muda uma carga, então o estado vira "Mudanças não enviadas" e a TV não muda.
2. Dado um exercício sem nome, quando toca em Revisar, então o bloco dele abre e o aviso explica o erro.
3. Dada uma cópia, quando ela é editada, então o original não muda.

## Decisões

- 26/12/2026, Rafael: professor edita treino de outro, mostrando quem mudou (TRE-17).

## Em aberto

- Duas pessoas editando o mesmo treino: recomendo avisar "Marina mudou este treino" e pedir para recarregar, em vez de um sobrescrever o outro.
