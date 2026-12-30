# 3. Treinos

**Status:** Em construção (aprovada em 28/12/2026)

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
- **TRE-22** Ao digitar a modalidade, o app sugere as já usadas na academia e aceita uma nova. Maiúsculas, acentos e espaços não criam modalidade repetida.
- **TRE-24** Ao digitar o exercício, o app sugere os nomes que a academia já usa e uma lista pronta de exercícios comuns. **[novo]**
- **TRE-23** A lista de treinos pode ser filtrada por modalidade e buscada por nome. **[novo]**
- **TRE-04** Em branco, o treino começa com o bloco Aquecimento, Tempo livre, 10 min.
- **TRE-05** A cópia é independente do original e nasce como Rascunho.
- **TRE-06** Qualquer pessoa da equipe arquiva um treino e o recupera quando quiser. Treino não é apagado.
- **TRE-20** O treino arquivado sai da lista e das escolhas de conteúdo e fica em "Arquivados". Ao voltar, volta igual.
- **TRE-21** Treino em aula, na programação, como conteúdo padrão ou em um envio que ainda vale não pode ser arquivado; o sistema diz onde ele está. **[novo]**

### Editar

- **TRE-07** Tudo salva sozinho e mostra "Salvo automaticamente".
- **TRE-08** Um bloco aberto por vez; os outros mostram um resumo (formato, minutos, número de exercícios).
- **TRE-09** O bloco tem nome, formato e minutos de 0 a 180. Vazio ou 0 significa tempo livre.
- **TRE-10** Formatos: Séries, AMRAP, EMOM, For time, Tabata, Rounds, Estações, Tempo livre.
- **TRE-25** No Tabata, o bloco pode ter outros segundos de força e de descanso (padrão 20 e 10, até 600 cada). No EMOM, só a força, até 59: o descanso é o que sobra do minuto, e vazio é o minuto inteiro. A tela diz quantas séries cabem nos minutos. Trocar o formato limpa os tempos. Aparece como "EMOM 40/20", também na TV e para o aluno, e vai junto no bloco salvo.
- **TRE-11** O exercício tem nome, prescrição em texto livre e [ícone de equipamento](09-equipamentos.md).
- **TRE-12** Blocos e exercícios mudam de ordem por setas e podem ser removidos. Remover bloco pede confirmação.
- **TRE-13** Falha ao salvar aparece na hora e o texto digitado não se perde. **[novo]**
- **TRE-17** Qualquer professor edita qualquer treino da academia. A lista e a edição mostram quem mudou por último e quando.
- **TRE-18** Se outra pessoa mudou o treino enquanto ele estava aberto, a próxima mudança não é salva por cima. O app avisa "Marina mudou este treino" e a pessoa escolhe: recarregar a versão da Marina ou ficar com a sua.
- **TRE-19** Enquanto a pessoa não escolhe, o que ela digitou continua na tela e o treino não pode ser enviado por ela.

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
- **TRE-26** Em Treinos, a gestão baixa uma planilha Excel com todos os treinos, inclusive os arquivados, um exercício por linha. A planilha pode voltar por Importar meses.

## Critérios de aceite

1. Dado um treino na TV, quando o professor muda uma carga, então o estado vira "Mudanças não enviadas" e a TV não muda.
2. Dado um exercício sem nome, quando toca em Revisar, então o bloco dele abre e o aviso explica o erro.
3. Dada uma cópia, quando ela é editada, então o original não muda.
4. Dados dois professores com o mesmo treino aberto, quando um salva e depois o outro muda algo, então o segundo vê o aviso e nada é perdido antes da escolha.
5. Dado um treino na programação de terça, quando alguém tenta arquivar, então o sistema recusa e mostra a TV e o horário.
6. Dada a modalidade "CrossFit" já usada, quando alguém digita "crossfit", então o treino fica como "CrossFit".

## Decisões

- 28/12/2026, Rafael: spec aprovada.
- 26/12/2026, Rafael: professor edita treino de outro, mostrando quem mudou (TRE-17).
- 26/12/2026, Rafael: edição ao mesmo tempo avisa e pede para recarregar (TRE-18).
- 26/12/2026, Rafael: treino que não usa mais é arquivado, nunca apagado (TRE-06).
- 26/12/2026, Rafael: modalidade digitada, com sugestões (TRE-22).
- 29/12/2026, Rafael: "continue olhando os prototipos e vamos avançar nas funcionalidades", com sugestões de exercício (TRE-24).
- 29/12/2026, Rafael: "Sim", sobre tempos de força e descanso ajustáveis no bloco (TRE-25).
- 30/12/2026, Rafael: "Faça todas as pequenas e médias". Entra a cópia dos treinos (TRE-26). Os detalhes são proposta do Claude.
