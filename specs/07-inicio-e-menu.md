# 7. Início e menu

**Status:** Aprovada (28/12/2026)

## Objetivo

Ao abrir o app, a pessoa vê a aula de agora e começa em dois toques.

## Regras

- **INI-01** O destaque do Início mostra o primeiro caso que existir:
  1. Aula em andamento, com "Controlar a aula"
  2. Treino programado para agora ou o próximo de hoje, com "Iniciar aula" e "Ver treino"
  3. "Nenhuma aula programada até o fim do dia", com "Escolher treino"
- **INI-02** "Hoje nas TVs" lista os treinos programados que ainda não terminaram, por horário, com a TV.
- **INI-03** "Precisa de atenção" lista TVs sem conexão, mudanças não enviadas e rascunhos, cada item com um atalho.
- **INI-04** A gestão vê também as [mudanças do professor para conferir](08-blocos-salvos-e-travas.md). Um treino com mudanças para conferir não se repete como "não enviadas".
- **INI-08** A gestão vê também os [pedidos de conta](01-acesso.md) esperando aprovação.
- **INI-05** Sem pendências, mostra "Tudo em ordem."
- **INI-06** O botão Menu abre uma gaveta com três grupos: Dia a dia (Início, Treinos, TVs), Gestão (Programação, Propaganda, Aparência, Equipamentos) e a conta. O professor não vê o grupo Gestão.
- **INI-07** O logo e o item Treinos usam o ícone de kettlebell.
- **INI-09** Com mais de uma aula ao mesmo tempo, o destaque mostra a de quem abriu; as outras aparecem em "Hoje nas TVs". **[novo]**
- **INI-12** "Precisa de atenção" avisa também da TV conectada com o som não ativado. Quem escolheu "Continuar sem som" não recebe o aviso. (Rafael, 29/12/2026)
- **INI-10** "Precisa de atenção" mostra rascunho antigo só da própria pessoa. **[novo]**

- **INI-11** O Início lista os 5 treinos mudados por último, com "Abrir" e "Enviar para a TV", e "Novo treino", para professor e gestão. Mostra também o papel da pessoa.
- **INI-13** O Início da gestão avisa 7 dias antes de um anúncio ativo vencer, e por 7 dias depois, com o caminho para o comprovante (ADS-24). Interessados do site ainda sem resposta também aparecem (SIT-08).
- **INI-14** A gestão de academia nova vê Primeiros passos no alto do Início: conectar a TV, criar um treino e enviar. Cada passo se marca sozinho, e o quadro some no primeiro envio.

## Critérios de aceite

1. Dado um treino programado para agora, quando o professor abre o app, então inicia a aula com Iniciar aula e Iniciar.
2. Dadas mudanças do professor em bloco travado, quando a gestão abre o Início, então vê quantas há e chega ao treino com um toque.

## Decisões

- 28/12/2026, Rafael: spec aprovada. Com várias aulas ao mesmo tempo, o destaque mostra a de quem abriu (INI-09).
- 28/12/2026, Rafael: "Precisa de atenção" mostra rascunho antigo só da própria pessoa, para não virar ruído (INI-10).
- 28/12/2026, Rafael, depois do teste: abrir treino direto no Início, para os dois papéis (INI-11). No código estão INI-01, 02, 03, 05 e 08 a 11.
- 28/12/2026, Rafael: enviou o ícone do app (halter e kettlebell). Vale no celular, no navegador e no app instalado. O logo dentro das telas segue o kettlebell simples (INI-07), que é legível em tamanho pequeno.
- 29/12/2026: INI-04, 06 e 07 no código. A gaveta traz também Horário de funcionamento e Contas no grupo Gestão.
- 29/12/2026: o botão do menu mostra três riscos no lugar da palavra (pedido do Rafael); o leitor de tela continua dizendo "Menu".
- 29/12/2026, Rafael: o app tem de ter o que os protótipos mostram. Entraram a TV de exemplo na entrada, a prévia da TV no Início, no envio e na aula, e os passos Montar, Revisar e Enviar.
- 30/12/2026, Rafael: "Faça todas as pequenas e médias". Entram os avisos de anúncio e de interessados (INI-13). Os detalhes são proposta do Claude.
