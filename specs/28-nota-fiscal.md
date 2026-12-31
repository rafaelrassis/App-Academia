# 28. Nota fiscal

**Status:** Aprovada (31/12/2026)

## Objetivo

A mensalidade paga pela academia vira nota fiscal de serviço, sem digitar no site da prefeitura.

## Regras

- **NOT-01** A equipe liga em Nota fiscal, com o token da Focus NFe, o CNPJ e os códigos que o contador informa. O token fica cifrado, como a chave do Mercado Pago (PAG-03).
- **NOT-02** Há ambiente de teste e de produção. A nota de teste não aparece para a academia e dá lugar à de verdade.
- **NOT-03** A emissão é por botão ou automática, uma vez por dia. A automática vem desligada, só existe em produção e pega apenas o que for pago depois de ligar.
- **NOT-04** Só mensalidade paga gera nota, e só uma. A referência é sempre a mesma: repetir o envio não duplica. Recusada, mostra o motivo e permite tentar de novo.
- **NOT-05** A gestão baixa a nota em Plano e cobrança.

## Critérios de aceite

1. Dados dois cliques em "Emitir nota", então sai uma nota só.
2. Dada uma resposta perdida no caminho, então o sistema consulta antes de enviar de novo.

## Fora desta spec

Cancelar nota (se faz no painel da Focus NFe), nota da academia para o aluno e cidades que não usam o padrão nacional.

## Decisões

- 31/12/2026, Rafael: "Faça todas sem perguntar". A Focus NFe é escolha do Claude: guarda o certificado digital fora do nosso sistema. É paga e exige CNPJ.
- Fontes: https://doc.focusnfe.com.br/reference/consultar_nfse_nacional e https://focusnfe.com.br/guides/nfse/municipios-integrados/municipios-da-nfse-nacional/. Os campos só foram testados com um servidor de mentira.
