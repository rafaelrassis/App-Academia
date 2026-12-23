# Specs do Treino na TV

Usamos SDD (desenvolvimento guiado por specs): a spec diz **o que** o sistema faz e **por quê**. O plano técnico, as tarefas e o código vêm depois, a partir dela.

## Produto

O professor monta o treino no celular ou computador, envia para as TVs da academia e conduz a aula com cronômetro. A gestão cuida das TVs, da programação, dos anúncios e do que o professor pode mudar.

## Funcionalidades

A ordem é a sugerida para revisar e construir: cada uma depende só das anteriores, salvo indicação na própria spec.

| # | Spec | Prefixo | Status |
| --- | --- | --- | --- |
| 1 | [Acesso e papéis](01-acesso.md) | ACE | Rascunho |
| 2 | [Conexão da TV](02-conexao-da-tv.md) | CON | Rascunho |
| 3 | [Treinos](03-treinos.md) | TRE | Rascunho |
| 4 | [Envio para a TV](04-envio-para-a-tv.md) | ENV | Rascunho |
| 5 | [Programação](05-programacao.md) | PRO | Rascunho |
| 6 | [Aula ao vivo](06-aula-ao-vivo.md) | AUL | Rascunho |
| 7 | [Início e menu](07-inicio-e-menu.md) | INI | Rascunho |
| 8 | [Blocos salvos e travas](08-blocos-salvos-e-travas.md) | BLO | Rascunho |
| 9 | [Equipamentos](09-equipamentos.md) | EQP | Rascunho |
| 10 | [Importar PDF](10-importar-pdf.md) | PDF | Rascunho |
| 11 | [Propaganda](11-propaganda.md) | ADS | Rascunho |
| 12 | [Aparência](12-aparencia.md) | APA | Rascunho |

As specs 1 a 6 formam o mínimo para uma academia dar aula com o sistema.

## Como ler

- Cada regra tem um código (`AUL-05`), usado depois nas tarefas, nos testes e nos commits.
- Regra sem marca vem do protótipo (`public/telas/App.html`).
- **[novo]** é proposta que não está no protótipo e precisa de aprovação.
- **Em aberto** lista decisões do Rafael, com uma recomendação.
- Status: Rascunho, Aprovada, Em construção, Pronta. Só spec aprovada vira plano e código.
- Se a spec aprovada e o protótipo divergirem, vale a spec.

## Vocabulário

| Termo | Significado |
| --- | --- |
| Treino | Nome, modalidade e uma lista ordenada de blocos |
| Bloco | Nome, formato, minutos (opcional) e uma lista ordenada de exercícios |
| Prescrição | Séries, repetições, carga e descanso de um exercício, em texto livre: `4 × 10 · 90s` |
| Enviar para a TV | Tornar uma versão do treino a que as TVs mostram. Nunca "publicar" ou "atualizar" |
| Mudança | Edição ainda não enviada. Nunca "alteração" ou "ajuste" |
| Aula | Execução de um treino em uma ou mais TVs, com cronômetro |
| Programação | O que cada TV mostra por dia da semana e horário |
| Conteúdo padrão | O que a TV mostra fora da programação |
| Tela da academia | Tela simples com o nome da academia |

## Regras gerais

- **GER-01** Dois papéis: professor e gestão. A gestão faz tudo o que o professor faz.
- **GER-02** O que é editado salva sozinho. Salvar nunca muda a TV; enviar muda. Exceção: Aparência e Propaganda valem na hora.
- **GER-03** Toda ação do celular funciona com TVs em outros aparelhos e redes. **[novo]** (hoje só no mesmo navegador)
- **GER-04** A TV reflete uma ação em até 2 segundos, com conexão normal. **[novo]**
- **GER-05** As telas de operação funcionam bem em celular de 360 px, com teclado e com leitor de tela.
- **GER-06** A TV precisa funcionar no navegador de smart TVs antigas. O modelo mínimo está em aberto.
- **GER-07** Os dados de uma academia nunca aparecem para outra. **[novo]**

## Decisões em aberto mais importantes

| Decisão | Recomendação | Spec |
| --- | --- | --- |
| Mais de uma aula ao mesmo tempo? | Sim, uma por TV | [6](06-aula-ao-vivo.md) |
| Várias academias no mesmo sistema? | Uma no lançamento, com os dados já separados por academia | [1](01-acesso.md) |
| Quem cria as contas dos professores? | A gestão, por convite | [1](01-acesso.md) |
| "Agendar um horário" repete toda semana? | Perguntar: só esta data ou toda semana | [4](04-envio-para-a-tv.md) |
| Aula esquecida aberta prende a TV? | Encerrar sozinha, com aviso | [6](06-aula-ao-vivo.md) |

## Fora do escopo por enquanto

Aplicativo ou área do aluno, pagamento, foto ou GIF de exercício, imagem em anúncio, layout livre da TV e tela apagada por horário.
