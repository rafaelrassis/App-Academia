# Plano: importar PDF e ajustes do primeiro teste

**Specs:** [10](../10-importar-pdf.md), partes da [7](../07-inicio-e-menu.md) e ENV-05 da [4](../04-envio-para-a-tv.md)

- [x] `lib/pdf.js` lê o PDF no aparelho, com as regras do protótipo (`lib/lepdf.js`), e devolve o formato do treino. PDF-02 a 05, 08, 09.
- [x] "Novo treino" ganha "Importar um PDF"; fechar a janela cancela. PDF-01, 10.
- [x] `Treino.pdfResumo` e `pdfTexto` guardam o texto até "Já conferi". PDF-06, 07.
- [x] Início com treinos, pendências e papel. INI-03, 05, 08, 10, 11.
- [x] "Enviar para a TV" no Início, na lista e na edição, com explicação quando não há TV ligada.

O leitor `public/sistema/pdf.worker.min.mjs` é cópia de `pdfjs-dist/legacy`; ao atualizar o pacote, copie de novo (há um teste para isso).
