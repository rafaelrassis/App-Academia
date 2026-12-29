# Plano: propaganda

**Spec:** [11](../11-propaganda.md)
**Objetivo:** divulgar planos e serviços nas TVs quando não há aula.
**Execução:** nativa, com teste antes de publicar.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| Propaganda é uma opção ao lado do treino em horário, conteúdo padrão e troca à mão | Mesma ordem de prioridade de tudo o que a TV mostra (PRO-01) |
| A TV escolhe o anúncio pela hora do servidor | Duas TVs mostram o mesmo anúncio juntas, e a troca não gasta consulta |
| Validade é o último dia em que aparece | A TV já confere o conteúdo à meia-noite |
| A imagem fica no PostgreSQL, em tabela própria, com até 650 KB | Não exige outro serviço nem conta; 30 anúncios somam no máximo 20 MB |
| Quem tem o endereço da imagem abre sem login | A TV não tem login, e o anúncio já é público no salão; o endereço não dá para adivinhar |
| Trocar a imagem cria outro endereço | A TV e a Vercel guardam cada imagem para sempre, sem consultar o banco |
| Treino e propaganda juntos usam as colunas que já existem: treino preenchido e `propaganda` ligada | Sem migração; tudo que lê o treino da TV continua valendo |

## Tarefas

- [x] **1. Anúncios.** `lib/anuncio.js`, `lib/servidor/anuncios.js`. ADS-01 a 03, 09.
- [x] **2. TV e programação.** ADS-04, 06 a 08.
- [x] **3. Tela.** `/sistema/propaganda`. ADS-05.
- [x] **4. Verificação.** Os 2 critérios, em `testes/casa.test.js` e no navegador.
- [x] **5. Imagem.** `ImagemAnuncio`, `/sistema/tv/imagem/[id]`, redução no aparelho. ADS-10 a 12.
- [x] **6. Alternar.** Escolha `ads:<treino>` em todas as telas de conteúdo. ADS-13 e 14.

## Fica para depois

- Vídeo no anúncio.
