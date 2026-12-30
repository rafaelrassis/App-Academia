# 8. Blocos salvos e travas

**Status:** Aprovada (28/12/2026)

## Objetivo

Reaproveitar blocos prontos na academia toda, com a gestão decidindo o que o professor pode mudar.

## Histórias

- Como professor, salvo um bloco que uso sempre e o adiciono a outro treino.
- Como gestão, padronizo o aquecimento e deixo o professor ajustar só a carga.

## Regras

### Blocos salvos

- **BLO-01** Os blocos salvos são de toda a academia e mostram quem salvou.
- **BLO-02** Só bloco completo (com nome e exercícios com nome) pode ser salvo.
- **BLO-03** Usar um bloco salvo coloca uma cópia no fim do treino. Dá para escolher vários. Mudar o bloco salvo depois não muda os treinos sozinho (BLO-18).
- **BLO-04** Se o treino tem o bloco inicial ainda vazio, ele sai quando entra um bloco salvo.
- **BLO-05** Salvar com um nome que já existe pede confirmação para substituir. Maiúsculas não diferenciam nomes.
- **BLO-06** Só quem salvou ou a gestão substitui ou remove. Bloco travado, só a gestão.
- **BLO-07** Remover da lista permite desfazer enquanto ela estiver aberta.
- **BLO-17** A lista de blocos salvos mostra quem mudou cada um e quando. **[novo]**
- **BLO-18** Ao substituir um bloco salvo, a tela lista os treinos que ainda têm a versão antiga, e a pessoa escolhe em quais trocar. A mesma lista abre depois, em "Usar bloco salvo". Cópia de antes desta regra, ou importada, é achada pelo nome.
- **BLO-19** Já vem marcado só o treino com a versão antiga sem ajuste. Bloco ajustado no treino, ou só com o mesmo nome, vem desmarcado e com aviso, porque a troca apaga o ajuste.
- **BLO-20** "Enviar também para a TV", ligado por padrão, vale só para treino já enviado e sem outra mudança esperando. A aula em andamento não muda. Atualiza quem pode mudar o bloco salvo (BLO-06), e o professor não troca bloco travado.

### Travas

- **BLO-08** A gestão define, em bloco salvo ou de treino, o que o professor pode:

| Nível | Conteúdo do bloco | Prescrição | Ordem do bloco no treino |
| --- | --- | --- | --- |
| Mudar tudo | Muda | Muda | Muda |
| Mudar só carga e repetições | Não muda | Muda | Muda |
| Só usar | Não muda | Não muda | Muda |

- **BLO-09** A cópia de um bloco travado mantém a trava.
- **BLO-10** O professor pode remover do treino um bloco travado que veio de bloco salvo ou de cópia de treino. Bloco travado pela gestão no próprio treino, não.
- **BLO-11** O professor não salva bloco travado. A trava nunca limita a gestão.

### Mudanças do professor

- **BLO-12** Quando o professor muda a prescrição de um bloco travado, o original fica guardado e aparece como "Era 4 × 10".
- **BLO-13** O professor pode voltar ao original. A gestão pode voltar ou aceitar. Aceitar torna a mudança o novo original.
- **BLO-14** Digitar de novo o valor original desfaz a marca de mudança.
- **BLO-15** A mudança do professor pode ir para a TV sem esperar a gestão.
- **BLO-16** Tirar a trava aceita as mudanças pendentes daquele bloco.

## Critérios de aceite

1. Dado um bloco "só carga e repetições", quando o professor muda `4 × 10` para `4 × 8`, então vê "Era 4 × 10" e a gestão vê 1 mudança para conferir.
2. Dado um bloco salvo pela Marina, quando o Lucas (professor) salva outro com o mesmo nome, então é recusado e o sistema pede outro nome.
3. Dado um bloco salvo usado em 3 treinos, quando é substituído, então os 3 treinos só mudam se a pessoa marcar na lista.

## Decisões

- 28/12/2026, Rafael: spec aprovada. Bloco salvo que muda não atualiza os treinos que já o usam (BLO-03); fica para depois oferecer à gestão "atualizar nos treinos que usam".
- 28/12/2026, Rafael: a gestão vê quem mudou um bloco salvo e quando (BLO-17).
- 30/12/2026, Rafael: "Testei funcionou, iniciei o 2", com a etapa 2. Muda a decisão de 28/12: o bloco salvo pode atualizar os treinos, se a pessoa escolher (BLO-18 a 20). As regras são proposta do Claude.
