# Specs do Treino na TV

Usamos SDD (desenvolvimento guiado por specs): a spec diz **o que** o sistema faz e **por quê**. O plano técnico, as tarefas e o código vêm depois, a partir dela.

## Produto

O professor monta o treino no celular ou computador, envia para as TVs da academia e conduz a aula com cronômetro. A gestão cuida das TVs, da programação, dos anúncios e do que o professor pode mudar.

## Funcionalidades

A ordem é a sugerida para revisar e construir: cada uma depende só das anteriores, salvo indicação na própria spec.

| # | Spec | Prefixo | Status |
| --- | --- | --- | --- |
| 1 | [Acesso e papéis](01-acesso.md) | ACE | Em construção |
| 2 | [Conexão da TV](02-conexao-da-tv.md) | CON | Em construção |
| 3 | [Treinos](03-treinos.md) | TRE | Em construção |
| 4 | [Envio para a TV](04-envio-para-a-tv.md) | ENV | Em construção |
| 5 | [Programação](05-programacao.md) | PRO | Em construção |
| 6 | [Aula ao vivo](06-aula-ao-vivo.md) | AUL | Em construção |
| 7 | [Início e menu](07-inicio-e-menu.md) | INI | Aprovada |
| 8 | [Blocos salvos e travas](08-blocos-salvos-e-travas.md) | BLO | Aprovada |
| 9 | [Equipamentos](09-equipamentos.md) | EQP | Aprovada |
| 10 | [Importar PDF](10-importar-pdf.md) | PDF | Aprovada |
| 11 | [Propaganda](11-propaganda.md) | ADS | Aprovada |
| 12 | [Aparência](12-aparencia.md) | APA | Aprovada |
| 13 | [Imagem do exercício](13-imagem-do-exercicio.md) | IMG | Aprovada |
| 14 | [Calendário](14-calendario.md) | CAL | Aprovada |
| 15 | [Relatório de uso](15-relatorio.md) | REL | Aprovada |
| 16 | [Recado na hora](16-recado-na-hora.md) | REC | Aprovada |
| 17 | [Treino no celular do aluno](17-treino-no-celular.md) | ALU | Aprovada |
| 18 | [Unidades e novas academias](18-unidades.md) | UNI | Aprovada |
| 19 | [Alunos](19-alunos.md) | ALN | Aprovada |
| 20 | [Site da academia](20-site-da-academia.md) | SIT | Aprovada |
| 21 | [Plano e cobrança](21-plano-e-cobranca.md) | COB | Aprovada |
| 22 | [Matrícula e mensalidade do aluno](22-mensalidade-do-aluno.md) | MEN | Aprovada |
| 23 | [Área do aluno](23-area-do-aluno.md) | ARE | Aprovada |
| 24 | [Pagamento que se confirma sozinho](24-pagamento-online.md) | PAG | Aprovada |
| 25 | [Backup e registro de erros](25-backup-e-erros.md) | BKP, ERR | Aprovada |
| 26 | [Termos de uso e privacidade](26-termos-e-privacidade.md) | LEG | Aprovada |
| 27 | [Página de venda e painel](27-vendas-e-painel.md) | VEN | Aprovada |
| 28 | [Nota fiscal](28-nota-fiscal.md) | NOT | Aprovada |
| 29 | [Indicação](29-indicacao.md) | IND | Aprovada |

As specs 1 a 6 formam o mínimo para uma academia dar aula com o sistema.

## Como ler

- Cada regra tem um código (`AUL-05`), usado depois nas tarefas, nos testes e nos commits.
- Regra sem marca vem do protótipo (`public/telas/App.html`).
- **[novo]** é proposta que não está no protótipo e precisa de aprovação. Em spec aprovada, já foi aceita.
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
- **GER-04** A TV reflete uma ação em até 2 segundos, com conexão normal e o aviso às TVs ligado (CON-24). Sem ele, em até 5 segundos. **[novo]**
- **GER-05** As telas de operação funcionam bem em celular de 360 px, com teclado e com leitor de tela.
- **GER-06** A tela da TV funciona no navegador da smart TV e em um aparelho ligado a ela, como um TV box. O modelo mínimo está em aberto na [spec 2](02-conexao-da-tv.md).
- **GER-07** Os dados de uma academia nunca aparecem para outra.

## Fora do escopo por enquanto

Cobrança recorrente no cartão do aluno e tela apagada por horário.
