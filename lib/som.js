// Som da largada. O navegador só deixa tocar áudio depois de um gesto do
// usuário, então a TV precisa ser destravada uma vez (botão na tela).
let ctx = null;

export function destravar() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume();
    return true;
  } catch (e) {
    return false;
  }
}

export function pronto() {
  return !!ctx && ctx.state === "running";
}

export function bip(opcoes) {
  const o = opcoes || {};
  const freq = o.freq || 880;
  const dur = o.dur || 0.12;
  const vol = o.vol || 0.25;
  if (!ctx || ctx.state !== "running") return;
  try {
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    const t = ctx.currentTime;
    ganho.gain.setValueAtTime(0.0001, t);
    ganho.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(ganho);
    ganho.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  } catch (e) {
    // sem áudio neste aparelho: a contagem visual continua valendo
  }
}
