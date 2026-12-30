// Tela da TV. Só ES5: roda em navegador de TV antigo, sem compilar (testes/tvs.test.js confere).
(function () {
  "use strict";
  if (window.tvAntiga) return;

  var tela = document.getElementById("tela");
  var aviso = document.getElementById("aviso");
  var memoria = {};
  // CON-22: /tv2 guarda à parte, para duas TVs no mesmo navegador.
  var numero = /[?&]n=(2)/.exec(location.search), pre = "tv-" + (numero ? numero[1] + "-" : "");
  // Há TV que bloqueia o armazenamento: aí vale até desligar.
  function le(k) { try { return localStorage.getItem(pre + k) || memoria[k] || ""; } catch (e) { return memoria[k] || ""; } }
  function guarda(k, v) { memoria[k] = v; try { localStorage.setItem(pre + k, v); } catch (e) { /* segue só na memória */ } }

  var dados = null;       // última resposta do servidor: continua na tela sem internet (CON-14)
  var venceEm = 0;
  var falhas = 0;
  var som = "NAO_ATIVADO"; // ao recarregar, o navegador exige um toque de novo (CON-11)
  var passo = "testar";    // testar, ouviu, dicas
  var audio = null;
  var ultimoHtml = "";
  var previa = window.tvPrevia || null; // a mesma tela, dentro do sistema
  var ajuste = Number(le("ajuste")) || 0; // relógio do servidor menos o desta TV, que pode estar errado (AUL-10)
  var melhorVolta = Infinity;

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; });
  }
  function botao(acao, texto, classe) { return '<button type="button" data-a="' + acao + '" class="' + (classe || "") + '">' + texto + "</button>"; }

  // Três toques (CON-08). Com `nota`, um só, mais longo (AUL-26), ou um bipe `curto` (AUL-30).
  function tocar(nota, curto) {
    var Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!audio) audio = new Audio();
      if (audio.resume) audio.resume();
      var dura = curto ? 0.12 : nota ? 0.6 : 0.3;
      for (var i = 0; i < (nota ? 1 : 3); i++) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + (nota ? 0.02 : 0.15) + i * 0.45;
        o.frequency.value = nota || (i === 2 ? 1175 : 880);
        o.connect(g); g.connect(audio.destination);
        g.gain.setValueAtTime(0.5, t);
        g.gain.linearRampToValueAtTime(0.0001, t + dura);
        o.start(t); o.stop(t + dura + 0.02);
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
  // Aparência (spec 12). A cor vai em uma folha à parte: trocar não refaz a tela nem mexe no cronômetro.
  var folha = document.createElement("style"), pintada = "";
  document.getElementsByTagName("head")[0].appendChild(folha);
  function cara() { return (dados && dados.cara) || {}; }
  function pinta() {
    var c = /^#[0-9a-f]{6}$/i.test(cara().cor) ? cara().cor : "#ff5c1a", f = cara().fundo || [], t = cara().tinta, foto = cara().foto, quer = JSON.stringify([c, f, cara().titulo, t, foto, cara().veu]);
    if (quer === pintada) return;
    pintada = quer;
    folha.textContent = ".cod,.treino h1,.aula h1,.num,.ic{color:" + c + "}.conta h1{color:#f5f6f7}.desc,.ad,.painel,.selo,#fina .vez,.aula .vez,button.pri{background:" + c + "}.aula .lin.vez{border-color:" + c + ";box-shadow:-.8vw 0 0 " + c + ",.8vw 0 0 " + c + "}"
      + (/^(#[0-9a-f]{6},?){3}$/i.test(f.join()) ? "html,body,.pe{background:" + f[0] + "}.bl,.recado,.ct i,li,#fina span,.solto .p-recado{background:" + f[1] + "}.ex,.lin{border-color:" + f[2] + "}" : "")
      + (t ? tintas(c, f, t) : "") + (foto ? retrato(f[0], foto) : "")
      + (cara().titulo === "centro" ? ".treino h1{text-align:center}" : "");
  }
  // Cor exata ou fundo claro (APA-15 e 16): as letras vêm prontas do servidor, já com contraste.
  function tintas(c, f, t) {
    return "html,body,.recado,.p-recado,.ex b,.conta p,.conta h1,button.canto{color:" + t.texto + "}.treino .casa,.solto h1 small,#fina b,.bl small,.aula small,.ct strong,.pe .sep,.meio p{color:" + t.mudo + "}"
      + ".treino h1,.aula h1,.num,.ic{color:" + t.letra + "}.aula.conta h1{color:" + t.texto + "}button.canto{background:" + f[1] + "}"
      + ".ad,.ad h1,.ad p,.ad small,.selo,button.pri,.desc,.aula .desc small,#fina .vez,#fina .vez b,.aula .vez,.aula .vez b,.aula .vez .ic,.aula .painel #rel,.aula .painel small{color:" + t.sobre + "}#fina .vez{background:" + c + "}"
      + ".fechada p{color:#4a4e57}.aula .painel.parado #rel,.aula .painel.parado small,.aula .painel.alivio #rel,.aula .painel.alivio small{color:#0c0d10}"
      + (t.clara ? "" : "#rel.alivio,.alivio + small{color:#0b5f8f}.parado #rel,.parado small{color:#8a4b00}#prox{background:#14161a}#prox b{color:#fff}#prox small{color:#c9ced6}");
  }
  // Imagem de fundo (APA-17), coberta pela cor do fundo.
  function retrato(tela, foto) {
    var n = [1, 3, 5], v = Math.min(95, Math.max(50, Number(cara().veu) || 70)) / 100;
    for (var i = 0; i < 3; i++) n[i] = parseInt(tela.slice(n[i], n[i] + 2), 16);
    var cor = "rgba(" + n.join() + "," + v + ")";
    return "body{background:" + tela + " linear-gradient(" + cor + "," + cor + ") center/cover no-repeat;background-image:linear-gradient(" + cor + "," + cor + "),url(" + daImagem(foto) + ")}";
  }
  function poeHora() {
    var alvo = document.getElementById("hora"), d = new Date(Date.now() + ajuste + (cara().fuso || 0)), h = d.getUTCHours(), m = d.getUTCMinutes();
    var t = (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
    if (alvo && alvo.innerHTML !== t) alvo.innerHTML = t;
  }
  setInterval(poeHora, 1000);
  function recado() { return cara().recado ? '<div class="recado">' + esc(cara().recado) + "</div>" : ""; }
  // Logo da academia (APA-11 e 12). Se não abrir, volta o nome.
  function casa() {
    var c = cara();
    return c.logo ? '<img class="logo' + (c.placa ? " placa" : "") + '" alt="" src="' + daImagem(c.logo) + '" onerror="tvSemLogo(this)">' : esc(dados.academia);
  }
  window.tvSemLogo = function (img) { img.parentNode.replaceChild(document.createTextNode(dados.academia), img); if (cara().partes) ajusta(); };
  // ALU-01
  function qrTreino() {
    var q = cara().qr;
    return q ? '<div class="qrt"><svg viewBox="0 0 ' + Number(q.n) + " " + Number(q.n) + '" shape-rendering="crispEdges"><path d="' + esc(q.d) + '"/></svg><span>Treino no celular</span></div>' : "";
  }
  function altoRecado() { var r = tela.querySelector(".recado"); return r ? r.offsetHeight : 0; }
  function icone(k) {
    var l = window.tvIcones || {};
    return l.hasOwnProperty(k) ? '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + l[k] + "</svg>" : "";
  }

  // Propaganda: pelo relógio, para as TVs mostrarem o mesmo anúncio juntas (ADS-04).
  // Com `base`, o treino aparece por esse tempo antes de cada anúncio, e a vez dele é -1 (ADS-13).
  var anuncio = -2;
  function qualAnuncio(c) {
    var l = c.anuncios, base = c.base || 0, total = 0, i;
    for (i = 0; i < l.length; i++) total += base + l[i].segundos;
    var t = ((Date.now() + ajuste) / 1000) % total;
    for (i = 0; i < l.length; i++) { if (t < base) return -1; t -= base + l[i].segundos; if (t < 0) return i; }
    return l.length - 1;
  }
  function daImagem(id) { return "/sistema/tv/imagem/" + encodeURIComponent(id); }
  // Busca todas antes da vez delas, para trocar sem tela preta e guardar para ficar sem internet (ADS-12).
  var fotos = {};
  var adiantada = "";
  function adianta(l, campo) {
    for (var i = 0; i < l.length; i++) {
      var id = l[i][campo];
      if (id && !fotos[id]) { fotos[id] = new Image(); fotos[id].src = daImagem(id); }
    }
  }
  // Vídeo do anúncio (ADS-22): vem em pedaços e fica na memória, para repetir sem buscar de novo e sem internet. Enquanto não chega, fica a capa.
  var filmes = {};
  function baixa(v, n, partes) {
    var x = new XMLHttpRequest();
    function falha() { setTimeout(function () { if (filmes[v.id] && !filmes[v.id].url) { delete filmes[v.id]; if (dados && dados.conteudo && dados.conteudo.anuncios) adiantaVideos(dados.conteudo.anuncios); } }, 60000); }
    x.onload = function () {
      if (x.status !== 200 || !x.response) return falha();
      if (!filmes[v.id]) return; // saiu da lista no meio
      partes.push(x.response);
      if (n + 1 < v.partes) return baixa(v, n + 1, partes);
      filmes[v.id].url = (window.URL || window.webkitURL).createObjectURL(new Blob(partes, { type: v.tipo }));
      mostra();
    };
    x.onerror = x.ontimeout = falha;
    x.open("GET", "/sistema/tv/video/" + encodeURIComponent(v.id) + "/" + n);
    x.responseType = "blob"; x.timeout = 120000;
    x.send();
  }
  function adiantaVideos(l) {
    if (previa || !window.Blob || !(window.URL || window.webkitURL)) return;
    var usa = {}, id;
    for (var i = 0; i < l.length; i++) if (l[i].video) {
      usa[l[i].video.id] = true;
      if (!filmes[l[i].video.id]) { filmes[l[i].video.id] = {}; baixa(l[i].video, 0, []); }
    }
    for (id in filmes) if (filmes.hasOwnProperty(id) && !usa[id]) { if (filmes[id].url) (window.URL || window.webkitURL).revokeObjectURL(filmes[id].url); delete filmes[id]; }
  }
  window.tvSemVideo = function (id) { if (filmes[id] && filmes[id].url) { filmes[id].ruim = true; mostra(); } };
  function htmlVideo(a) {
    var f = a.video && filmes[a.video.id];
    return f && f.url && !f.ruim ? '<video muted autoplay loop playsinline src="' + f.url + '" onerror="tvSemVideo(\'' + esc(a.video.id) + '\')"></video>' : "";
  }
  function htmlAnuncio(c) {
    var a = c.anuncios[anuncio], video = htmlVideo(a);
    // Se a imagem não abrir, ficam o título e o texto.
    var foto = a.imagem ? '<img alt="" src="' + daImagem(a.imagem) + '" onerror="this.parentNode.className=this.parentNode.className.replace(\' foto\',\'\');this.parentNode.removeChild(this)">' : "";
    return '<div class="ad' + (foto || video ? " foto" : "") + (a.qr ? " comqr" : "") + '">' + foto + video + "<div>" + (a.anunciante ? "<small>" + esc(a.anunciante) + "</small>" : "") + "<h1>" + esc(a.titulo) + "</h1>" + (a.texto ? "<p>" + esc(a.texto) + "</p>" : "") + "</div>" + (a.qr ? '<div class="qr"><svg viewBox="0 0 ' + Number(a.qr.n) + " " + Number(a.qr.n) + '" shape-rendering="crispEdges"><path d="' + esc(a.qr.d) + '"/></svg></div>' : "") + "</div>";
  }
  setInterval(function () {
    var c = dados && dados.estado === "conectada" && dados.conteudo;
    if (c && c.anuncios && qualAnuncio(c) !== anuncio) mostra();
    contaVez(c);
  }, 250);
  // REL-08: quantas vezes cada anúncio entrou nesta tela, por dia. Vai junto com o sinal, em lotes, e espera se não há internet.
  var vistos = {}, lote = null, contado = "", mandouEm = Date.now();
  try { vistos = JSON.parse(le("vistos")) || {}; } catch (e) { vistos = {}; }
  try { lote = JSON.parse(le("lote")); } catch (e) { lote = null; }
  function contaVez(c) {
    if (previa) return;
    var a = c && c.anuncios && anuncio >= 0 ? c.anuncios[anuncio] : null;
    if (!a || !a.id || !tela.querySelector(".ad") || document.visibilityState === "hidden") { contado = ""; return; }
    var total = 0, i, agora = Date.now() + ajuste;
    for (i = 0; i < c.anuncios.length; i++) total += (c.base || 0) + c.anuncios[i].segundos;
    var qual = c.envio + "/" + anuncio + "/" + Math.floor(agora / 1000 / total); // com um anúncio só, cada volta conta
    if (qual === contado) return;
    contado = qual;
    var dia = new Date(agora + (cara().fuso || 0)).toISOString().slice(0, 10);
    if (!vistos[dia]) {
      vistos[dia] = {};
      var dias = []; for (var d in vistos) if (vistos.hasOwnProperty(d)) dias.push(d);
      dias.sort(); while (dias.length > 8) delete vistos[dias.shift()];
    }
    vistos[dia][a.id] = (vistos[dia][a.id] || 0) + 1;
    guarda("vistos", JSON.stringify(vistos));
  }
  // O mesmo lote vai de novo até o servidor responder; ele não conta duas vezes.
  function loteDaVez() {
    if (!lote && Date.now() - mandouEm > 600000 && JSON.stringify(vistos) !== "{}") {
      lote = { lote: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), dias: vistos };
      vistos = {};
      guarda("lote", JSON.stringify(lote)); guarda("vistos", "{}");
    }
    return dados && dados.estado === "conectada" ? lote : null;
  }
  function loteChegou(foi) { if (foi && lote === foi) { lote = null; mandouEm = Date.now(); guarda("lote", ""); } }

  function htmlConteudo() {
    var c = dados.conteudo;
    if (c && c.anuncios) {
      adianta(c.anuncios, "imagem");
      adiantaVideos(c.anuncios);
      anuncio = qualAnuncio(c);
      if (anuncio >= 0) return htmlAnuncio(c) + semSom();
    }
    if (c && c.tipo === "aula") return htmlAula(c, tempos(c)) + semSom();
    if (c && c.tipo === "fechada") return '<div class="fechada"><h1>' + esc(dados.academia) + "</h1><p>" + esc(c.abre) + "</p></div>" + semSom();
    return (c && c.tipo === "treino" ? htmlTreino(c) : '<h1 class="academia">' + casa() + "</h1>" + (cara().naHora ? recado() : "")) + semSom();
  }
  function semSom() { return som === "FUNCIONANDO" || previa ? "" : botao("ativar", "Ativar o som", "canto"); }

  // AUL-33: as mesmas contas de avancada() e passagem() em lib/aula.js. Aqui o estado muda no lugar.
  function fimDe(c) {
    var e = c.estado, m = c.blocos[e.bloco].minutos;
    return e.auto && m && e.bloco < c.blocos.length - 1 ? e.desde + m * 60000 : null;
  }
  function avanca(c, agora) {
    var e = c.estado, t = e.pausadaEm || agora, fim = fimDe(c);
    while (fim !== null && t >= fim + 10000) { e.bloco++; e.exercicio = 0; e.desde = fim + 10000; e.descansoAte = null; fim = fimDe(c); }
  }
  function passagem(c, agora) {
    var fim = fimDe(c), t = c.estado.pausadaEm || agora;
    return fim !== null && t >= fim ? { resta: Math.ceil((fim + 10000 - t) / 1000), nome: c.blocos[c.estado.bloco + 1].nome } : null;
  }
  // Aula: a mesma conta de lib/aula.js. A TV segue sozinha, mesmo sem internet (CON-14).
  function tempos(c) {
    avanca(c, Date.now() + ajuste);
    var e = c.estado, agora = Date.now() + ajuste, t = e.pausadaEm || agora, minutos = c.blocos[e.bloco].minutos;
    var corrido = Math.max(0, t - e.desde), resta = minutos ? Math.max(0, minutos * 60000 - corrido) : null;
    return {
      falta: Math.max(0, Math.ceil((e.comecaEm - agora) / 1000)), pausada: !!e.pausadaEm, acabou: resta === 0,
      tempo: resta === null ? Math.floor(corrido / 1000) : Math.ceil(resta / 1000),
      descanso: e.descansoAte ? Math.max(0, Math.ceil((e.descansoAte - t) / 1000)) : 0,
      passa: passagem(c, agora),
      inter: resta === 0 ? null : intervalo(c.blocos[e.bloco], corrido)
    };
  }
  // TRE-25: [força, descanso] em segundos, como ritmo() em lib/treino.js.
  function ritmo(b) { return b.formato === "Tabata" ? [b.forca || 20, b.descanso || 10] : b.formato === "EMOM" ? (b.forca ? [b.forca, 60 - b.forca] : [60, 0]) : null; }
  function rotuloFormato(b) { return ritmo(b) && (b.forca || b.descanso) ? b.formato + " " + ritmo(b).join("/") : b.formato; }
  // AUL-24 a 26 e 32
  function intervalo(b, corrido) {
    var r = ritmo(b);
    if (!r) return null;
    var forca = r[0] * 1000, folga = r[1], volta = forca + folga * 1000, n = Math.floor(corrido / volta), dentro = corrido - n * volta, pausa = folga > 0 && dentro >= forca;
    var total = b.minutos ? Math.ceil(b.minutos * 60000 / volta) : 0, nome = b.formato === "EMOM" ? "minuto" : "série";
    return {
      volta: n, passo: folga ? n * 2 + (pausa ? 1 : 0) : n, resta: Math.ceil(((pausa || !folga ? volta : forca) - dentro) / 1000), ate: Math.ceil((volta - dentro) / 1000),
      descanso: pausa, folga: folga > 0, ultima: total > 0 && n + 1 >= total,
      texto: (folga ? (pausa ? "Descanso, " : "Força, ") + nome : "Minuto") + " " + (n + 1) + (total ? " de " + total : "")
    };
  }
  // AUL-28: a mesma conta de minutosDe() em lib/aula.js.
  function minutosDe(xs) {
    var atual = 0, total = 0, l = [];
    for (var i = 0; i < xs.length; i++) {
      if (/^min(uto)?s?\b/i.test(xs[i].nome)) {
        var n = /^min(?:uto)?\.?\s*(\d+)(?!\d|\s*(?:a|e|,|\/|&)\s*\d)/i.exec(xs[i].nome);
        if (!n || !Number(n[1])) return null;
        atual = Number(n[1]);
        total = Math.max(total, atual);
      }
      l.push(atual);
    }
    return total > 1 ? { minutos: l, total: total } : null;
  }
  // AUL-35: a mesma conta de cadencia() em lib/treino.js.
  function cadencia(p) {
    var m = /(?:^|[\s·,;|(]+)(?:cad[êe]ncia|cad\.?|tempo)\s*:?\s*([\dx](?:[-/][\dx]){2,3})(?![-/\d])\)?/i.exec(p);
    return m ? { cad: m[1].replace(/\//g, "-").toUpperCase(), resto: (p.slice(0, m.index) + p.slice(m.index + m[0].length)).replace(/^[\s·,;|]+|[\s·,;|]+$/g, "") } : { cad: "", resto: p };
  }
  // AUL-29 e 34: a mesma conta de aSeguir() em lib/aula.js.
  function aSeguir(formato, xs, inter, antes) {
    if (antes === undefined) antes = 10;
    var m = formato === "EMOM" && inter && antes > 0 && (inter.descanso || inter.ate <= antes) && !inter.ultima ? minutosDe(xs) : null, l = [];
    for (var i = 0; m && i < xs.length; i++) {
      if (m.minutos[i] === (inter.volta + 1) % m.total + 1) l.push((xs[i].nome.replace(/^min(?:uto)?\.?\s*\d+[\s\-–:.)]*/i, "") || xs[i].nome) + (xs[i].prescricao ? " " + xs[i].prescricao : ""));
    }
    return l.join(" + ");
  }
  function relogio(s) { return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + s % 60; }
  function numeros(c, t) {
    return { rel: t.acabou ? "0:00" : relogio(t.inter ? t.inter.resta : t.tempo), rot: t.inter && !t.pausada ? t.inter.texto : "", desc: relogio(t.descanso), falta: String(t.falta) };
  }
  // Os números entram depois, em anda(): assim a tela só é refeita quando algo muda de verdade.
  function htmlAula(c, t) {
    var e = c.estado, b = c.blocos[e.bloco], x = b.exercicios[e.exercicio], i;
    if (adiantada !== c.envio) { adiantada = c.envio; for (i = 0; i < c.blocos.length; i++) adianta(c.blocos[i].exercicios, "foto"); }
    if (t.falta) return '<div class="aula conta"><p>Prepare-se</p><div class="num" id="falta"></div><h1>' + esc(b.nome) + "</h1></div>";
    var rotulo = t.pausada ? "Pausado" : t.acabou ? "Tempo encerrado" : b.minutos ? "Tempo restante" : "Tempo";
    if (e.grande) return htmlGrande(c, t, rotulo);
    var h = '<div class="aula' + (cara().recado ? " comrec" : "") + '"><div class="topo"><div class="tit"><small>' + esc(c.nome) + (cara().relogio ? ' · <span id="hora"></span>' : "") + "</small><h1>" + esc(b.nome) + "</h1><small>"
      + (e.umPorVez ? "Exercício " + (e.exercicio + 1) + " de " + b.exercicios.length : esc(rotuloFormato(b)) + (b.minutos ? " · " + b.minutos + " min" : "")) + "</small></div>" + (cara().qr ? '<div class="lqr">' + qrTreino() + "</div>" : "")
      + '<div class="rel' + (t.acabou || t.pausada ? " parado" : "") + '"><div id="rel"></div><small>' + (t.inter && !t.pausada ? '<span id="rot"></span>' : rotulo) + "</small></div></div>";
    if (!e.umPorVez) {
      h += '<div id="cabe" data-max="5.5" data-min="1.2">';
      for (i = 0; i < b.exercicios.length; i++) h += '<div class="lin" data-ex="' + i + '"><span>' + icone(b.exercicios[i].ic) + esc(b.exercicios[i].nome) + "</span><b>" + esc(b.exercicios[i].prescricao) + "</b></div>";
      return h + "</div>" + recado() + "</div>";
    }
    var seguintes = b.exercicios.slice(e.exercicio + 1, e.exercicio + 4), prox = c.blocos[e.bloco + 1], pe = "";
    for (i = 0; i < seguintes.length; i++) pe += (i ? '<span class="sep">·</span>' : "") + esc(seguintes[i].nome);
    pe = pe ? "<small>A seguir</small>" + pe : prox ? "<small>Próximo bloco</small>" + esc(prox.nome) : "<small>Último exercício</small>";
    var ritmo = cadencia(x.prescricao);
    // IMG-03 e 06
    var foto = x.foto ? '<div class="figura"><img alt="" src="' + daImagem(x.foto) + '" onerror="tvSemFigura(this)"></div>' : "";
    return h + foto + '<div id="cabe" data-max="9" data-min="2" class="um' + (t.descanso ? " com" : "") + (foto ? " fig" : "") + '">'
      + (t.descanso ? '<div class="desc"><small>' + (t.pausada ? "Descanso pausado" : "Descanso") + '</small><div id="desc"></div></div>' : "")
      + '<div class="nome">' + icone(x.ic) + esc(x.nome) + '</div><div class="carga">' + esc(ritmo.resto) + "</div>" + (ritmo.cad ? '<div class="cad"><small>Cadência</small>' + esc(ritmo.cad) + "</div>" : "") + '</div><div class="pe">' + pe + "</div>" + recado() + "</div>";
  }
  // Relógio grande (AUL-27): o tempo ocupa a largura toda e os exercícios ficam em cartões embaixo.
  function htmlGrande(c, t, rotulo) {
    var e = c.estado, b = c.blocos[e.bloco], l = [], n, i, k, h, col;
    var formato = esc(rotuloFormato(b)) + (b.minutos ? " · " + b.minutos + " min" : "");
    h = '<div class="aula grande' + (cara().recado ? " comrec" : "") + '"><div class="topo"><div class="tit"><small>' + esc(c.nome) + (cara().relogio ? ' · <span id="hora"></span>' : "") + "</small><h1>" + esc(b.nome) + "</h1></div>"
      + (cara().qr ? '<div class="lqr">' + qrTreino() + "</div>" : "") + '<div class="lado2"><small>Bloco ' + (e.bloco + 1) + " de " + c.blocos.length + '</small><span class="selo">' + formato + "</span></div></div>"
      + '<div id="painel" class="painel' + (t.acabou || t.pausada ? " parado" : "") + '"><small>' + (t.inter && !t.pausada ? '<span id="rot"></span>' : rotulo) + '</small><div id="rel"></div></div><div id="cabe" data-max="3.4" data-min="1.2">';
    // "3 ROUNDS" e os exercícios dele ficam no mesmo cartão.
    for (i = 0; i < b.exercicios.length; i++) {
      var x = b.exercicios[i], linha = "<span>" + icone(x.ic) + esc(x.nome) + "</span><b>" + esc(x.prescricao) + "</b>";
      if (ehParte(x)) l.push({ parte: true, h: "<strong>" + esc(x.nome) + "</strong>" });
      else if (l.length && l[l.length - 1].parte) l[l.length - 1].h += '<div data-ex="' + i + '">' + linha + "</div>";
      else l.push({ h: linha, ex: i });
    }
    n = l.length;
    col = n < 4 ? n : n === 4 ? 2 : 3;
    for (i = 0; i < n; i += col) {
      h += '<div class="ct">';
      for (k = i; k < i + col; k++) h += l[k] ? "<i" + (l[k].parte ? ' class="parte"' : ' data-ex="' + l[k].ex + '"') + ">" + l[k].h + "</i>" : "<em></em>";
      h += "</div>";
    }
    return h + "</div>" + recado() + "</div>";
  }
  // O relógio só encolhe quando os exercícios não cabem com letra boa de ler.
  function ajustaGrande(alvo) {
    var rel = document.getElementById("rel"), relogios = [24, 20, 16, 12];
    for (var i = 0; i < relogios.length; i++) {
      rel.style.fontSize = relogios[i] + "vw";
      var sobra = window.innerHeight - alvo.offsetTop - window.innerWidth * 0.012 - altoRecado();
      for (var letra = 3.4; letra >= (i < 3 ? 2 : 1.2); letra -= 0.1) {
        alvo.style.fontSize = letra + "vw";
        if (alvo.offsetHeight <= sobra) return;
      }
    }
  }
  window.tvSemFigura = function (img) {
    var f = img.parentNode, cabe = document.getElementById("cabe");
    f.parentNode.removeChild(f);
    if (cabe) { cabe.className = cabe.className.replace(" fig", ""); ajusta(); }
  };
  function ajustaAula(alvo) {
    escreve(dados.conteudo, tempos(dados.conteudo)); // antes de medir: relógio vazio é mais baixo
    if (document.getElementById("painel")) return ajustaGrande(alvo);
    var pe = tela.querySelector(".pe"), sobra = window.innerHeight - alvo.offsetTop - window.innerWidth * 0.024 - (pe ? pe.offsetHeight : 0) - altoRecado();
    var figura = tela.querySelector(".figura"), desc = tela.querySelector(".desc"), abaixo = desc ? desc.offsetHeight + window.innerWidth * 0.012 : 0;
    if (figura) { figura.style.top = alvo.offsetTop + abaixo + "px"; figura.style.height = Math.max(0, sobra - abaixo) + "px"; }
    var min = Number(alvo.getAttribute("data-min"));
    alvo.style.columnCount = "";
    for (var colunas = 1; colunas <= 2; colunas++) {
      if (colunas === 2) { if (pe) return; alvo.style.columnCount = 2; }
      for (var letra = Number(alvo.getAttribute("data-max")); letra >= min; letra -= 0.1) {
        alvo.style.fontSize = letra + "vw";
        if (alvo.offsetHeight <= sobra && alvo.scrollWidth <= alvo.clientWidth + 2) { if (letra < 2.2 && colunas === 1 && !pe) break; return; }
      }
    }
  }
  var descansava = 0; // o fim do descanso só toca se esta TV viu ele correr (AUL-17)
  var intervia = ""; // bloco e passo do EMOM ou Tabata que esta TV viu por último
  var passava = ""; // bloco e segundos da passagem que esta TV mostrou por último (AUL-33)
  var faltava = ""; // passo e segundos do EMOM ou do descanso do Tabata que esta TV mostrou por último
  function anda() {
    var c = dados && dados.estado === "conectada" && dados.conteudo;
    if (!c || c.tipo !== "aula") { descansava = 0; intervia = faltava = passava = ""; return; }
    var t = tempos(c), fim = c.estado.descansoAte;
    if (t.descanso) descansava = fim;
    else if (descansava) {
      if (descansava === fim && !previa && som !== "SEM_SOM") tocar();
      descansava = 0;
    }
    // Só toca a troca que esta TV viu acontecer, e o fim do bloco.
    var agora = t.inter && !t.falta ? c.estado.bloco + ":" + t.inter.passo : t.inter ? "" : t.acabou && /^(EMOM|Tabata)$/.test(c.blocos[c.estado.bloco].formato) ? c.estado.bloco + ":fim" : "";
    if (agora !== intervia) {
      if (!previa && som !== "SEM_SOM" && intervia && intervia.split(":")[0] === agora.split(":")[0]) {
        if (agora.split(":")[1] === "fim") tocar();
        else if (Number(agora.split(":")[1]) === Number(intervia.split(":")[1]) + 1) tocar(t.inter.descanso ? 587 : 1175);
      }
      intervia = agora;
    }
    // AUL-30: um bipe em 3, 2 e 1, se esta TV viu o segundo anterior; quem entra no meio não ouve bipe solto.
    // Com descanso, só no fim dele, e não no último: depois dele ninguém larga (AUL-31).
    var conta = t.inter && (!t.inter.folga || (t.inter.descanso && !t.inter.ultima));
    var segundo = conta && !t.falta && !t.pausada ? agora + ":" : "";
    if (segundo && t.inter.resta <= 3 && faltava === segundo + (t.inter.resta + 1) && !previa && som !== "SEM_SOM") tocar(880, true);
    faltava = segundo && segundo + t.inter.resta;
    // Passagem para o próximo bloco: três toques no fim, bipes em 3, 2 e 1 e o toque da largada. O fim do EMOM e do Tabata já tocou acima.
    var ponto = t.pausada ? "" : c.estado.bloco + ":" + (t.passa ? t.passa.resta : t.acabou ? "fim" : "corre"), antes = passava.split(":"), nota = 0, tres = false;
    if (ponto && ponto !== passava && antes[0] !== "") {
      if (t.acabou && c.estado.auto && antes[1] === "corre" && antes[0] === String(c.estado.bloco)) tres = !/^(EMOM|Tabata)$/.test(c.blocos[c.estado.bloco].formato);
      else if (t.passa && t.passa.resta <= 3 && Number(antes[1]) === t.passa.resta + 1) nota = 880;
      else if (!t.passa && antes[1] === "1" && Number(antes[0]) + 1 === c.estado.bloco) nota = 1175;
    }
    if ((nota || tres) && !previa && som !== "SEM_SOM") { if (tres) tocar(); else tocar(nota, nota === 880); }
    passava = ponto;
    mostra();
    escreve(c, t);
  }
  // Cobre só o título, com a letra que couber: o relógio e os exercícios não se mexem.
  function avisaProximo(texto, rotulo) {
    var aviso = document.getElementById("prox"), aula = tela.querySelector(".aula"), tit = tela.querySelector(".tit");
    if (!texto || !tit) { if (aviso) aviso.parentNode.removeChild(aviso); return; }
    if (aviso && aviso.getAttribute("data-t") === rotulo + texto) return;
    if (!aviso) { aviso = document.createElement("div"); aviso.id = "prox"; aula.appendChild(aviso); }
    aviso.setAttribute("data-t", rotulo + texto);
    aviso.innerHTML = "<div><small>" + rotulo + "</small><b>" + esc(texto) + "</b></div>";
    var r = tit.getBoundingClientRect(), dentro = aviso.firstChild, vw = window.innerWidth / 100;
    aviso.style.width = r.width + vw + "px"; // cabe a margem da esquerda
    aviso.style.height = Math.max(r.height, 9 * vw) + "px";
    for (var letra = 8; letra > 1.6; letra -= 0.2) {
      dentro.style.fontSize = letra + "vw";
      if (dentro.offsetHeight <= aviso.clientHeight && dentro.scrollWidth <= aviso.clientWidth) break;
    }
  }
  function escreve(c, t) {
    var n = numeros(c, t);
    for (var k in n) { var alvo = document.getElementById(k); if (alvo && alvo.innerHTML !== n[k]) alvo.innerHTML = n[k]; }
    var rel = document.getElementById("rel"), cor = t.inter && t.inter.descanso ? "alivio" : "";
    if (rel && rel.className !== cor) rel.className = cor;
    var painel = document.getElementById("painel"), classe = "painel" + (t.acabou || t.pausada ? " parado" : cor ? " alivio" : "");
    if (painel && painel.className !== classe) painel.className = classe;
    // O exercício do minuto (AUL-28). Só muda a cor, então a tela não se mexe.
    var b = c.blocos[c.estado.bloco];
    if (t.passa && !t.pausada) avisaProximo(t.passa.nome, "Próximo bloco em " + t.passa.resta);
    else avisaProximo(t.falta || t.pausada || c.estado.umPorVez ? "" : aSeguir(b.formato, b.exercicios, t.inter, cara().aSeguir), "A seguir");
    var m = t.inter && b.formato === "EMOM" ? minutosDe(b.exercicios) : null, itens = tela.querySelectorAll("#cabe [data-ex]");
    for (var i = 0; i < itens.length; i++) {
      var base = itens[i].className.replace(/ ?\bvez\b/, ""), quer = m && m.minutos[Number(itens[i].getAttribute("data-ex"))] === t.inter.volta % m.total + 1 ? (base ? base + " " : "") + "vez" : base;
      if (itens[i].className !== quer) itens[i].className = quer;
    }
  }
  setInterval(anda, 200);

  // Blocos em filas; o ajuste escolhe quantos por fila e o tamanho da letra.
  // Com `duplo`, o bloco comprido fica mais largo e lista em duas colunas (APA-14).
  function comprido(b) { return !!b && b.exercicios.length > 6; }
  function htmlEx(l) {
    var h = "";
    for (var e = 0; e < l.length; e++) h += '<div class="ex">' + icone(l[e].ic) + esc(l[e].nome) + (l[e].prescricao ? " <b>" + esc(l[e].prescricao) + "</b>" : "") + "</div>";
    return h;
  }
  function ehParte(x) { return !x.prescricao && /^(\d+ (rounds?|rodadas?|voltas?)|tabata \d+)$/i.test(x.nome); }
  function emDuas(l) {
    var meio = Math.ceil(l.length / 2), fim = l[meio - 1];
    // "3 ROUNDS" vai junto com os exercícios dele.
    if (ehParte(fim)) meio--;
    return '<div class="lado">' + htmlEx(l.slice(0, meio)) + '</div><div class="lado">' + htmlEx(l.slice(meio)) + "</div>";
  }
  function htmlFilas(bs, porFila, duplo) {
    var h = "";
    for (var i = 0; i < bs.length; i += porFila) {
      var partes = 0, k;
      for (k = i; k < i + porFila; k++) partes += duplo && comprido(bs[k]) ? 2 : 1;
      h += '<div class="fila">';
      for (k = i; k < i + porFila; k++) {
        var b = bs[k];
        if (!b) { h += '<div class="bl nada"></div>'; continue; }
        var dois = duplo && comprido(b);
        h += '<div class="bl"' + (duplo ? ' style="width:' + (dois ? 200 : 100) / partes + '%"' : "") + '><h2>' + esc(b.nome) + "</h2><small>" + esc(rotuloFormato(b)) + (b.minutos ? " · " + b.minutos + " min" : "") + "</small>";
        h += (dois ? emDuas(b.exercicios) : htmlEx(b.exercicios)) + "</div>";
      }
      h += "</div>";
    }
    return h;
  }
  // Treinos que revezam, pelo relógio, para as TVs trocarem juntas (PRO-20).
  function vezDe(c) { return c.vezes ? Math.floor((Date.now() + ajuste) / (c.segundos * 1000)) % (juntos(c) ? grupos(c).length : c.vezes.length) : 0; }
  // Lado a lado (PRO-22): até 3 por tela. `apertado` é o envio que não coube com letra boa e voltou a revezar.
  var vez = 0, apertado = "";
  function juntos(c) { return !!(c.vezes && c.juntos) && apertado !== c.envio; }
  function grupos(c) {
    var n = c.vezes.length, tam = Math.ceil(n / Math.ceil(n / 3)), l = [];
    for (var i = 0; i < n; i += tam) l.push(c.vezes.slice(i, i + tam));
    return l;
  }
  function htmlLados(c) {
    var l = grupos(c)[vez], n = grupos(c).length, h = "", i, k;
    for (i = 0; i < l.length; i++) {
      h += '<div class="bl"><h1>' + esc(l[i].nome) + "</h1>";
      for (k = 0; k < l[i].blocos.length; k++) {
        var b = l[i].blocos[k];
        h += "<h2>" + esc(b.nome) + "</h2><small>" + esc(rotuloFormato(b)) + (b.minutos ? " · " + b.minutos + " min" : "") + "</small>" + (soTitulo(b) ? "" : htmlEx(b.exercicios));
      }
      h += "</div>";
    }
    return '<div class="treino' + (cara().qr ? " comqrt" : "") + '">' + qrTreino() + '<div class="casa' + (cara().logo ? " com" : "") + '">' + (cara().relogio ? '<span id="hora"></span>' : "") + (n > 1 ? "<span>" + (vez + 1) + " de " + n + "</span>" : "") + casa() + '</div><div id="lados" class="junto"><div class="fila">' + h + "</div></div>" + recado() + "</div>";
  }
  function ajustaLados(alvo) {
    var sobra = window.innerHeight - alvo.offsetTop - window.innerWidth * 0.012 - altoRecado();
    for (var letra = 3; letra >= 1.2; letra = Math.round((letra - 0.1) * 10) / 10) {
      alvo.style.fontSize = letra + "vw";
      if (alvo.offsetHeight <= sobra) return;
    }
    apertado = dados.conteudo.envio;
    mostra();
  }
  function roda(c) {
    if (!c || !c.vezes) return;
    vez = vezDe(c);
    if (juntos(c)) return;
    c.nome = c.vezes[vez].nome; c.blocos = c.vezes[vez].blocos; c.duasTelas = c.vezes[vez].duasTelas; c.umBloco = c.vezes[vez].umBloco;
  }
  setInterval(function () { var c = dados && dados.conteudo; if (c && c.vezes && vezDe(c) !== vez) mostra(); }, 250);
  function htmlTreino(c) {
    if (juntos(c)) return htmlLados(c);
    if (cara().partes) return htmlSolto(c);
    return '<div class="treino' + (cara().qr ? " comqrt" : "") + '">' + qrTreino() + '<div class="casa' + (cara().logo ? " com" : "") + '">' + (cara().relogio ? '<span id="hora"></span>' : "") + '<span id="qual"></span>' + casa() + "</div><h1>" + esc(c.nome) + '</h1><div id="fina"></div><div id="blocos"></div>' + recado() + "</div>";
  }
  // Partes soltas (APA-19): cada uma na sua caixa, em porcentagem da tela.
  function parte(id, h) {
    var p = cara().partes[id];
    return p && h ? '<div class="parte p-' + id + '" style="left:' + Number(p[0]) + "%;top:" + Number(p[1]) + "%;width:" + Number(p[2]) + "%;height:" + Number(p[3]) + '%"><div>' + h + "</div></div>" : "";
  }
  function htmlSolto(c) {
    return '<div class="treino solto">' + parte("marca", '<div class="casa">' + casa() + "</div>") + parte("relogio", cara().relogio ? '<span id="hora"></span>' : "") + parte("titulo", "<h1>" + esc(c.nome) + ' <small id="qual"></small></h1>')
      + parte("blocos", '<div id="fina"></div><div id="blocos"></div>') + parte("recado", cara().recado ? esc(cara().recado) : "") + parte("qr", qrTreino()) + "</div>";
  }
  function caixaDos(alvo) { return cara().partes && !document.getElementById("lados") ? alvo.parentNode.parentNode : null; }
  function encaixa() {
    var l = tela.querySelectorAll(".p-marca,.p-relogio,.p-titulo,.p-recado");
    for (var i = 0; i < l.length; i++) {
      var dentro = l[i].firstChild;
      if (dentro.querySelector("img")) continue;
      for (var letra = l[i].clientHeight; letra > 8; letra *= 0.94) {
        dentro.style.fontSize = letra + "px";
        if (dentro.offsetHeight <= l[i].clientHeight + 1 && dentro.scrollWidth <= l[i].clientWidth + 1) break;
      }
    }
  }
  // Bloco que só repete o título, como Aquecimento, não ganha cartão: vai para a faixa fina (APA-13).
  function soTitulo(b) {
    var x = b.exercicios[0];
    return b.exercicios.length === 1 && !x.prescricao && x.nome.trim().toLowerCase() === b.nome.trim().toLowerCase();
  }
  function separa(bs) {
    var r = { finos: [], cheios: [] };
    for (var i = 0; i < bs.length; i++) r[soTitulo(bs[i]) ? "finos" : "cheios"].push(bs[i]);
    return r.cheios.length ? r : { finos: [], cheios: bs };
  }
  function htmlFina(bs, atual) {
    var h = "";
    for (var i = 0; i < bs.length; i++) h += (bs[i] === atual ? '<span class="vez">' : "<span>") + esc(bs[i].nome) + (bs[i].minutos ? " <b>" + bs[i].minutos + " min</b>" : "") + "</span>";
    return h;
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
  // O arranjo da gestão vale enquanto a letra continuar boa de ler de longe (APA-09).
  function mede(alvo, bs, teto) {
    if (teto) return tenta(alvo, bs, "", teto);
    var a = cara().arranjo, m = a === "colunas" || a === "faixas" ? tenta(alvo, bs, a) : null;
    return m && m.letra >= 1.5 ? m : tenta(alvo, bs, "");
  }
  // A maior letra que cabe, em vw; 0 se nem a menor cabe.
  function tenta(alvo, bs, arranjo, teto) {
    var largura = window.innerWidth, solta = caixaDos(alvo), sobra = solta ? solta.clientHeight - alvo.offsetTop : window.innerHeight - alvo.offsetTop - largura * 0.012 - altoRecado();
    var melhor = { letra: 0, porFila: Math.min(6, bs.length), classe: "junto", duplo: false }, longo = false;
    for (var n = 0; n < bs.length; n++) longo = longo || (arranjo !== "faixas" && comprido(bs[n]));
    var primeira = arranjo === "faixas" ? bs.length : 1, ultima = arranjo === "colunas" ? 1 : arranjo ? bs.length : Math.min(4, bs.length);
    // Se a letra ficar pequena, tenta de novo com a carga na mesma linha do exercício. Bloco sozinho já começa assim.
    for (var junto = teto ? 1 : 0; junto < 2 && melhor.letra < 1.5; junto++) {
      alvo.className = (junto ? "junto " : "") + arranjo;
      for (var filas = primeira; filas <= ultima; filas++) {
        var porFila = Math.ceil(bs.length / filas);
        if (porFila > 6) continue;
        for (var duplo = 0; duplo <= (longo ? 1 : 0); duplo++) {
          alvo.innerHTML = htmlFilas(bs, porFila, !!duplo);
          for (var letra = teto || 3; letra > melhor.letra && letra >= 1; letra = Math.round((letra - 0.1) * 10) / 10) {
            alvo.style.fontSize = letra + "vw";
            if (alvo.offsetHeight <= sobra) { melhor = { letra: letra, porFila: porFila, classe: alvo.className, duplo: !!duplo }; break; }
          }
        }
      }
    }
    return melhor;
  }
  // Pelo relógio, para as TVs trocarem juntas. Na prévia é mais rápido.
  function qualLado() {
    var c = dados && dados.conteudo;
    // No rodízio, as telas do treino dividem a vez dele.
    var cada = c && c.vezes ? c.segundos * 1000 / telas : previa && !previa.viva ? 4000 : c && c.umBloco ? (cara().porBloco || 20) * 1000 : 20000;
    return Math.floor((Date.now() + ajuste) / cada) % telas;
  }
  var lado = 0, telas = 1;
  function ajusta() {
    var cabe = document.getElementById("cabe");
    if (cabe) return ajustaAula(cabe);
    var lados = document.getElementById("lados");
    if (lados) { telas = 1; return ajustaLados(lados); }
    var alvo = document.getElementById("blocos"), bs = alvo && dados.conteudo.blocos;
    if (!bs) return;
    var c = dados.conteudo, todos = bs, sep = separa(bs), i;
    bs = sep.cheios;
    // Um bloco por vez (ENV-22), se no rodízio cada um tiver pelo menos 8 segundos.
    var um = c.umBloco && bs.length > 1 && !(c.vezes && c.segundos / bs.length < 8), partes = [bs];
    if (um) for (partes = [], i = 0; i < bs.length; i++) partes.push([bs[i]]);
    else if (c.duasTelas && bs.length > 1) partes = divide(bs);
    telas = partes.length;
    lado = qualLado();
    var n = lado, medidas = [], letra = um ? 6 : 3;
    document.getElementById("fina").innerHTML = um ? htmlFina(todos, partes[n][0]) : htmlFina(sep.finos); // antes de medir
    for (i = 0; i < partes.length; i++) {
      if (um && !previa && i !== n) continue; // cada bloco tem a sua letra; a prévia mede todos para avisar
      medidas[i] = mede(alvo, partes[i], um && 6);
      letra = Math.min(letra, medidas[i].letra);
    }
    alvo.className = medidas[n].classe;
    alvo.innerHTML = htmlFilas(partes[n], medidas[n].porFila, medidas[n].duplo);
    alvo.style.fontSize = ((um ? medidas[n].letra : letra) || 1) + "vw"; // a mesma nas duas telas
    document.getElementById("qual").innerHTML = (dados.conteudo.vezes ? "Treino " + (vez + 1) + " de " + dados.conteudo.vezes.length : "") + (partes.length > 1 ? (c.vezes ? ", " + (um ? "bloco " : "tela ") : um ? "Bloco " : "") + (n + 1) + " de " + partes.length : "");
    if (caixaDos(alvo)) encaixa();
    if (previa && window.parent !== window) window.parent.postMessage({ tvLetra: letra }, location.origin);
  }
  setInterval(function () {
    if (dados && dados.conteudo && telas > 1 && document.getElementById("blocos") && qualLado() !== lado) ajusta();
  }, 500);

  function mostra() {
    pinta();
    roda(dados && dados.conteudo);
    var teste = !previa && dados && dados.estado === "conectada" && !le("som");
    var h = !dados ? "<p>Carregando…</p>" : dados.estado === "codigo" ? htmlCodigo() : teste ? htmlSom() : htmlConteudo();
    // Mudança só nos blocos não aparece em h: o envio entra na comparação.
    var chaveTela = h + (dados && dados.conteudo ? dados.conteudo.envio + (dados.conteudo.vezes ? "/" + vez : "") : "") + cara().arranjo + cara().titulo + (cara().tinta ? 1 : 0);
    if (chaveTela !== ultimoHtml) {
      ultimoHtml = chaveTela;
      tela.innerHTML = '<div class="meio">' + h + "</div>";
      poeHora();
      var anima = tela.querySelector(".ad video");
      if (anima) { anima.muted = true; var toca = anima.play(); if (toca && toca["catch"]) toca["catch"](function () {}); }
      if (!teste) ajusta();
      if (document.getElementById("rel") || document.getElementById("falta")) anda();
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
    if (a && acoes[a]) { acoes[a](); mostra(); setTimeout(sinal, 700); } // conta logo como ficou o som
  });

  // A TV não dorme (CON-26). A trava do navegador resolve em TV box e computador; em TV antiga, e nos navegadores
  // da Samsung e da LG, que não prometem respeitar, roda também um vídeo preto e mudo.
  var vigilia = "", contada = "", trava = null, filme = null, NATIVA = /web0s|webos|tizen|smart-?tv/i.test(navigator.userAgent);
  function contaVigilia(como) {
    vigilia = como;
    if (como !== contada && dados && dados.estado === "conectada") sinal();
  }
  function rodaFilme() {
    if (!filme) {
      filme = document.createElement("video");
      filme.muted = true; filme.loop = true;
      filme.setAttribute("muted", ""); filme.setAttribute("playsinline", ""); filme.setAttribute("aria-hidden", "true");
      filme.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;z-index:-1;pointer-events:none";
      filme.addEventListener("playing", function () { if (!trava || NATIVA) contaVigilia("video"); });
      filme.src = "/sistema/tv-acordada.mp4";
      document.body.appendChild(filme);
    }
    if (!filme.paused) return;
    var p = filme.play();
    if (p && p["catch"]) p["catch"](function () { if (!trava || NATIVA) contaVigilia("nao"); }); // tenta de novo no próximo toque ou minuto
  }
  function desperta() {
    if (previa || document.visibilityState === "hidden") return;
    if (NATIVA || !navigator.wakeLock) rodaFilme();
    if (!navigator.wakeLock || trava) return;
    navigator.wakeLock.request("screen").then(function (t) {
      trava = t;
      t.addEventListener("release", function () { if (trava === t) trava = null; });
      if (!NATIVA) { contaVigilia("trava"); if (filme) filme.pause(); }
    }, function () { trava = null; rodaFilme(); });
  }
  document.addEventListener("visibilitychange", desperta);
  document.addEventListener("click", desperta);
  setInterval(desperta, 60000);

  // A resposta mais rápida é a que melhor diz a hora do servidor.
  function acerta(servidor, saiu) {
    var volta = Date.now() - saiu, novo = servidor + volta / 2 - Date.now();
    melhorVolta += 20; // a velha perde valor: o relógio da TV pode mudar
    if (volta > melhorVolta && Math.abs(novo - ajuste) < 1000 + volta) return;
    melhorVolta = volta;
    if (Math.abs(novo - Number(le("ajuste"))) > 200) guarda("ajuste", String(Math.round(novo)));
    ajuste = novo;
  }
  function recebe(r) {
    if (r.estado === "codigo") {
      guarda("chave", r.chave);
      guarda("som", ""); som = "NAO_ATIVADO"; passo = "testar";
      venceEm = Date.now() + r.restam * 1000;
    } else if (r.conteudo.envio && !r.conteudo.blocos && !r.conteudo.anuncios) {
      if (r.conteudo.estado) dados.conteudo.estado = r.conteudo.estado; // aula: os blocos são os mesmos, o ponto não
      r.conteudo = dados.conteudo; // nada mudou: o servidor não repete os blocos
    }
    delete r.agora; // muda sempre: não pode ir para a memória
    dados = r;
    // Para ligar sem internet já com o último conteúdo (CON-14).
    var texto = r.estado === "conectada" ? JSON.stringify({ estado: r.estado, nome: r.nome, academia: r.academia, cara: r.cara, conteudo: r.conteudo }) : "";
    if (texto !== le("ultimo")) guarda("ultimo", texto);
  }
  // Saiu versão nova da tela: recarrega sozinha, fora da aula e do teste de som (CON-25).
  // Sem armazenamento não recarrega: perderia a conexão. E tenta cada versão uma vez por hora, para nunca ficar em volta.
  function renova(v) {
    if (!v || !window.tvVersao || v === window.tvVersao) return;
    if (dados.estado === "conectada" && (dados.conteudo.tipo === "aula" || !le("som"))) return;
    if (le("renovou") === v && Date.now() - Number(le("renovouEm")) < 3600000) return;
    guarda("renovou", v); guarda("renovouEm", String(Date.now()));
    try { if (localStorage.getItem(pre + "renovou") !== v) return; } catch (e) { return; }
    location.reload();
  }
  // Aviso (CON-24): a TV fica ouvindo e só busca quando alguém muda algo. Sem o aviso, consulta como antes.
  var linha = null, ouvindo = false, tentativas = 0, vigia = 0, religa = 0;
  function ouvir(e) {
    if (!e || linha || religa || !window.WebSocket) return;
    var ws;
    try { ws = new WebSocket(e.endereco + "/app/" + e.chave + "?protocol=7&client=treino-tv&version=1.0.0"); } catch (x) { return; }
    linha = ws;
    function fecha(codigo) {
      if (linha !== ws) return;
      linha = null; ouvindo = false;
      clearTimeout(vigia);
      try { ws.close(); } catch (x) { /* já fechou */ }
      // De 4000 a 4099 a chave ou o plano recusou: tenta bem depois.
      var pausa = codigo >= 4000 && codigo < 4100 ? 600000 : Math.min(60000, 1000 * Math.pow(2, tentativas++));
      religa = setTimeout(function () { religa = 0; ouvir(dados && dados.escuta); }, pausa);
      agenda(1500); // volta a consultar já, enquanto não ouve
    }
    // Calada por muito tempo: pergunta, e desiste se ninguém responde.
    function vigiar() {
      clearTimeout(vigia);
      vigia = setTimeout(function () {
        try { ws.send('{"event":"pusher:ping","data":{}}'); } catch (x) { /* o fecha abaixo resolve */ }
        vigia = setTimeout(function () { fecha(0); }, 15000);
      }, 60000);
    }
    vigia = setTimeout(function () { fecha(0); }, 15000);
    ws.onclose = function (ev) { fecha(ev.code); };
    ws.onerror = function () { fecha(0); };
    ws.onmessage = function (ev) {
      if (linha !== ws) return;
      vigiar();
      var m;
      try { m = JSON.parse(ev.data); } catch (x) { return; }
      if (m.event === "pusher:connection_established") ws.send(JSON.stringify({ event: "pusher:subscribe", data: { channel: e.canal } }));
      else if (m.event === "pusher:ping") ws.send('{"event":"pusher:pong","data":{}}');
      else if (m.event === "pusher:error" && m.data && m.data.code) fecha(m.data.code);
      else if (m.event === "pusher_internal:subscription_succeeded") { ouvindo = true; tentativas = 0; agenda(0); } // o que mudou enquanto não ouvia
      else if (m.event === "mudou") agenda(0);
    };
  }
  var proxima = 0, buscando = false, denovo = false;
  function agenda(ms) { clearTimeout(proxima); proxima = setTimeout(sinal, ms); }
  function sinal() {
    if (buscando) { denovo = true; return; } // avisaram no meio da busca: a resposta pode já estar velha
    buscando = true;
    denovo = false;
    if (som === "FUNCIONANDO" && !audioLiberado()) som = "NAO_ATIVADO";
    var x = new XMLHttpRequest(), fim = false, saiu = Date.now();
    function acaba(ok) {
      if (fim) return;
      fim = true;
      falhas = ok ? 0 : falhas + 1;
      mostra();
      buscando = false;
      if (!ok) return agenda(1500);
      renova(dados.versao);
      ouvir(dados.escuta);
      var acorda = dados.acorda || 1800000;
      agenda(denovo ? 0 : ouvindo ? acorda : Math.min(acorda, dados.espera || 1500));
    }
    x.open("POST", "/sistema/tv/sinal", true);
    x.setRequestHeader("Content-Type", "application/json");
    x.timeout = 8000;
    x.onload = function () {
      var ok = false;
      if (x.status === 200) try { var r = JSON.parse(x.responseText); acerta(r.agora, saiu); recebe(r); loteChegou(leva); ok = true; } catch (e) { /* conta como falha */ }
      acaba(ok);
    };
    x.onerror = x.ontimeout = x.onabort = function () { acaba(false); };
    var tem = dados && dados.conteudo && dados.conteudo.envio;
    contada = vigilia;
    var leva = loteDaVez(), pedido = { chave: le("chave"), som: som, tem: tem || "", vigilia: vigilia };
    if (leva) pedido.vistos = leva;
    x.send(JSON.stringify(pedido));
  }

  // Prévia ao vivo: "Tela cheia" na lista de TVs.
  function acompanha() {
    var x = new XMLHttpRequest(), saiu = Date.now();
    x.open("GET", location.pathname + location.search + "&json=1", true);
    x.timeout = 8000;
    x.onload = function () { if (x.status === 200) try { dados = JSON.parse(x.responseText); acerta(dados.agora, saiu); mostra(); } catch (e) { /* tenta na próxima */ } };
    x.onloadend = function () { setTimeout(acompanha, 2000); };
    x.send();
  }

  window.addEventListener("resize", ajusta);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajusta);
  window.tvPronta = true;
  if (previa) {
    dados = previa.dados;
    ajuste = dados.agora - Date.now();
    mostra();
    // A tela Aparência manda o que está sendo digitado (APA-04).
    window.addEventListener("message", function (ev) {
      if (ev.origin !== location.origin || !ev.data) return;
      // O controle da aula manda cada comando, sem nova consulta.
      if (ev.data.tvAula && dados.conteudo && dados.conteudo.tipo === "aula") { dados.conteudo.estado = ev.data.tvAula; mostra(); }
      if (!ev.data.tvCara) return;
      dados.academia = ev.data.academia;
      ev.data.tvCara.fuso = cara().fuso;
      dados.cara = ev.data.tvCara;
      mostra();
    });
    if (previa.viva) setTimeout(acompanha, 2000);
    return;
  }
  desperta();
  window.addEventListener("online", function () { mostra(); sinal(); });
  window.addEventListener("offline", mostra);
  try { dados = JSON.parse(le("ultimo")); } catch (e) { dados = null; }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sistema/tv-guarda.js", { scope: "/sistema/tv" })["catch"](function () { /* sem ele, só não abre sem internet */ });
  // Há navegador que libera o som sem outro toque, se já houve um antes.
  if (le("som") === "ok" && (window.AudioContext || window.webkitAudioContext)) try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.resume) audio.resume();
    setTimeout(function () { if (som !== "FUNCIONANDO" && audioLiberado()) { som = "FUNCIONANDO"; mostra(); sinal(); } }, 1500);
  } catch (e) { audio = null; }
  mostra();
  sinal();
})();
