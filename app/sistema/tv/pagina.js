import { EQUIP } from "../../../lib/equipamento.js";

// Página da TV, fora do React: precisa abrir em navegador de TV antigo (CON-18).
// A prévia usa a mesma página, com o conteúdo já dentro dela.
// Sem gap de flex, clamp, grid ou inset: faltam em navegadores anteriores a 2020.
const icones = JSON.stringify(Object.fromEntries(Object.entries(EQUIP).map(([k, [, desenho]]) => [k, desenho]))).replace(/</g, "\\u003c");

export const pagina = (previa) => `<!doctype html>
<html lang="pt-BR"${previa ? ' class="previa"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Treino na TV</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Barlow+Condensed:700|Inter:400,600&display=swap">
<style>
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #08090b; color: #f5f6f7; font-family: Inter, Arial, sans-serif; font-size: 16px; }
@media (min-width: 900px) { html, body { font-size: 1.7vw; } }
#tela { display: table; width: 100%; height: 100%; text-align: center; }
.meio { display: table-cell; vertical-align: middle; padding: 1.5em; }
h1 { margin: 0 0 .5em; font: 700 2.7em/1.1 "Barlow Condensed", "Arial Narrow", Arial, sans-serif; }
.academia { font-size: 5.5em; margin: 0; overflow-wrap: break-word; word-wrap: break-word; }
.cod { margin: 0 0 .25em; font: 700 8em/1 "Barlow Condensed", "Arial Narrow", Arial, sans-serif; letter-spacing: .04em; color: #ff5c1a; white-space: nowrap; }
html.previa, html.previa body { font-size: 1.7vw; overflow: hidden; }
@media (max-width: 899px) { html:not(.previa) .cod { font-size: 5em; } html:not(.previa) .academia { font-size: 3.5em; } }
/* Treino: medidas em vw, e o tv.js escolhe a maior letra que cabe. */
.treino { position: fixed; top: 0; left: 0; width: 100%; height: 100%; padding: 2.4vw 2.4vw 0; overflow: hidden; text-align: left; }
.treino .casa { font: 700 2.2vw/1 "Barlow Condensed", "Arial Narrow", Arial, sans-serif; color: #a3a9b2; }
.treino .casa span { float: right; margin-left: 1em; }
.treino .casa.com { height: 3.6vw; margin-top: -.6vw; }
.logo { width: auto; vertical-align: top; }
.casa .logo { height: 3.6vw; max-width: 40vw; object-fit: contain; object-position: left top; }
.academia .logo { max-width: 70vw; height: 26vw; object-fit: contain; }
.logo.placa { background: #fff; border-radius: .6vw; padding: .3vw .8vw; }
.academia .logo.placa { padding: 2vw 3vw; border-radius: 1.5vw; }
.treino h1 { margin: .6vw 0 1.2vw; font-size: 4.6vw; line-height: 1; color: #ff5c1a; }
.fila { display: table; table-layout: fixed; width: 100%; border-spacing: 1vw; margin: 0 -1vw; width: calc(100% + 2vw); }
.fila + .fila { margin-top: -1vw; }
#fina { overflow: hidden; }
#fina span { display: inline-block; margin: 1vw 1vw 0 0; padding: .45vw 1.2vw; background: #15171c; border-radius: .9vw; font: 700 2vw/1.25 "Barlow Condensed", "Arial Narrow", Arial, sans-serif; }
#fina b { margin-left: .3em; color: #a3a9b2; }
#fina .vez { background: #ff5c1a; color: #0c0d10; }
#fina .vez b { color: #0c0d10; }
.bl { display: table-cell; padding: 1.2vw 1.4vw; background: #15171c; border-radius: .9vw; vertical-align: top; }
.bl.nada { background: none; }
.bl h2 { margin: 0; font: 700 1.35em/1.1 "Barlow Condensed", "Arial Narrow", Arial, sans-serif; word-wrap: break-word; }
.bl small { display: block; margin: .15em 0 .35em; font-size: .72em; color: #a3a9b2; }
.ex { padding: .38em 0; border-top: 1px solid #2b2e35; line-height: 1.22; word-wrap: break-word; }
.ex b { display: block; color: #fff; }
#lados { margin-top: .6vw; }
#lados h1 { margin: 0 0 .35em; font-size: 1.7em; word-wrap: break-word; }
#lados h2 { margin-top: .5em; font-size: 1.2em; }
#lados h1 + h2 { margin-top: 0; }
.lado { float: left; width: 48.5%; }
.lado + .lado { margin-left: 3%; }
.junto .ex { padding: .2em 0; }
.junto .ex b { display: inline; margin-left: .3em; }
.faixas .ex { display: inline-block; vertical-align: top; width: 31.5%; margin-right: 1.5%; }
.ic { width: 1em; height: 1em; margin-right: .35em; vertical-align: -.13em; color: #ff5c1a; }
.recado { position: absolute; left: 0; right: 0; bottom: 0; height: 4.2vw; padding: 0 2.8vw; overflow: hidden; background: #15171c; color: #f5f6f7; font: 700 2.2vw/4.2vw "Barlow Condensed", "Arial Narrow", Arial, sans-serif; text-overflow: ellipsis; white-space: nowrap; }
.comrec .pe { bottom: 4.2vw; padding-bottom: 1.2vw; }
.qrt { width: 8.6vw; padding: .6vw .6vw .4vw; background: #fff; border-radius: .6vw; text-align: center; }
.qrt svg { display: block; width: 100%; height: 7.4vw; }
.qrt span { display: block; margin-top: .2vw; font: 600 .82vw/1.2 Inter, Arial, sans-serif; color: #0c0d10; white-space: nowrap; }
.treino > .qrt { position: absolute; top: 1.2vw; right: 2.4vw; }
.comqrt .casa, .comqrt h1 { padding-right: 10.4vw; }
.lqr { display: table-cell; width: 10vw; vertical-align: top; }
/* Partes soltas (APA-19) */
.parte { position: absolute; overflow: hidden; }
.parte > div { position: relative; width: 100%; font: 700 1em/1 "Barlow Condensed", "Arial Narrow", Arial, sans-serif; word-wrap: break-word; }
.p-blocos > div { height: 100%; font: 400 1em/1.4 Inter, Arial, sans-serif; }
.p-marca > div, .p-qr > div { height: 100%; }
.p-relogio > div { text-align: right; }
.solto .casa { height: 100%; font-size: 1em; }
.solto .casa .logo { width: 100%; height: 100%; max-width: none; }
.solto .casa .logo.placa { width: auto; max-width: 100%; }
.solto h1 { margin: 0; font-size: 1em; line-height: 1; }
.solto h1 small { font-size: .5em; color: #a3a9b2; }
.solto .p-recado { background: #15171c; }
.solto .p-recado > div { padding: .3em .8em; line-height: 1.1; }
.solto .fila { margin: 0; width: 100%; border-spacing: 0; }
.solto .bl + .bl { border-left: 1vw solid transparent; background-clip: padding-box; }
.solto .fila + .fila { margin-top: 1vw; }
.solto #fina span { margin: 0 1vw 1vw 0; }
.solto .qrt { width: 100%; height: 100%; }
.solto .qrt svg { height: 82%; }
/* Propaganda */
.ad { display: table; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: #ff5c1a; color: #0c0d10; text-align: center; }
.ad.foto { background: #000; }
.foto > div { visibility: hidden; }
.foto > .qr { visibility: visible; }
.foto img, .foto video { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: contain; }
.ad > div { display: table-cell; vertical-align: middle; padding: 3vw 6vw; }
.ad small { display: block; margin-bottom: 1.6vw; font-size: 2.4vw; font-weight: 600; }
.ad h1 { margin: 0; font-size: 8.6vw; line-height: 1; word-wrap: break-word; }
.ad > .qr { display: block; position: absolute; right: 4vw; top: 50%; width: 24vw; height: 24vw; margin-top: -13.5vw; padding: 1.5vw; background: #fff; border-radius: 1vw; }
.ad.foto > .qr { top: auto; bottom: 2.5vw; right: 2.5vw; width: 15vw; height: 15vw; padding: 1.2vw; }
.qr svg { display: block; width: 100%; height: 100%; }
.ad.comqr > div:not(.qr) { padding-right: 35vw; }
.comqr h1 { font-size: 6.6vw; }
.ad p { max-width: none; margin: 2vw 0 0; font-size: 3.4vw; font-weight: 600; line-height: 1.25; color: #0c0d10; word-wrap: break-word; }
/* Fechada: quase apagada, para não marcar a tela durante a noite, seja qual for o fundo. */
.fechada { position: fixed; top: 0; left: 0; width: 100%; height: 100%; padding: 22vw 4vw 0; background: #08090b; }
.fechada h1 { margin: 0; font-size: 3em; color: #4a4e57; }
.fechada p { margin-top: .4em; color: #4a4e57; }
/* Aula */
.aula { position: fixed; top: 0; left: 0; width: 100%; height: 100%; padding: 2.4vw 2.8vw; overflow: hidden; text-align: left; }
.aula small { display: block; font: 600 1.7vw/1.3 Inter, Arial, sans-serif; color: #a3a9b2; }
.aula h1 { margin: .3vw 0; font-size: 5.2vw; line-height: 1; color: #ff5c1a; word-wrap: break-word; }
.aula .topo { display: table; width: 100%; table-layout: fixed; margin-bottom: 1.6vw; }
.aula .tit { display: table-cell; vertical-align: top; }
.aula .rel { display: table-cell; width: 30vw; vertical-align: top; text-align: right; }
#rel, #desc, .num { font-family: "Barlow Condensed", "Arial Narrow", Arial, sans-serif; font-weight: 700; line-height: .95; }
#rel { font-size: 11.5vw; line-height: .85; padding-bottom: .8vw; }
#rel.alivio, .alivio + small { color: #7fd1ff; }
.parado #rel, .parado small { color: #ffc24b; }
.lado2 { display: table-cell; width: 34vw; vertical-align: middle; text-align: right; }
.grande .topo { margin-bottom: 1vw; }
.grande .lado2 small { display: inline-block; margin-right: 1.2vw; }
.selo { display: inline-block; padding: .3vw 1.2vw; background: #ff5c1a; color: #0c0d10; border-radius: .6vw; font: 700 2.4vw/1.3 "Barlow Condensed", "Arial Narrow", Arial, sans-serif; }
.painel { padding: 1.4vw 0 1vw; margin-bottom: .4vw; background: #ff5c1a; color: #0c0d10; border-radius: 1vw; text-align: center; }
.aula .painel small { color: #0c0d10; font-size: 2.2vw; }
.painel #rel { font-size: 24vw; line-height: .82; padding: 0; }
.aula .painel.parado { background: #ffc24b; }
.aula .painel.alivio { background: #7fd1ff; }
.aula .painel #rel, .aula .painel.parado #rel, .aula .painel small { color: #0c0d10; }
.ct { display: table; table-layout: fixed; width: 102vw; width: calc(100% + 1.6vw); margin: 0 -.8vw; border-spacing: .8vw 0; padding-top: .8vw; }
.ct i, .ct em { display: table-cell; font-style: normal; }
.ct i { padding: .45em .6em; background: #15171c; border-radius: .7vw; vertical-align: middle; line-height: 1.15; word-wrap: break-word; }
.ct .parte { vertical-align: top; }
.ct strong { display: block; margin-bottom: .15em; font: 700 1.1em/1.1 "Barlow Condensed", "Arial Narrow", Arial, sans-serif; color: #a3a9b2; }
.ct b { display: inline-block; margin-left: .4em; }
.lin { display: table; width: 100%; table-layout: fixed; padding: .28em 0; border-top: 1px solid #2b2e35; line-height: 1.15; page-break-inside: avoid; break-inside: avoid; }
.lin span, .lin b { display: table-cell; vertical-align: middle; word-wrap: break-word; }
.lin b { width: 42%; padding-left: .6em; text-align: right; }
.aula .vez, .aula .vez b, .aula .vez .ic { color: #0c0d10; }
.aula .vez { background: #ff5c1a; }
.ct div.vez { border-radius: .4vw; }
#prox { position: absolute; top: 1.6vw; left: 1.8vw; overflow: hidden; background: #f5f6f7; border-radius: .9vw; }
#prox div { padding: .7vw 1vw .8vw; font-size: 5vw; }
#prox small { color: #3b4048; font-size: 1.9vw; }
#prox b { display: block; color: #0c0d10; font: 700 1em/1 "Barlow Condensed", "Arial Narrow", Arial, sans-serif; word-wrap: break-word; }
#cabe { column-gap: 3vw; }
.nome { font: 700 1em/1 "Barlow Condensed", "Arial Narrow", Arial, sans-serif; word-wrap: break-word; }
.cad { margin-top: .3em; font-size: .52em; font-weight: 700; line-height: 1; }
.cad small { margin-right: .5em; font-size: .5em; font-weight: 600; opacity: .7; }
.carga { margin-top: .25em; font-size: .52em; font-weight: 600; line-height: 1.15; word-wrap: break-word; }
.um.com { padding-right: 36vw; position: relative; }
.um.fig { padding-right: 42vw; }
.figura { position: absolute; right: 2.8vw; width: 39vw; }
.figura img { width: 100%; height: 100%; object-fit: contain; object-position: right top; }
.um.fig .desc { width: 39vw; }
.desc { position: absolute; right: 0; top: 0; width: 33vw; padding: 1.4vw 0 1vw; background: #ff5c1a; color: #0c0d10; border-radius: 1vw; text-align: center; }
.desc small { color: #0c0d10; }
#desc { font-size: 11vw; }
.pe { position: absolute; left: 2.8vw; right: 2.8vw; bottom: 0; padding: 1vw 0 2.4vw; background: #08090b; font-size: 2.6vw; font-weight: 600; line-height: 1.2; }
.pe .sep { margin: 0 .5em; color: #a3a9b2; }
.conta { text-align: center; padding-top: 5vw; }
.conta p { margin: 0; max-width: none; font-size: 4vw; color: #f5f6f7; }
.num { font-size: 27vw; color: #ff5c1a; }
.conta h1 { color: #f5f6f7; }
ol { margin: 0 auto 1.4em; padding: 0; list-style: none; max-width: 48em; }
li { display: inline-block; vertical-align: top; width: 14em; margin: .4em; padding: 1em; background: #15171c; border-radius: .7em; text-align: left; line-height: 1.4; }
p { margin: 0 auto 1.4em; max-width: 34em; line-height: 1.5; color: #a3a9b2; }
button { margin: .3em .4em; padding: .8em 1.6em; border: 0; border-radius: .6em; background: #262a32; color: #f5f6f7; font: 600 1em Inter, Arial, sans-serif; cursor: pointer; }
button.pri { background: #ff5c1a; color: #0c0d10; }
button:focus { outline: 4px solid #f5f6f7; outline-offset: 4px; }
.canto { position: fixed; left: 1.2em; bottom: 1.2em; margin: 0; font-size: .8em; }
#aviso { position: fixed; right: 1.4em; bottom: 1.4em; padding: .5em 1em; border-radius: 2em; background: #1c1f25; color: #ffc24b; font-weight: 600; font-size: .8em; }
</style>
</head>
<body>
<div id="tela" aria-live="polite"><div class="meio"><noscript><h1>Esta TV não é compatível</h1><p>Ligue um aparelho, como um TV box.</p></noscript></div></div>
<div id="aviso" role="status" style="display:none">Sem conexão</div>
<script>
// CON-19: o que falta em navegador antigo demais.
(function () {
  function antiga() {
    window.tvAntiga = true;
    document.getElementById("tela").innerHTML = '<div class="meio"><h1>Esta TV não é compatível</h1><p>Ligue um aparelho, como um TV box.</p></div>';
  }
  if (!window.JSON || !window.XMLHttpRequest || !document.addEventListener || !Date.now || !document.querySelector) return antiga();
  window.onerror = function () { if (!window.tvPronta) antiga(); };
})();
</script>
${previa ? `<script>window.tvPrevia = ${JSON.stringify(previa).replace(/</g, "\\u003c")};</script>` : ""}
<script>window.tvVersao = "${process.env.TV_VERSAO ?? ""}";</script>
<script>window.tvIcones = ${icones};</script>
<script src="/sistema/tv.js"></script>
</body>
</html>`;
