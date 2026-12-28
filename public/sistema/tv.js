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
    return '<h1 class="academia">' + esc(dados.academia) + "</h1>" + (som === "FUNCIONANDO" ? "" : botao("ativar", "Ativar o som", "canto"));
  }

  function mostra() {
    var h = !dados ? "<p>Carregando…</p>" : dados.estado === "codigo" ? htmlCodigo() : le("som") ? htmlConteudo() : htmlSom();
    if (h !== ultimoHtml) {
      ultimoHtml = h;
      tela.innerHTML = '<div class="meio">' + h + "</div>";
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
    }
    dados = r;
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
    x.send(JSON.stringify({ chave: le("chave"), som: som }));
  }

  window.addEventListener("online", mostra);
  window.addEventListener("offline", mostra);
  window.tvPronta = true;
  mostra();
  sinal();
})();
