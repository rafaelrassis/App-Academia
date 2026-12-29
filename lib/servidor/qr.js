import qrcode from "qrcode-generator";

// O desenho do QR code: `n` quadrados de lado e o caminho SVG dos pretos. A TV só desenha.
export function desenharQR(link) {
  const q = qrcode(0, "M");
  q.addData(link);
  q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!q.isDark(y, x)) continue;
    const ini = x;
    while (x < n && q.isDark(y, x)) x++;
    d += `M${ini} ${y}h${x - ini}v1h-${x - ini}z`;
  }
  return { n, d };
}
