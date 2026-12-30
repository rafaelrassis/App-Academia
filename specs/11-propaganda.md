# 11. Propaganda

**Status:** Aprovada (28/12/2026)

## Objetivo

Usar as TVs para divulgar planos e serviços quando não há aula.

## Regras

- **ADS-01** O anúncio tem título (obrigatório), texto e duração de 3 a 120 segundos (padrão: 8).
- **ADS-02** A gestão adiciona, ativa, desativa, muda a ordem e remove. Remover pede confirmação.
- **ADS-03** A gestão também pode editar um anúncio. **[novo]** (hoje só removendo e criando outro)
- **ADS-04** A TV passa os anúncios ativos em ordem, sem parar, cada um pela sua duração. **[novo]** (o protótipo troca sempre a cada 8 s)
- **ADS-05** A tela mostra quantos estão ativos, o tempo total do ciclo e uma prévia do primeiro.
- **ADS-06** Propaganda é um conteúdo: aparece quando escolhida em um horário, como conteúdo padrão ou em uma troca manual. Nunca interrompe uma aula.
- **ADS-07** Sem anúncio ativo, a TV mostra a Tela da academia.
- **ADS-08** O fundo usa a cor de destaque da [Aparência](12-aparencia.md).
- **ADS-09** O anúncio pode ter data de validade; vencido, para de aparecer sozinho, sem precisar desativar à mão. **[novo]**
- **ADS-10** O anúncio pode ter uma imagem, escolhida no celular ou computador. Na TV ela ocupa a tela inteira, sem corte e no lugar do título e do texto, que seguem valendo na lista e se a imagem não abrir. **[novo]**
- **ADS-11** A imagem é reduzida no aparelho antes de enviar, para até 1920 × 1080. Arquivo que não é imagem é recusado com o motivo. **[novo]**
- **ADS-12** A TV guarda as imagens e segue mostrando sem internet. **[novo]**
- **ADS-13** Ao escolher um treino em um horário, no conteúdo padrão, em uma troca ou em um envio, dá para marcar "Alternar com a propaganda". A TV mostra o treino pelo tempo que a gestão definir em Propaganda (10 a 600 segundos, padrão 40), um anúncio pelo tempo dele, o treino de novo, e segue com o próximo anúncio. **[novo]**
- **ADS-15** O anúncio pode ter um QR code, a partir de um link ou de um número de WhatsApp com DDD. Ele aparece ao lado do texto, ou no canto da imagem, sempre preto no branco. **[novo]**
- **ADS-14** Sem anúncio ativo, fica só o treino. Durante a aula não passa anúncio (ADS-06). **[novo]**
- **ADS-16** A gestão escolhe o que cada TV passa: Treino e propaganda (padrão), Só treino ou Só propaganda. A escolha fica em TVs, Programação e Propaganda, e vale na hora.
- **ADS-17** A TV só de propaganda passa os anúncios enquanto a academia está aberta, no lugar da programação, que fica guardada. Nenhuma TV fica travada: envio, troca à mão e aula funcionam nela, e depois os anúncios voltam. Se a gestão agendar um treino nela, ela volta a seguir a programação, com a propaganda como conteúdo padrão, e a tela avisa antes.
- **ADS-18** A TV só de treino segue a programação sem anúncio: onde houver "Alternar com a propaganda", fica o treino; onde houver só Propaganda, a Tela da academia. Anúncio escolhido à mão, em um envio ou uma troca, aparece.
- **ADS-19** A gestão escolhe em quais TVs cada anúncio passa. O padrão é todas, e uma TV nova já entra. A lista mostra quando ele não passa em todas.
- **ADS-20** O anúncio pode ter um vídeo no lugar da imagem, de até 30 segundos e 8 MB, em até 5 anúncios por academia. Na TV ele ocupa a tela inteira, sem corte e sem som, e recomeça se o tempo do anúncio for maior. O tempo na tela já vem com a duração do vídeo.
- **ADS-21** Vídeo longo, pesado ou de formato que muita TV não abre (o do iPhone) é refeito no próprio aparelho, em 1280 × 720. Se passar de 30 segundos, ficam os primeiros 30, e a tela avisa.
- **ADS-22** A TV busca o vídeo antes da vez dele e guarda. Enquanto não chega, ou se a TV não conseguir tocar, aparece a capa, que é um quadro do vídeo.
- **ADS-23** O anúncio pode ter o nome do anunciante, até 40 letras. Aparece na lista e, na TV, acima do título. Com imagem ou vídeo, não aparece na TV, porque a arte já traz a marca.
- **ADS-24** Anúncio que vence em até 7 dias, ou que já venceu, mostra na lista o botão Comprovante (REL-09).
- **ADS-25** A gestão de mais de uma unidade escolhe em quais unidades o anúncio passa. É o mesmo anúncio: mudar em uma muda em todas as marcadas. Ligar, ordem e escolha de TVs são de cada unidade, e o relatório conta cada uma à parte.
- **ADS-26** Desmarcar uma unidade tira o anúncio dela. Ao remover, a pessoa escolhe se tira só daqui ou de todas as unidades que cuida. Se uma unidade estiver no limite, nada muda em nenhuma, e a tela diz qual foi.

## Critérios de aceite

1. Dados anúncios de 10 s e 8 s ativos, então a TV mostra cada um pelo seu tempo e recomeça.
2. Dado o último anúncio ativo desativado, então a TV mostra o nome da academia, e não uma tela vazia.
3. Dado um anúncio com imagem, quando chega a vez dele, então a TV mostra só a imagem inteira.

## Decisões

- 28/12/2026, Rafael: spec aprovada. Anúncio tem data de validade, para evitar promoção vencida na TV (ADS-09).
- 28/12/2026, Rafael: imagem no anúncio fica para a segunda etapa.
- 29/12/2026, Rafael: imagem no anúncio entra agora (ADS-10 a 12).
- 29/12/2026, Rafael: treino e propaganda podem dividir o mesmo horário (ADS-13 e 14). O tempo de treino entre os anúncios é ajustável.
- 29/12/2026, Rafael: avançar antes do teste na academia; entra o QR code no anúncio (ADS-15).
- 29/12/2026, Rafael: "o gestor da academia escolhe em qual tv passa o treino e em qual passam as propagandas" (ADS-16 a 18).
- 29/12/2026, Rafael: "não deixa tarvado para uma unica tv passar o treino, o usuario pode escolher o que quer pssar nas duas tvs". A TV só de propaganda passou a aceitar treino e aula (ADS-17), e entrou a escolha de anúncios por TV (ADS-19).
- 30/12/2026, Rafael: "Sim" à etapa 3, com vídeo e anunciante (ADS-20 a 23). Os limites são proposta do Claude.
- 30/12/2026, Rafael: "Faça todas as pequenas e médias". Entram o anúncio em várias unidades e o comprovante na lista (ADS-24 a 26). Os detalhes são proposta do Claude.
