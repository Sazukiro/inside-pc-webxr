// Процедурные текстуры на CanvasTexture: без внешних файлов и лицензий.
import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createPcbTexture() {
  const c = makeCanvas(1024, 1024);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1024, 1024);
  g.addColorStop(0, '#0a3b2c');
  g.addColorStop(0.5, '#0d4a38');
  g.addColorStop(1, '#082f24');
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 1024);

  // дорожки
  let seed = 17;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  x.lineCap = 'round';
  for (let i = 0; i < 75; i++) {
    const x0 = 40 + rnd() * 900, y0 = 40 + rnd() * 900;
    const horizontal = rnd() > 0.5;
    const len = 40 + rnd() * 190;
    x.strokeStyle = i % 3 === 0 ? 'rgba(56,189,148,0.55)' : 'rgba(34,130,100,0.55)';
    x.lineWidth = 2 + rnd() * 4;
    x.beginPath();
    x.moveTo(x0, y0);
    if (horizontal) {
      x.lineTo(x0 + len, y0);
      x.lineTo(x0 + len + 18, y0 + (rnd() > 0.5 ? 18 : -18));
    } else {
      x.lineTo(x0, y0 + len);
      x.lineTo(x0 + (rnd() > 0.5 ? 18 : -18), y0 + len + 18);
    }
    x.stroke();
    x.fillStyle = '#c7a444';
    x.beginPath(); x.arc(x0, y0, 5, 0, Math.PI * 2); x.fill();
  }
  // разъёмы
  x.fillStyle = '#b48f35';
  for (let i = 0; i < 16; i++) x.fillRect(800 + i * 10, 180, 5, 250);
  x.fillStyle = '#d1b25d';
  for (let i = 0; i < 24; i++) x.fillRect(120 + i * 9, 700, 5, 95);
  x.fillStyle = 'rgba(255,255,255,0.78)';
  x.font = 'bold 32px Segoe UI, Arial';
  x.fillText('PCIe', 640, 140);
  x.fillText('DIMM', 790, 470);
  x.fillText('M.2', 200, 670);
  x.fillText('SATA', 450, 850);
  x.font = '22px Segoe UI, Arial';
  x.fillStyle = 'rgba(255,255,255,0.5)';
  x.fillText('MAINBOARD · REV 2.0', 70, 100);
  return toTexture(c);
}

export function createCpuTexture() {
  const c = makeCanvas(512, 512);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#e3e9ef');
  g.addColorStop(0.45, '#aebbc9');
  g.addColorStop(1, '#6f7d8c');
  x.fillStyle = g;
  x.fillRect(0, 0, 512, 512);
  x.strokeStyle = '#596574'; x.lineWidth = 8;
  rr(x, 22, 22, 468, 468, 26); x.stroke();
  x.fillStyle = '#222b38';
  x.font = 'bold 96px Segoe UI, Arial';
  x.textAlign = 'center';
  x.fillText('CPU', 256, 250);
  x.font = 'bold 30px Segoe UI, Arial';
  x.fillText('8-CORE · 5.2 GHz', 256, 310);
  x.font = '22px Segoe UI, Arial';
  x.fillStyle = '#3d4a5b';
  x.fillText('SOCKET · DESKTOP', 256, 352);
  // метка-треугольник
  x.beginPath(); x.moveTo(75, 420); x.lineTo(125, 420); x.lineTo(75, 370); x.closePath(); x.fillStyle = '#c79b28'; x.fill();
  // контакты по краю
  x.fillStyle = 'rgba(225,185,65,0.75)';
  for (let i = 0; i < 22; i++) {
    x.fillRect(58 + i * 18, 450, 10, 22);
    x.fillRect(58 + i * 18, 40, 10, 22);
  }
  return toTexture(c);
}

export function createRamTexture() {
  const c = makeCanvas(256, 1024);
  const x = c.getContext('2d');
  x.fillStyle = '#111b2d'; x.fillRect(0, 0, 256, 1024);
  x.fillStyle = '#172b45'; x.fillRect(0, 0, 256, 1024);
  x.strokeStyle = '#2f4b69'; x.lineWidth = 4; rr(x, 10, 10, 236, 1004, 16); x.stroke();
  // чипы
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 2; col++) {
      x.fillStyle = '#0b1220'; rr(x, 34 + col * 96, 95 + row * 120, 88, 88, 8); x.fill();
      x.fillStyle = '#2b405a'; x.fillRect(58 + col * 96, 118 + row * 120, 40, 8);
    }
  }
  // золотые контакты
  for (let i = 0; i < 32; i++) {
    x.fillStyle = i % 4 === 0 ? '#d9b75a' : '#c7a444';
    x.fillRect(24 + i * 6.5, 940, 4, 58);
  }
  x.fillStyle = '#e6f0f7'; x.font = 'bold 34px Segoe UI, Arial'; x.textAlign = 'center';
  x.fillText('DDR5 16GB', 128, 80);
  x.fillStyle = '#61d8cb'; x.font = '18px Segoe UI, Arial';
  x.fillText('5600 MHz', 128, 110);
  return toTexture(c);
}

export function createGpuTexture() {
  const c = makeCanvas(1024, 512);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1b2637'); g.addColorStop(1, '#0c1320');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  x.strokeStyle = '#3f5974'; x.lineWidth = 6; rr(x, 20, 20, 984, 472, 34); x.stroke();
  x.fillStyle = '#d6e3ee'; x.font = 'bold 58px Segoe UI, Arial';
  x.fillText('GAMING GPU', 64, 112);
  x.font = '26px Segoe UI, Arial'; x.fillStyle = '#8fdcd5';
  x.fillText('16 GB GDDR6 · PCIe ×16', 66, 156);
  // декоративные линии
  x.strokeStyle = '#2dd4bf'; x.lineWidth = 6;
  x.beginPath(); x.moveTo(64, 430); x.lineTo(260, 430); x.stroke();
  x.fillStyle = '#fbbf24'; x.fillRect(64, 442, 160, 8);
  x.font = '20px Segoe UI, Arial'; x.fillStyle = '#748da3';
  x.fillText('GRAPHICS PROCESSOR', 64, 480);
  return toTexture(c);
}

export function createPsuTexture() {
  const c = makeCanvas(512, 256);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 512, 256);
  g.addColorStop(0, '#8c9aab'); g.addColorStop(0.5, '#4d5d70'); g.addColorStop(1, '#2b3644');
  x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#eef3f8'; rr(x, 28, 36, 250, 126, 10); x.fill();
  x.fillStyle = '#142033'; x.font = 'bold 42px Segoe UI, Arial'; x.fillText('POWER', 52, 90);
  x.font = 'bold 32px Segoe UI, Arial'; x.fillText('650 W', 54, 136);
  x.font = '18px Segoe UI, Arial'; x.fillStyle = '#8b9bad'; x.fillText('80 PLUS · ATX', 302, 205);
  // решётка
  x.strokeStyle = '#263445'; x.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    x.beginPath(); x.arc(402, 100, 32 + i * 10, 0, Math.PI * 2); x.stroke();
  }
  return toTexture(c);
}

export function createSsdTexture() {
  const c = makeCanvas(512, 160);
  const x = c.getContext('2d');
  x.fillStyle = '#213b78'; x.fillRect(0, 0, 512, 160);
  x.fillStyle = '#0f1c38'; rr(x, 10, 10, 492, 140, 12); x.fill();
  x.fillStyle = '#f2f8ff'; x.font = 'bold 46px Segoe UI, Arial'; x.fillText('NVMe SSD', 38, 82);
  x.font = 'bold 26px Segoe UI, Arial'; x.fillStyle = '#7de5d9'; x.fillText('1 TB · PCIe 4.0', 40, 122);
  x.fillStyle = '#c7a444'; for (let i = 0; i < 16; i++) x.fillRect(380 + i * 6, 20, 4, 30);
  return toTexture(c);
}

export function createHddTexture() {
  const c = makeCanvas(512, 384);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 512, 384);
  g.addColorStop(0, '#8896a8'); g.addColorStop(1, '#3a4657');
  x.fillStyle = g; x.fillRect(0, 0, 512, 384);
  x.strokeStyle = '#5c6b7d'; x.lineWidth = 8; rr(x, 20, 20, 472, 344, 24); x.stroke();
  x.fillStyle = '#eef3f8'; rr(x, 56, 100, 400, 164, 14); x.fill();
  x.fillStyle = '#1b2637'; x.font = 'bold 64px Segoe UI, Arial'; x.fillText('HDD', 90, 180);
  x.font = 'bold 32px Segoe UI, Arial'; x.fillText('2 TB · 7200 RPM', 92, 230);
  x.fillStyle = '#d3dbe5'; x.beginPath(); x.arc(400, 70, 42, 0, Math.PI * 2); x.fill();
  return toTexture(c);
}

export function createSignTexture(text, subtitle) {
  const c = makeCanvas(1024, 256);
  const x = c.getContext('2d');
  x.clearRect(0, 0, 1024, 256);
  x.fillStyle = 'rgba(5, 18, 30, 0.82)';
  rr(x, 6, 6, 1012, 244, 34); x.fill();
  x.strokeStyle = 'rgba(45, 212, 191, 0.55)'; x.lineWidth = 5; rr(x, 6, 6, 1012, 244, 34); x.stroke();
  x.fillStyle = '#eafffb'; x.font = 'bold 100px Segoe UI, Arial'; x.textAlign = 'center';
  x.fillText(text, 512, 145);
  x.fillStyle = '#79c8c0'; x.font = '34px Segoe UI, Arial';
  x.fillText(subtitle, 512, 205);
  return toTexture(c);
}

export function createMonitor() {
  const c = makeCanvas(768, 512);
  const x = c.getContext('2d');
  const texture = toTexture(c);
  function draw(lines = [], heading = 'BIOS / POST') {
    x.fillStyle = '#07141f'; x.fillRect(0, 0, 768, 512);
    x.fillStyle = '#0d2430'; x.fillRect(0, 0, 768, 68);
    x.fillStyle = '#59e1d2'; x.font = 'bold 30px Consolas, Segoe UI, monospace';
    x.fillText(heading, 28, 44);
    x.font = '30px Consolas, Segoe UI, monospace';
    x.fillStyle = '#b9f5e9';
    let y = 112;
    for (const line of lines) {
      x.fillText(line, 30, y);
      y += 44;
    }
    texture.needsUpdate = true;
  }
  draw([]);
  return { texture, draw };
}
