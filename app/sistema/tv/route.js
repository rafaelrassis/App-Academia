// Página da TV, fora do React: precisa abrir em navegador de TV antigo (CON-18).
// Sem gap de flex, clamp, grid ou inset: faltam em navegadores anteriores a 2020.
const HTML = `<!doctype html>
<html lang="pt-BR">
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
@media (max-width: 899px) { .cod { font-size: 5em; } .academia { font-size: 3.5em; } }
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
<script src="/sistema/tv.js"></script>
</body>
</html>`;

export const dynamic = "force-static";
export const GET = () => new Response(HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
