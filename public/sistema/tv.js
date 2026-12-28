// Tela da TV. Só ES5: roda em navegador de TV antigo, sem compilar (testes/tvs.test.js confere).
(function () {
  "use strict";
  if (window.tvAntiga) return;

  var tela = document.getElementById("tela");
  var aviso = document.getElementById("aviso");
  var memoria = {};
  // Há TV que bloqueia o armazenamento: aí vale até desligar.
  function le(k) { try { return localStorage.getItem("tv-" + k) || memoria[k] || ""; } catch (e) { return memoria[k] || ""; } }
  function guarda(k, v) { memoria[k] = v; try { localStorage.setItem("tv-" + k, v); } catch (e) { /* segue só na memória */ } }

  var dados = null;       // última resposta do servidor: continua na tela sem internet (CON-14)
  var venceEm = 0;
  var falhas = 0;
  var som = "NAO_ATIVADO"; // ao recarregar, o navegador exige um toque de novo (CON-11)
  var passo = "testar";    // testar, ouviu, dicas
  var audio = null;
  var ultimoHtml = "";
  var previa = window.tvPrevia || null; // a mesma tela, dentro do sistema

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; });
  }
  function botao(acao, texto, classe) { return '<button type="button" data-a="' + acao + '" class="' + (classe || "") + '">' + texto + "</button>"; }

  // Três toques (CON-08).
  function tocar() {
    var Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!audio) audio = new Audio();
      if (audio.resume) audio.resume();
      for (var i = 0; i < 3; i++) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + 0.15 + i * 0.45;
        o.frequency.value = i === 2 ? 1175 : 880;
        o.connect(g); g.connect(audio.destination);
        g.gain.setValueAtTime(0.5, t);
        g.gain.linearRampToValueAtTime(0.0001, t + 0.3);
        o.start(t); o.stop(t + 0.32);
      }
    } catch (e) { audio = null; }
  }
  function audioLiberado() { return !!audio && (!audio.state || audio.state === "running"); }

  function htmlCodigo() {
    var c = Date.now() < venceEm ? dados.codigo : "";
    return "<h1>Conecte esta TV</h1>"
      + '<div class="cod">' + (c ? c.slice(0, 3) + " " + c.slice(3) : "··· ···") + "</div>"
      + "<ol><li><b>1.</b> No celular, entre com a conta da gestão.</li><li><b>2.</b> Abra TVs e toque em Conectar TV.</li>"
      + "<li><b>3.</b> Digite este código e o nome da sala.</li></ol><p>O código vale por 10 minutos e troca sozinho.</p>";
  }
  function htmlSom() {
    if (passo === "ouviu") return "<h1>Você ouviu os três toques?</h1>" + botao("ouvi", "Sim, ouvi", "pri") + botao("naoouvi", "Não ouvi");
    if (passo === "dicas") {
      return "<h1>Vamos resolver o som</h1><ol><li>Aumente o volume no controle da TV.</li><li>Confira se a TV está no mudo.</li>"
        + "<li>Se usa caixa de som, veja se ela está ligada.</li></ol>" + botao("testar", "Tocar de novo", "pri") + botao("semsom", "Continuar sem som");
    }
    return "<h1>TV " + esc(dados.nome) + " conectada</h1><p>Falta testar o som, que avisa o fim do descanso. São três toques.</p>"
      + botao("testar", "Ativar e testar o som", "pri");
  }
  function htmlConteudo() {
    var c = dados.conteudo;
    return (c && c.tipo === "treino" ? htmlTreino(c) : '<h1 class="academia">' + esc(dados.academia) + "</h1>")
      + (som === "FUNCIONANDO" || previa ? "" : botao("ativar", "Ativar o som", "canto"));
  }

  // Blocos em filas; o ajuste escolhe quantos por fila e o tamanho da letra.
  function htmlFilas(bs, porFila) {
    var h = "";
    for (var i = 0; i < bs.length; i += porFila) {
      h += '<div class="fila">';
      for (var k = i; k < i + porFila; k++) {
        var b = bs[k];
        if (!b) { h += '<div class="bl nada"></div>'; continue; }
        h += '<div class="bl"><h2>' + esc(b.nome) + "</h2><small>" + esc(b.formato) + (b.minutos ? " · " + b.minutos + " min" : "") + "</small>";
        for (var e = 0; e < b.exercicios.length; e++) {
          h += '<div class="ex">' + esc(b.exercicios[e].nome) + (b.exercicios[e].prescricao ? " <b>" + esc(b.exercicios[e].prescricao) + "</b>" : "") + "</div>";
        }
        h += "</div>";
      }
      h += "</div>";
    }
    return h;
  }
  function htmlTreino(c) {
    return '<div class="treino"><div class="casa"><span id="qual"></span>' + esc(dados.academia) + "</div><h1>" + esc(c.nome) + '</h1><div id="blocos"></div></div>';
  }
  // Corta entre blocos, no ponto em que as duas telas ficam mais parecidas (ENV-20).
  function divide(bs) {
    function peso(l) { var n = 0; for (var i = 0; i < l.length; i++) n += 2 + l[i].exercicios.length; return n; }
    var corte = 1, menor = Infinity;
    for (var i = 1; i < bs.length; i++) {
      var maior = Math.max(peso(bs.slice(0, i)), peso(bs.slice(i)));
      if (maior < menor) { menor = maior; corte = i; }
    }
    return [bs.slice(0, corte), bs.slice(corte)];
  }
  // A maior letra que cabe, em vw; 0 se nem a menor cabe.
  function mede(alvo, bs) {
    var largura = window.innerWidth, sobra = window.innerHeight - alvo.offsetTop - largura * 0.012;
    var melhor = { letra: 0, porFila: Math.min(6, bs.length), junto: true };
    // Se a letra ficar pequena, tenta de novo com a carga na mesma linha do exercício.
    for (var junto = 0; junto < 2 && melhor.letra < 1.5; junto++) {
      alvo.className = junto ? "junto" : "";
      for (var filas = 1; filas <= Math.min(4, bs.length); filas++) {
        var porFila = Math.ceil(bs.length / filas);
        if (porFila > 6) continue;
        alvo.innerHTML = htmlFilas(bs, porFila);
        for (var letra = 3; letra > melhor.letra && letra >= 1; letra = Math.round((letra - 0.1) * 10) / 10) {
          alvo.style.fontSize = letra + "vw";
          if (alvo.offsetHeight <= sobra) { melhor = { letra: letra, porFila: porFila, junto: !!junto }; break; }
        }
      }
    }
    return melhor;
  }
  // Pelo relógio, para as TVs trocarem juntas. Na prévia é mais rápido.
  function qualLado() { return Math.floor(Date.now() / (previa && !previa.viva ? 4000 : 20000)) % 2; }
  var lado = 0;
  function ajusta() {
    var alvo = document.getElementById("blocos"), bs = alvo && dados.conteudo.blocos;
    if (!bs) return;
    var partes = dados.conteudo.duasTelas && bs.length > 1 ? divide(bs) : [bs];
    lado = qualLado();
    var n = lado % partes.length, medidas = [], letra = 3;
    for (var i = 0; i < partes.length; i++) { medidas[i] = mede(alvo, partes[i]); letra = Math.min(letra, medidas[i].letra); }
    alvo.className = medidas[n].junto ? "junto" : "";
    alvo.innerHTML = htmlFilas(partes[n], medidas[n].porFila);
    alvo.style.fontSize = (letra || 1) + "vw"; // a mesma nas duas telas
    document.getElementById("qual").innerHTML = partes.length > 1 ? n + 1 + " de 2" : "";
    if (previa && window.parent !== window) window.parent.postMessage({ tvLetra: letra }, location.origin);
  }
  setInterval(function () {
    if (dados && dados.conteudo && dados.conteudo.duasTelas && qualLado() !== lado) ajusta();
  }, 500);

  function mostra() {
    var teste = !previa && dados && dados.estado === "conectada" && !le("som");
    var h = !dados ? "<p>Carregando…</p>" : dados.estado === "codigo" ? htmlCodigo() : teste ? htmlSom() : htmlConteudo();
    // Mudança só nos blocos não aparece em h: o envio entra na comparação.
    var chaveTela = h + (dados && dados.conteudo ? dados.conteudo.envio : "");
    if (chaveTela !== ultimoHtml) {
      ultimoHtml = chaveTela;
      tela.innerHTML = '<div class="meio">' + h + "</div>";
      if (!teste) ajusta();
      var b = tela.querySelector("button"); // controle remoto: já chega no botão
      if (b) b.focus();
    }
    aviso.style.display = falhas >= 2 || navigator.onLine === false ? "block" : "none"; // CON-20
  }

  var acoes = {
    testar: function () { tocar(); passo = "ouviu"; },
    ouvi: function () { som = "FUNCIONANDO"; guarda("som", "ok"); },
    naoouvi: function () { passo = "dicas"; },
    semsom: function () { som = "SEM_SOM"; guarda("som", "sem"); },
    ativar: function () {
      // Já ouviu nesta TV antes: um toque basta. Senão, refaz o teste.
      if (le("som") !== "ok") { guarda("som", ""); passo = "testar"; return; }
      tocar();
      setTimeout(function () { if (audioLiberado()) som = "FUNCIONANDO"; mostra(); }, 600);
    }
  };
  document.addEventListener("click", function (ev) {
    var a = ev.target.getAttribute && ev.target.getAttribute("data-a");
    if (a && acoes[a]) { acoes[a](); mostra(); }
  });

  function recebe(r) {
    if (r.estado === "codigo") {
      guarda("chave", r.chave);
      guarda("som", ""); som = "NAO_ATIVADO"; passo = "testar";
      venceEm = Date.now() + r.restam * 1000;
    } else if (r.conteudo.envio && !r.conteudo.blocos) {
      r.conteudo = dados.conteudo; // nada mudou: o servidor não repete os blocos
    }
    dados = r;
    // Para ligar sem internet já com o último conteúdo (CON-14).
    var texto = r.estado === "conectada" ? JSON.stringify(r) : "";
    if (texto !== le("ultimo")) guarda("ultimo", texto);
  }
  function sinal() {
    if (som === "FUNCIONANDO" && !audioLiberado()) som = "NAO_ATIVADO";
    var x = new XMLHttpRequest(), fim = false;
    function acaba(ok) {
      if (fim) return;
      fim = true;
      falhas = ok ? 0 : falhas + 1;
      mostra();
      setTimeout(sinal, 1500);
    }
    x.open("POST", "/sistema/tv/sinal", true);
    x.setRequestHeader("Content-Type", "application/json");
    x.timeout = 8000;
    x.onload = function () {
      var ok = false;
      if (x.status === 200) try { recebe(JSON.parse(x.responseText)); ok = true; } catch (e) { /* conta como falha */ }
      acaba(ok);
    };
    x.onerror = x.ontimeout = x.onabort = function () { acaba(false); };
    var tem = dados && dados.conteudo && dados.conteudo.envio;
    x.send(JSON.stringify({ chave: le("chave"), som: som, tem: tem || "" }));
  }

  // Prévia ao vivo: "Tela cheia" na lista de TVs.
  function acompanha() {
    var x = new XMLHttpRequest();
    x.open("GET", location.pathname + location.search + "&json=1", true);
    x.timeout = 8000;
    x.onload = function () { if (x.status === 200) try { dados = JSON.parse(x.responseText); mostra(); } catch (e) { /* tenta na próxima */ } };
    x.onloadend = function () { setTimeout(acompanha, 2000); };
    x.send();
  }

  window.addEventListener("resize", ajusta);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajusta);
  window.tvPronta = true;
  if (previa) {
    dados = previa.dados;
    mostra();
    if (previa.viva) setTimeout(acompanha, 2000);
    return;
  }
  window.addEventListener("online", mostra);
  window.addEventListener("offline", mostra);
  try { dados = JSON.parse(le("ultimo")); } catch (e) { dados = null; }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sistema/tv-guarda.js", { scope: "/sistema/tv" })["catch"](function () { /* sem ele, só não abre sem internet */ });
  mostra();
  sinal();
})();
