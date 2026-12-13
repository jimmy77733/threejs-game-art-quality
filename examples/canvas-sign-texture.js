// Canvas 招牌紋理：大字多層描邊 + 漸層 + 邊框螺絲，卡通路線的招牌做法
// 需要 three 的 CanvasTexture；本檔只負責畫 canvas，回傳 HTMLCanvasElement
// 用法：const tex = new THREE.CanvasTexture(makeSignCanvas('雪國拉力', {...}));
//       tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;

export function makeSignCanvas(text, {
  width = 2048, height = 512,
  bg = '#fff6e8', fg = '#d63a5c', outline = '#5b2a1e',
  font = '900 300px "Noto Sans TC", sans-serif',
} = {}) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const g = c.getContext('2d');

  // 背景漸層
  const grad = g.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, shade(bg, -18));
  g.fillStyle = grad;
  g.fillRect(0, 0, width, height);

  // 邊框
  g.strokeStyle = outline;
  g.lineWidth = 28;
  g.strokeRect(24, 24, width - 48, height - 48);

  // 四角螺絲
  for (const [x, y] of [[70, 70], [width - 70, 70], [70, height - 70], [width - 70, height - 70]]) {
    g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2);
    g.fillStyle = '#c9c9c9'; g.fill();
    g.strokeStyle = outline; g.lineWidth = 6; g.stroke();
    g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.stroke();
  }

  // 大字：先粗描邊、再漸層填色、最後細高光
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.strokeStyle = outline;
  g.lineWidth = 42;
  g.strokeText(text, width / 2, height / 2 + 8);
  const fgGrad = g.createLinearGradient(0, height * 0.25, 0, height * 0.75);
  fgGrad.addColorStop(0, shade(fg, 35));
  fgGrad.addColorStop(1, fg);
  g.fillStyle = fgGrad;
  g.fillText(text, width / 2, height / 2 + 8);

  return c;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const cl = (v) => Math.max(0, Math.min(255, v + amt));
  const r = cl(n >> 16), g = cl((n >> 8) & 255), b = cl(n & 255);
  return `rgb(${r},${g},${b})`;
}
