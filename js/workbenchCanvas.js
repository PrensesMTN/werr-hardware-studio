/**
 * workbenchCanvas.js
 * Realistic Electronic Hardware Workbench for WERR Studio.
 * Draws physical, authentic electronic modules directly on the workbench:
 * - 6 Boards: Arduino Uno R3, ESP32 DevKit V1, STM32 BluePill, Raspberry Pi 4/5, Pico, MQTT Gateway
 * - 12+ Realistic Sensors: HC-SR04, VL53L0X, MQ-2, DHT22, BME280, MPU6050, LDR, Soil Moisture, PIR, TCRT5000, INA219, KY-037, Custom
 * - 8+ Realistic Actuators: L298N + TT Wheels, SG90 Servo, 5V Songle Relay, PWM Fan, Water Pump, RGB LED, Piezo Buzzer, NEMA17 Stepper
 */

const TIER_COLORS = ['#10b981', '#00e5ff', '#f59e0b', '#ef4444'];
const TIER_SHORT = ['İLERİ / NORMAL', 'DİKKAT / SOLA', 'KAÇIN / SAĞA', 'ACİL DUR'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMountingHole(ctx, x, y, r = 3.6) {
  ctx.beginPath();
  ctx.arc(x, y, r + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = '#d4af37';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#080d18';
  ctx.fill();
}

function drawPinHeaderRow(ctx, x, y, count, pitch, horizontal = true, pinColor = '#eab308') {
  const bw = horizontal ? count * pitch + 4 : 9;
  const bh = horizontal ? 9 : count * pitch + 4;
  ctx.fillStyle = '#14171f';
  ctx.fillRect(x, y, bw, bh);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x, y, bw, bh);

  for (let i = 0; i < count; i++) {
    const px = horizontal ? x + 2 + i * pitch + pitch / 2 : x + 4.5;
    const py = horizontal ? y + 4.5 : y + 2 + i * pitch + pitch / 2;
    ctx.fillStyle = pinColor;
    ctx.fillRect(px - 1.4, py - 1.4, 2.8, 2.8);
  }
}

function drawGoldPins(ctx, x, y, count, spacing = 7, horizontal = true) {
  for (let i = 0; i < count; i++) {
    const px = horizontal ? x + i * spacing : x;
    const py = horizontal ? y : y + i * spacing;
    ctx.fillStyle = '#111827';
    ctx.fillRect(px - 2.2, py - 2.2, 4.4, 4.4);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
  }
}

export class HardwareWorkbenchRenderer {
  constructor(canvas, onSelectComponent) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onSelectComponent = onSelectComponent;
    this.hitBoxes = [];
    this.phase = 0;

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      for (const box of this.hitBoxes) {
        if (mx >= box.x && mx <= box.x + box.w && my >= box.y && my <= box.y + box.h) {
          this.onSelectComponent?.(box.id);
          return;
        }
      }
    });
  }

  _drawBackground(ctx, w, h) {
    ctx.fillStyle = '#080d18';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(30, 58, 95, 0.18)';
    ctx.lineWidth = 1;
    const step = 28;
    for (let x = step; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.textAlign = 'left';
    ctx.fillText('GERÇEK SENSÖR MODÜLLERİ (Φ_D)', 16, 18);
    ctx.textAlign = 'center';
    ctx.fillText('DONANIM KARTI & WERR SYSTEM-1 ÇEKİRDEK', w / 2, 18);
    ctx.textAlign = 'right';
    ctx.fillText('MOTOR & AKTÜATÖR MODÜLLERİ', w - 16, 18);
    ctx.textAlign = 'left';
  }

  _drawWire(ctx, x1, y1, x2, y2, color, pulseOffset) {
    const midX = (x1 + x2) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(midX, y1, midX, y2, x2, y2);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(midX, y1, midX, y2, x2, y2);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const t = (this.phase * 0.017 + pulseOffset) % 1;
    const inv = 1 - t;
    const px = inv * inv * inv * x1 + 3 * inv * inv * t * midX + 3 * inv * t * t * midX + t * t * t * x2;
    const py = inv * inv * inv * y1 + 3 * inv * inv * t * y1 + 3 * inv * t * t * y2 + t * t * t * y2;

    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.restore();
  }

  /* ==================== REALISTIC BOARD RENDERERS ==================== */

  _drawArduinoUno(ctx, cx, cy, metrics) {
    const bw = 250;
    const bh = 180;
    const x = cx - bw / 2;
    const y = cy - bh / 2;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + 4, y);
    ctx.lineTo(x + bw - 14, y);
    ctx.lineTo(x + bw - 14, y + 12);
    ctx.lineTo(x + bw, y + 24);
    ctx.lineTo(x + bw, y + bh - 24);
    ctx.lineTo(x + bw - 10, y + bh - 12);
    ctx.lineTo(x + bw - 10, y + bh);
    ctx.lineTo(x + 4, y + bh);
    ctx.quadraticCurveTo(x, y + bh, x, y + bh - 4);
    ctx.lineTo(x, y + 4);
    ctx.quadraticCurveTo(x, y, x + 4, y);
    ctx.closePath();

    const pcbGrad = ctx.createLinearGradient(x, y, x + bw, y + bh);
    pcbGrad.addColorStop(0, '#007d85');
    pcbGrad.addColorStop(1, '#005660');
    ctx.fillStyle = pcbGrad;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    drawMountingHole(ctx, x + 46, y + 13, 3.6);
    drawMountingHole(ctx, x + bw - 24, y + 36, 3.6);
    drawMountingHole(ctx, x + bw - 24, y + bh - 36, 3.6);
    drawMountingHole(ctx, x + 52, y + bh - 14, 3.6);

    // Metallic USB-B Port
    const usbGrad = ctx.createLinearGradient(x - 10, y + 22, x - 10, y + 58);
    usbGrad.addColorStop(0, '#e2e8f0');
    usbGrad.addColorStop(0.5, '#94a3b8');
    usbGrad.addColorStop(1, '#64748b');
    roundRect(ctx, x - 10, y + 22, 46, 36, 3);
    ctx.fillStyle = usbGrad; ctx.fill();
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#334155'; ctx.fillRect(x - 7, y + 27, 8, 26);

    // DC Barrel Jack
    roundRect(ctx, x - 8, y + bh - 48, 42, 30, 3);
    ctx.fillStyle = '#111827'; ctx.fill();
    ctx.strokeStyle = '#374151'; ctx.stroke();
    ctx.fillStyle = '#4b5563'; ctx.fillRect(x - 8, y + bh - 41, 10, 16);

    // Tactile RESET button
    roundRect(ctx, x + 12, y + 6, 16, 12, 2);
    ctx.fillStyle = '#cbd5e1'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + 20, y + 12, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = '#ef4444'; ctx.fill();

    // Top & Bottom Pin Headers
    drawPinHeaderRow(ctx, x + 64, y + 5, 10, 7.6, true, '#222834');
    drawPinHeaderRow(ctx, x + 150, y + 5, 8, 7.6, true, '#222834');
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 7px ui-monospace, monospace';
    ctx.fillText('DIGITAL (PWM~) 13..8', x + 62, y + 23);
    ctx.fillText('7..2 TX RX', x + 154, y + 23);

    drawPinHeaderRow(ctx, x + 76, y + bh - 14, 8, 7.6, true, '#222834');
    drawPinHeaderRow(ctx, x + 152, y + bh - 14, 6, 7.6, true, '#222834');
    ctx.fillText('POWER 3V3 5V GND', x + 72, y + bh - 18);
    ctx.fillText('ANALOG A0..A5', x + 150, y + bh - 18);

    // 16 MHz Crystal
    roundRect(ctx, x + 68, y + 66, 28, 12, 6);
    ctx.fillStyle = '#cbd5e1'; ctx.fill();
    ctx.strokeStyle = '#64748b'; ctx.stroke();

    // ATmega328P-PU DIP-28 IC
    const icX = x + 108, icY = y + 108, icW = 108, icH = 28;
    ctx.fillStyle = '#cbd5e1';
    for (let i = 0; i < 14; i++) {
      ctx.fillRect(icX + 4 + i * 7.5, icY - 4, 3, 4);
      ctx.fillRect(icX + 4 + i * 7.5, icY + icH, 3, 4);
    }
    roundRect(ctx, icX, icY, icW, icH, 2.5);
    ctx.fillStyle = '#181c24'; ctx.fill();
    ctx.strokeStyle = '#475569'; ctx.stroke();
    ctx.beginPath(); ctx.arc(icX, icY + icH / 2, 4, -Math.PI / 2, Math.PI / 2);
    ctx.fillStyle = '#334155'; ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 8px ui-monospace, monospace';
    ctx.fillText('ATMEGA328P-PU', icX + 18, icY + 17);

    // 6-Pin ICSP
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(x + bw - 22 + c * 7, y + 80 + r * 7, 2, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText('ARDUINO', x + 114, y + 54);
    ctx.font = '700 9px ui-monospace, monospace';
    ctx.fillStyle = '#ccfbf1';
    ctx.fillText('UNO R3', x + 180, y + 54);

    const ledBlink = Math.sin(this.phase * 0.2) > 0;
    [
      { lx: x + 196, ly: y + 36, col: '#22c55e', on: true, lbl: 'ON' },
      { lx: x + 106, ly: y + 36, col: '#f59e0b', on: metrics.reflex_triggered || ledBlink, lbl: 'L' },
      { lx: x + 84, ly: y + 48, col: '#f59e0b', on: ledBlink, lbl: 'TX' }
    ].forEach((ld) => {
      ctx.beginPath(); ctx.arc(ld.lx, ld.ly, 3, 0, Math.PI * 2);
      ctx.fillStyle = ld.on ? ld.col : '#334155';
      if (ld.on) { ctx.shadowColor = ld.col; ctx.shadowBlur = 8; }
      ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '700 6.5px ui-monospace, monospace';
      ctx.fillText(ld.lbl, ld.lx - 4, ld.ly - 5);
    });

    ctx.restore();
    return { bx: x, by: y, bw, bh };
  }

  _drawEsp32Devkit(ctx, cx, cy, metrics) {
    const bw = 152, bh = 236, x = cx - bw / 2, y = cy - bh / 2;
    ctx.save();
    roundRect(ctx, x, y, bw, bh, 8);
    ctx.fillStyle = '#151821';
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 18; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6; ctx.stroke();

    drawMountingHole(ctx, x + 10, y + 10, 3);
    drawMountingHole(ctx, x + bw - 10, y + 10, 3);
    drawMountingHole(ctx, x + 10, y + bh - 10, 3);
    drawMountingHole(ctx, x + bw - 10, y + bh - 10, 3);

    // Gold PCB Meander Wi-Fi Antenna
    ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2.4; ctx.beginPath();
    const ay = y + 26;
    ctx.moveTo(x + 34, ay); ctx.lineTo(x + 34, y + 10); ctx.lineTo(x + 54, y + 10);
    ctx.lineTo(x + 54, ay - 4); ctx.lineTo(x + 74, ay - 4); ctx.lineTo(x + 74, y + 10);
    ctx.lineTo(x + 94, y + 10); ctx.lineTo(x + 94, ay - 4); ctx.lineTo(x + 116, ay - 4);
    ctx.lineTo(x + 116, y + 10); ctx.stroke();

    // Brushed Silver ESP-WROOM-32 RF Shield
    const rfGrad = ctx.createLinearGradient(x + 26, y + 32, x + bw - 26, y + 118);
    rfGrad.addColorStop(0, '#e2e8f0'); rfGrad.addColorStop(0.5, '#94a3b8'); rfGrad.addColorStop(1, '#cbd5e1');
    roundRect(ctx, x + 28, y + 32, bw - 56, 86, 4);
    ctx.fillStyle = rfGrad; ctx.fill();
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.2; ctx.stroke();

    ctx.fillStyle = '#1e293b'; ctx.textAlign = 'center';
    ctx.font = '800 10px ui-monospace, monospace'; ctx.fillText('ESP-WROOM-32', cx, y + 66);
    ctx.font = '600 8px ui-monospace, monospace'; ctx.fillText('Wi-Fi + BLE 240MHz', cx, y + 80);
    ctx.fillText('FCC ID: 2AC7Z', cx, y + 95);

    drawPinHeaderRow(ctx, x + 6, y + 40, 15, 10.6, false, '#eab308');
    drawPinHeaderRow(ctx, x + bw - 15, y + 40, 15, 10.6, false, '#eab308');

    roundRect(ctx, cx - 15, y + 140, 30, 30, 3);
    ctx.fillStyle = '#0f172a'; ctx.fill(); ctx.strokeStyle = '#475569'; ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.font = '700 7px ui-monospace, monospace'; ctx.fillText('CP2102', cx, y + 158);

    [x + 30, x + bw - 48].forEach((bx, i) => {
      roundRect(ctx, bx, y + bh - 46, 18, 22, 2);
      ctx.fillStyle = '#cbd5e1'; ctx.fill();
      ctx.beginPath(); ctx.arc(bx + 9, y + bh - 35, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#1e293b'; ctx.fill();
      ctx.fillStyle = '#94a3b8'; ctx.font = '700 7.5px ui-monospace, monospace';
      ctx.fillText(i === 0 ? 'EN' : 'BOOT', bx + 9, y + bh - 50);
    });

    roundRect(ctx, cx - 18, y + bh - 14, 36, 18, 3);
    ctx.fillStyle = '#cbd5e1'; ctx.fill(); ctx.strokeStyle = '#475569'; ctx.stroke();

    ctx.beginPath(); ctx.arc(cx - 14, y + 190, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ef4444'; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 8; ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 14, y + 190, 3, 0, Math.PI * 2);
    ctx.fillStyle = metrics.reflex_triggered ? '#38bdf8' : '#1e3a8a';
    ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = metrics.reflex_triggered ? 10 : 0; ctx.fill();
    ctx.shadowBlur = 0; ctx.textAlign = 'left'; ctx.restore();
    return { bx: x, by: y, bw, bh };
  }

  _drawStm32BluePill(ctx, cx, cy, metrics) {
    const bw = 136, bh = 236, x = cx - bw / 2, y = cy - bh / 2;
    ctx.save();
    roundRect(ctx, x, y, bw, bh, 6);
    const g = ctx.createLinearGradient(x, y, x + bw, y + bh);
    g.addColorStop(0, '#1246a6'); g.addColorStop(1, '#092b6e');
    ctx.fillStyle = g; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.stroke();

    drawPinHeaderRow(ctx, x + 5, y + 22, 18, 10.2, false, '#eab308');
    drawPinHeaderRow(ctx, x + bw - 14, y + 22, 18, 10.2, false, '#eab308');

    roundRect(ctx, cx - 16, y - 5, 32, 18, 3);
    ctx.fillStyle = '#cbd5e1'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.stroke();
    roundRect(ctx, cx - 14, y + 32, 28, 11, 5);
    ctx.fillStyle = '#e2e8f0'; ctx.fill();

    ctx.save(); ctx.translate(cx, cy - 8); ctx.rotate(Math.PI / 4);
    const mSize = 44;
    ctx.fillStyle = '#cbd5e1';
    for (let i = 0; i < 8; i++) {
      const o = -mSize / 2 + 5 + i * 5;
      ctx.fillRect(o, -mSize / 2 - 4, 2, 4); ctx.fillRect(o, mSize / 2, 2, 4);
      ctx.fillRect(-mSize / 2 - 4, o, 4, 2); ctx.fillRect(mSize / 2, o, 4, 2);
    }
    roundRect(ctx, -mSize / 2, -mSize / 2, mSize, mSize, 3);
    ctx.fillStyle = '#141821'; ctx.fill(); ctx.strokeStyle = '#475569'; ctx.stroke();
    ctx.fillStyle = '#cbd5e1'; ctx.textAlign = 'center';
    ctx.font = '700 7px ui-monospace, monospace'; ctx.fillText('STM32', 0, -2); ctx.fillText('F103C8', 0, 8);
    ctx.restore();

    [y + 156, y + 174].forEach((jy, idx) => {
      roundRect(ctx, cx - 22, jy, 44, 12, 2); ctx.fillStyle = '#1e293b'; ctx.fill();
      roundRect(ctx, cx - 20, jy + 1.5, 22, 9, 1.5); ctx.fillStyle = '#facc15'; ctx.fill();
      ctx.fillStyle = '#e2e8f0'; ctx.font = '700 7px ui-monospace, monospace'; ctx.fillText(`B${idx}`, cx + 8, jy + 9);
    });

    drawPinHeaderRow(ctx, cx - 20, y + bh - 16, 4, 9, true, '#eab308');
    ctx.beginPath(); ctx.arc(cx - 16, y + 144, 3, 0, Math.PI * 2); ctx.fillStyle = '#ef4444'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 16, y + 144, 3, 0, Math.PI * 2);
    ctx.fillStyle = metrics.reflex_triggered ? '#22c55e' : '#14532d'; ctx.fill();
    ctx.restore();
    return { bx: x, by: y, bw, bh };
  }

  _drawRaspberryPi(ctx, cx, cy, metrics) {
    const bw = 252, bh = 176, x = cx - bw / 2, y = cy - bh / 2;
    ctx.save();
    roundRect(ctx, x, y, bw, bh, 11);
    const g = ctx.createLinearGradient(x, y, x + bw, y + bh);
    g.addColorStop(0, '#157a41'); g.addColorStop(1, '#0c522a');
    ctx.fillStyle = g; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 1.6; ctx.stroke();

    drawMountingHole(ctx, x + 13, y + 13, 3.8);
    drawMountingHole(ctx, x + bw - 56, y + 13, 3.8);
    drawMountingHole(ctx, x + 13, y + bh - 13, 3.8);
    drawMountingHole(ctx, x + bw - 56, y + bh - 13, 3.8);

    ctx.fillStyle = '#111827'; ctx.fillRect(x + 28, y + 6, 152, 16);
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(x + 32 + i * 7.4, y + 9, 2.5, 2.5);
      ctx.fillRect(x + 32 + i * 7.4, y + 15, 2.5, 2.5);
    }

    [{ py: y + 18, ph: 44, lbl: 'ETH' }, { py: y + 68, ph: 42, lbl: 'USB3' }, { py: y + 116, ph: 42, lbl: 'USB2' }].forEach((p) => {
      roundRect(ctx, x + bw - 42, p.py, 48, p.ph, 3);
      const pg = ctx.createLinearGradient(x + bw - 42, p.py, x + bw + 6, p.py + p.ph);
      pg.addColorStop(0, '#e2e8f0'); pg.addColorStop(1, '#64748b');
      ctx.fillStyle = pg; ctx.fill(); ctx.strokeStyle = '#334155'; ctx.stroke();
      ctx.fillStyle = '#1e293b'; ctx.font = '700 8px ui-monospace, monospace';
      ctx.fillText(p.lbl, x + bw - 30, p.py + p.ph / 2 + 3);
    });

    roundRect(ctx, x + 68, y + 54, 48, 48, 4);
    ctx.fillStyle = '#cbd5e1'; ctx.fill(); ctx.strokeStyle = '#475569'; ctx.stroke();
    ctx.fillStyle = '#1e293b'; ctx.textAlign = 'center';
    ctx.font = '800 8px ui-monospace, monospace'; ctx.fillText('BCM2711', x + 92, y + 76);
    ctx.font = '600 7px ui-monospace, monospace'; ctx.fillText('ARM 64-bit', x + 92, y + 88);

    roundRect(ctx, x + 16, y + 40, 34, 42, 3); ctx.fillStyle = '#e2e8f0'; ctx.fill();
    roundRect(ctx, x + 126, y + 62, 30, 36, 3); ctx.fillStyle = '#111827'; ctx.fill();

    roundRect(ctx, x + 22, y + bh - 12, 26, 15, 2); ctx.fillStyle = '#cbd5e1'; ctx.fill();
    roundRect(ctx, x + 64, y + bh - 10, 20, 13, 2); ctx.fillStyle = '#94a3b8'; ctx.fill();
    roundRect(ctx, x + 96, y + bh - 10, 20, 13, 2); ctx.fillStyle = '#94a3b8'; ctx.fill();

    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left';
    ctx.font = '800 10px system-ui, sans-serif'; ctx.fillText('Raspberry Pi 4/5', x + 20, y + 126);
    ctx.fillStyle = '#bbf7d0'; ctx.font = '700 8px ui-monospace, monospace'; ctx.fillText('Python · werrio Edge', x + 20, y + 139);

    ctx.beginPath(); ctx.arc(x + 12, y + 148, 3, 0, Math.PI * 2); ctx.fillStyle = '#ef4444'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + 22, y + 148, 3, 0, Math.PI * 2);
    ctx.fillStyle = metrics.reflex_triggered ? '#22c55e' : '#166534'; ctx.fill();
    ctx.restore();
    return { bx: x, by: y, bw, bh };
  }

  _drawPico(ctx, cx, cy, metrics) {
    const bw = 114, bh = 238, x = cx - bw / 2, y = cy - bh / 2;
    ctx.save();
    roundRect(ctx, x, y, bw, bh, 5);
    ctx.fillStyle = '#0f6b43'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#34d399'; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.fillStyle = '#eab308';
    for (let i = 0; i < 20; i++) {
      const py = y + 20 + i * 10.2;
      ctx.beginPath(); ctx.arc(x, py, 3.2, -Math.PI / 2, Math.PI / 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + bw, py, 3.2, Math.PI / 2, Math.PI * 1.5); ctx.fill();
    }

    roundRect(ctx, cx - 18, y - 4, 36, 18, 3);
    ctx.fillStyle = '#cbd5e1'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.stroke();

    roundRect(ctx, cx - 14, y + 34, 28, 18, 4);
    ctx.fillStyle = '#f8fafc'; ctx.fill(); ctx.strokeStyle = '#94a3b8'; ctx.stroke();
    ctx.fillStyle = '#334155'; ctx.textAlign = 'center';
    ctx.font = '700 6.5px ui-monospace, monospace'; ctx.fillText('BOOTSEL', cx, y + 45);

    ctx.beginPath(); ctx.arc(x + 22, y + 28, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = metrics.reflex_triggered ? '#4ade80' : '#14532d'; ctx.fill();

    ctx.save(); ctx.translate(cx, cy + 8); ctx.rotate(Math.PI / 4);
    roundRect(ctx, -22, -22, 44, 44, 3);
    ctx.fillStyle = '#111827'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.stroke();
    ctx.fillStyle = '#e2e8f0'; ctx.font = '800 8px ui-monospace, monospace'; ctx.fillText('RP2040', 0, 3);
    ctx.restore();

    ctx.fillStyle = '#d1fae5'; ctx.font = '800 9.5px system-ui, sans-serif'; ctx.fillText('Raspberry Pi Pico', cx, y + bh - 34);
    ctx.font = '700 8px ui-monospace, monospace'; ctx.fillText('MicroPython', cx, y + bh - 22);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.arc(cx + i * 11, y + bh - 8, 3, 0, Math.PI * 2); ctx.fillStyle = '#eab308'; ctx.fill();
    }
    ctx.textAlign = 'left'; ctx.restore();
    return { bx: x, by: y, bw, bh };
  }

  _drawMqttGateway(ctx, cx, cy, metrics, choice) {
    const bw = 224, bh = 170, x = cx - bw / 2, y = cy - bh / 2 + 10;
    ctx.save();
    ctx.fillStyle = '#1e293b'; roundRect(ctx, x + bw - 34, y - 44, 10, 44, 4); ctx.fill();
    ctx.fillStyle = '#d4af37'; ctx.fillRect(x + bw - 36, y - 6, 14, 8);

    const g = ctx.createLinearGradient(x, y, x, y + bh);
    g.addColorStop(0, '#2a3448'); g.addColorStop(1, '#151c2c');
    roundRect(ctx, x, y, bw, bh, 12);
    ctx.fillStyle = g; ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 18; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.stroke();

    roundRect(ctx, x + 12, y + 14, bw - 24, bh - 46, 8);
    ctx.fillStyle = '#0b1120'; ctx.fill(); ctx.strokeStyle = '#334155'; ctx.lineWidth = 1; ctx.stroke();

    ctx.fillStyle = '#e2e8f0'; ctx.font = '800 12px ui-monospace, monospace'; ctx.fillText('INDUSTRIAL EDGE GATEWAY', x + 22, y + 36);
    ctx.fillStyle = '#94a3b8'; ctx.font = '600 9.5px ui-monospace, monospace'; ctx.fillText('MQTT 3.1.1 · ROS2 DDS · JSON', x + 22, y + 52);

    [
      { lbl: 'PWR', col: '#22c55e', on: true },
      { lbl: 'NET', col: '#00e5ff', on: true },
      { lbl: 'MQTT', col: '#a855f7', on: Math.sin(this.phase * 0.18) > -0.3 },
      { lbl: 'WERR', col: TIER_COLORS[choice.choice_idx], on: true }
    ].forEach((ld, i) => {
      const lx = x + 32 + i * 48, ly = y + 76;
      ctx.beginPath(); ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = ld.on ? ld.col : '#1e293b';
      if (ld.on) { ctx.shadowColor = ld.col; ctx.shadowBlur = 10; }
      ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#cbd5e1'; ctx.font = '700 8px ui-monospace, monospace'; ctx.fillText(ld.lbl, lx - 10, ly + 15);
    });

    roundRect(ctx, x + 20, y + bh - 24, 120, 18, 3); ctx.fillStyle = '#15803d'; ctx.fill();
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(x + 30 + i * 20, y + bh - 15, 4, 0, Math.PI * 2); ctx.fillStyle = '#cbd5e1'; ctx.fill();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 27 + i * 20, y + bh - 15); ctx.lineTo(x + 33 + i * 20, y + bh - 15); ctx.stroke();
    }
    roundRect(ctx, x + bw - 56, y + bh - 24, 34, 18, 2); ctx.fillStyle = '#94a3b8'; ctx.fill();
    ctx.restore();
    return { bx: x, by: y, bw, bh };
  }

  _drawWerrStatusDock(ctx, cx, y, metrics, choice, seed) {
    const dw = 304, dh = 46, x = cx - dw / 2;
    const tierCol = TIER_COLORS[choice.choice_idx] || '#00e5ff';

    ctx.save();
    roundRect(ctx, x, y, dw, dh, 10);
    ctx.fillStyle = 'rgba(13, 20, 36, 0.94)';
    ctx.fill();
    ctx.strokeStyle = tierCol;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = tierCol;
    ctx.shadowBlur = metrics.reflex_triggered ? 14 : 6;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.beginPath(); ctx.arc(x + 18, y + dh / 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = tierCol; ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 11px ui-monospace, monospace';
    ctx.fillText(`WERR: ${metrics.reflex_triggered ? 'REFLEKS TETİKLENDİ' : 'GÜVENLİ'} · ${TIER_SHORT[choice.choice_idx]}`, x + 32, y + 19);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.fillText(`P=${(metrics.noul_prob * 100).toFixed(0)}% · Hazard ${metrics.hazard_score.toFixed(2)} · 24B:${seed.id}`, x + 32, y + 35);
    ctx.restore();
  }

  /* ==================== REALISTIC PHYSICAL SENSORS (LEFT) ==================== */

  _drawPhysicalSensor(ctx, s, risk01, cx, cy, scale = 1) {
    const riskCol = risk01 >= 0.72 ? '#ef4444' : risk01 >= 0.42 ? '#f59e0b' : '#00e5ff';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Subtle alert halo behind physical hardware when triggered
    if (risk01 >= 0.42) {
      ctx.shadowColor = riskCol;
      ctx.shadowBlur = risk01 >= 0.72 ? 20 : 12;
    }

    if (s.id === 'hc_sr04') {
      // REALISTIC HC-SR04 ULTRASONIC MODULE
      const w = 114, h = 52, x = -w / 2, y = -h / 2;
      roundRect(ctx, x, y, w, h, 4);
      const bg = ctx.createLinearGradient(x, y, x, y + h);
      bg.addColorStop(0, '#1058b8'); bg.addColorStop(1, '#09387a');
      ctx.fillStyle = bg; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.2; ctx.stroke();

      // 4 tiny corner mounting holes
      drawMountingHole(ctx, x + 5, y + 5, 1.8);
      drawMountingHole(ctx, x + w - 5, y + 5, 1.8);
      drawMountingHole(ctx, x + 5, y + h - 5, 1.8);
      drawMountingHole(ctx, x + w - 5, y + h - 5, 1.8);

      // Silver 4.000 MHz Quartz Crystal at top center
      roundRect(ctx, -11, y + 3, 22, 8, 4);
      ctx.fillStyle = '#e2e8f0'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 0.8; ctx.stroke();

      // Twin Large Brushed-Metal Ultrasonic Transducer Canisters (T & R)
      [-28, 28].forEach((tx, idx) => {
        const g = ctx.createRadialGradient(tx - 4, -4, 3, tx, 0, 20);
        g.addColorStop(0, '#f8fafc'); g.addColorStop(0.65, '#94a3b8'); g.addColorStop(1, '#475569');
        ctx.beginPath(); ctx.arc(tx, 0, 19.5, 0, Math.PI * 2);
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2; ctx.stroke();

        // Dark perforated acoustic mesh inside canister
        ctx.beginPath(); ctx.arc(tx, 0, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a'; ctx.fill();
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 0.7;
        for (let k = -9; k <= 9; k += 4.5) {
          ctx.beginPath(); ctx.moveTo(tx + k, -10); ctx.lineTo(tx + k, 10); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(tx - 10, k); ctx.lineTo(tx + 10, k); ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(tx, 0, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#94a3b8'; ctx.fill();

        // Silkscreen T / R
        ctx.fillStyle = '#ffffff'; ctx.font = '800 7.5px ui-monospace, monospace';
        ctx.fillText(idx === 0 ? 'T' : 'R', tx - 2.5, y + h - 4);
      });

      // Silkscreen HC-SR04 + 4 Gold Header Pins extending right/bottom
      ctx.fillStyle = '#e0f2fe'; ctx.font = '800 7px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.fillText('HC-SR04', 0, y + h - 10); ctx.textAlign = 'left';
      drawGoldPins(ctx, -10.5, y + h + 2, 4, 7, true);

      // Animated Sonar Waves radiating upward
      for (let wv = 0; wv < 2; wv++) {
        const r = 8 + ((this.phase * 0.55 + wv * 11) % 22);
        ctx.beginPath();
        ctx.arc(0, y - 2, r, Math.PI * 1.15, Math.PI * 1.85);
        ctx.strokeStyle = riskCol;
        ctx.globalAlpha = Math.max(0.15, 1 - r / 30);
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (s.id === 'vl53l0x') {
      // REALISTIC PURPLE GY-530 VL53L0X LASER TOF
      const w = 96, h = 50, x = -w / 2, y = -h / 2;
      roundRect(ctx, x, y, w, h, 4);
      ctx.fillStyle = '#581c87'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.2; ctx.stroke();
      drawMountingHole(ctx, x + 10, 0, 3);
      drawMountingHole(ctx, x + w - 10, 0, 3);

      // Optical SPAD Sensor Package (center)
      roundRect(ctx, -14, -10, 28, 18, 2);
      ctx.fillStyle = '#1e1b2e'; ctx.fill(); ctx.strokeStyle = '#94a3b8'; ctx.stroke();
      ctx.beginPath(); ctx.arc(-5, -1, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#0f766e'; ctx.fill();
      ctx.beginPath(); ctx.arc(5, -1, 3.5, 0, Math.PI * 2); ctx.fillStyle = riskCol; ctx.fill();

      // Pulsing Laser Beam
      ctx.strokeStyle = riskCol; ctx.lineWidth = 1.8; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(5, -5); ctx.lineTo(5, y - 16); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#f3e8ff'; ctx.font = '700 7px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.fillText('GY-530 VL53L0X', 0, y + h - 10); ctx.textAlign = 'left';
      drawGoldPins(ctx, -17.5, y + h - 3, 6, 7, true);
    } else if (s.id === 'mq2') {
      // REALISTIC MQ-2 GAS & SMOKE MODULE
      const w = 104, h = 54, x = -w / 2, y = -h / 2;
      roundRect(ctx, x, y, w, h, 4);
      ctx.fillStyle = '#0c4a6e'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.2; ctx.stroke();

      // Large Metallic Double-Mesh Gas Sensor Canister (left-center)
      const mx = -14;
      ctx.beginPath(); ctx.arc(mx, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#1f2937'; ctx.fill(); // black bakelite base
      const mg = ctx.createRadialGradient(mx - 5, -5, 3, mx, 0, 18);
      mg.addColorStop(0, '#f8fafc'); mg.addColorStop(0.7, '#94a3b8'); mg.addColorStop(1, '#475569');
      ctx.beginPath(); ctx.arc(mx, 0, 18, 0, Math.PI * 2);
      ctx.fillStyle = mg; ctx.fill();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 0.8;
      for (let k = -13; k <= 13; k += 4) {
        ctx.beginPath(); ctx.moveTo(mx + k, -13); ctx.lineTo(mx + k, 13); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(mx - 13, k); ctx.lineTo(mx + 13, k); ctx.stroke();
      }
      // Subtle gas hazard ring
      if (risk01 > 0.35) {
        ctx.beginPath(); ctx.arc(mx, 0, 22 + ((this.phase * 0.3) % 6), 0, Math.PI * 2);
        ctx.strokeStyle = riskCol; ctx.lineWidth = 1.5; ctx.stroke();
      }

      // Blue Precision Trimpot (right side)
      roundRect(ctx, 18, -14, 18, 18, 2);
      ctx.fillStyle = '#2563eb'; ctx.fill();
      ctx.beginPath(); ctx.arc(27, -5, 4, 0, Math.PI * 2); ctx.fillStyle = '#eab308'; ctx.fill();
      ctx.strokeStyle = '#713f12'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(24, -5); ctx.lineTo(30, -5); ctx.stroke();

      // PWR & DOUT LEDs + 4 pins on right edge
      ctx.beginPath(); ctx.arc(20, 14, 2.5, 0, Math.PI * 2); ctx.fillStyle = '#22c55e'; ctx.fill();
      ctx.beginPath(); ctx.arc(30, 14, 2.5, 0, Math.PI * 2); ctx.fillStyle = risk01 >= 0.6 ? '#ef4444' : '#450a0a'; ctx.fill();
      drawGoldPins(ctx, x + w - 2, -10.5, 4, 7, false);
    } else if (s.id === 'dht22') {
      // REALISTIC WHITE AM2302 DHT22 HOUSING
      const w = 66, h = 58, x = -w / 2, y = -h / 2;
      // Top mounting tab
      roundRect(ctx, -12, y - 8, 24, 10, 3);
      ctx.fillStyle = '#e2e8f0'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(0, y - 3, 2.8, 0, Math.PI * 2); ctx.fillStyle = '#080d18'; ctx.fill();

      // Main white perforated housing
      roundRect(ctx, x, y, w, h - 8, 4);
      const wg = ctx.createLinearGradient(x, y, x + w, y + h);
      wg.addColorStop(0, '#f8fafc'); wg.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = wg; ctx.fill(); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2; ctx.stroke();

      // 5×4 dark air-vent grid
      ctx.fillStyle = '#1e293b';
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 5; c++) {
          ctx.fillRect(x + 8 + c * 10.5, y + 6 + r * 8.5, 7.5, 5.5);
        }
      }
      // Thermal status strip
      ctx.fillStyle = riskCol;
      ctx.fillRect(x + 8, y + 41, (w - 16) * Math.max(0.15, risk01), 3.5);

      // 4 silver legs at bottom
      ctx.fillStyle = '#cbd5e1';
      for (let i = 0; i < 4; i++) ctx.fillRect(-13 + i * 8, y + h - 8, 2.2, 10);
    } else if (s.id === 'bme280') {
      // REALISTIC PURPLE GY-BME280 MODULE
      const w = 82, h = 52, x = -w / 2, y = -h / 2;
      roundRect(ctx, x, y, w, h, 4);
      ctx.fillStyle = '#4c1d95'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 1.2; ctx.stroke();
      drawMountingHole(ctx, x + 9, y + 9, 2.8);
      drawMountingHole(ctx, x + w - 9, y + 9, 2.8);

      // Brushed silver Bosch BME280 LGA metal lid + pinhole
      roundRect(ctx, -11, -11, 22, 20, 2);
      ctx.fillStyle = '#e2e8f0'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.stroke();
      ctx.beginPath(); ctx.arc(4, -4, 2.2, 0, Math.PI * 2); ctx.fillStyle = '#0f172a'; ctx.fill();

      ctx.fillStyle = '#e9d5ff'; ctx.font = '700 7px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.fillText('BME280 I2C', 0, 17); ctx.textAlign = 'left';
      drawGoldPins(ctx, -10.5, y + h - 2, 4, 7, true);
    } else if (s.id === 'mpu6050') {
      // REALISTIC BLUE GY-521 MPU6050 IMU MODULE
      const w = 104, h = 52, x = -w / 2, y = -h / 2;
      roundRect(ctx, x, y, w, h, 4);
      const bg = ctx.createLinearGradient(x, y, x + w, y + h);
      bg.addColorStop(0, '#1d4ed8'); bg.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = bg; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 1.2; ctx.stroke();

      drawMountingHole(ctx, x + 9, y + 9, 3);
      drawMountingHole(ctx, x + w - 9, y + 9, 3);

      // Center QFN-24 MPU-6050 chip + live rotating tilt horizon overlay
      ctx.save();
      ctx.rotate(((s.value || 0) * Math.PI) / 180);
      roundRect(ctx, -12, -12, 24, 24, 2);
      ctx.fillStyle = '#0f172a'; ctx.fill(); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = riskCol; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke();
      ctx.restore();

      // Silkscreen X/Y & GY-521 + green PWR LED + 8 gold header pins
      ctx.fillStyle = '#dbeafe'; ctx.font = '700 7.5px ui-monospace, monospace';
      ctx.fillText('GY-521', x + 16, y + 13);
      ctx.fillText('X↑ Y→', x + w - 38, y + 13);
      ctx.beginPath(); ctx.arc(x + 14, y + h - 13, 2.5, 0, Math.PI * 2); ctx.fillStyle = '#22c55e'; ctx.fill();
      drawGoldPins(ctx, -24.5, y + h - 2, 8, 7, true);
    } else if (s.id === 'ldr') {
      // REALISTIC CdS PHOTORESISTOR MODULE
      const w = 96, h = 48, x = -w / 2, y = -h / 2;
      roundRect(ctx, x + 14, y, w - 14, h, 4);
      ctx.fillStyle = '#0c4a6e'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.1; ctx.stroke();

      // Ceramic CdS Photoresistor Disc protruding left
      const lx = x + 14;
      ctx.beginPath(); ctx.arc(lx, 0, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7'; ctx.fill(); ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2; ctx.stroke();
      // Iconic crimson serpentine track
      ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx - 10, -7); ctx.lineTo(lx + 10, -7);
      ctx.lineTo(lx - 10, -2); ctx.lineTo(lx + 10, -2);
      ctx.lineTo(lx - 10, 3); ctx.lineTo(lx + 10, 3);
      ctx.lineTo(lx - 10, 8); ctx.lineTo(lx + 10, 8);
      ctx.stroke();

      // Blue trimpot + LED
      roundRect(ctx, 10, -10, 16, 16, 2); ctx.fillStyle = '#2563eb'; ctx.fill();
      ctx.beginPath(); ctx.arc(18, -2, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#eab308'; ctx.fill();
      drawGoldPins(ctx, x + w - 2, -10.5, 4, 7, false);
    } else if (s.id === 'soil_moisture') {
      // REALISTIC BLACK CAPACITIVE SOIL MOISTURE PROBE
      const w = 108, h = 42, x = -w / 2, y = -h / 2;
      // Head PCB (right) + Tapered Capacitive Sensing Blade (left)
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + 16, y);
      ctx.quadraticCurveTo(x, 0, x + 16, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fillStyle = '#141923'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.3; ctx.stroke();

      // Copper-gold capacitive trace outline on blade
      ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2;
      roundRect(ctx, x + 14, y + 6, 48, h - 12, 6); ctx.stroke();
      // Live moisture fill bar inside blade
      const wetW = Math.max(4, 42 * (1 - risk01));
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      roundRect(ctx, x + 17, y + 9, wetW, h - 18, 4); ctx.fill();

      // White MAX WATER LINE & 555 IC + JST Connector
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x + 68, y + 2); ctx.lineTo(x + 68, y + h - 2); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.fillRect(x + 74, -7, 14, 14);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(x + w - 10, -10, 10, 20);
    } else if (s.id === 'pir') {
      // REALISTIC HC-SR501 PIR MOTION SENSOR (WHITE FACETED FRESNEL DOME)
      const w = 96, h = 56, x = -w / 2, y = -h / 2;
      roundRect(ctx, x, y, w, h, 4);
      ctx.fillStyle = '#15803d'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.2; ctx.stroke();

      // Large White Golf-Ball Faceted Fresnel Dome
      const dg = ctx.createRadialGradient(-6, -6, 4, 0, 0, 23);
      dg.addColorStop(0, '#ffffff'); dg.addColorStop(0.75, '#e2e8f0'); dg.addColorStop(1, '#94a3b8');
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = dg; ctx.fill();
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * 22, Math.sin(ang) * 22); ctx.stroke();
      }
      // 2 Orange Trimpots on left edge
      ctx.fillStyle = '#f97316';
      ctx.fillRect(x + 5, -16, 10, 10);
      ctx.fillRect(x + 5, 6, 10, 10);
      drawGoldPins(ctx, x + w - 2, -7, 3, 7, false);
    } else if (s.id === 'ir_line') {
      // REALISTIC TCRT5000 IR LINE TRACKER
      const w = 100, h = 46, x = -w / 2, y = -h / 2;
      roundRect(ctx, x + 12, y, w - 12, h, 4);
      ctx.fillStyle = '#0d47a1'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.1; ctx.stroke();

      // Black TCRT5000 Dual Optical Head (Clear Blue IR LED + Dark Photodiode)
      roundRect(ctx, x, -14, 24, 28, 3);
      ctx.fillStyle = '#111827'; ctx.fill();
      ctx.beginPath(); ctx.arc(x + 11, -6, 5, 0, Math.PI * 2); ctx.fillStyle = '#60a5fa'; ctx.fill();
      ctx.beginPath(); ctx.arc(x + 11, 6, 5, 0, Math.PI * 2); ctx.fillStyle = '#1e1b4b'; ctx.fill();
      ctx.strokeStyle = '#4f46e5'; ctx.lineWidth = 1; ctx.stroke();

      roundRect(ctx, 8, -10, 16, 16, 2); ctx.fillStyle = '#2563eb'; ctx.fill();
      ctx.beginPath(); ctx.arc(16, -2, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#eab308'; ctx.fill();
      drawGoldPins(ctx, x + w - 2, -7, 3, 7, false);
    } else if (s.id === 'ina219') {
      // REALISTIC INA219 CURRENT SENSOR (R100 SHUNT + GREEN SCREW TERMINALS)
      const w = 96, h = 54, x = -w / 2, y = -h / 2;
      roundRect(ctx, x, y, w, h, 4);
      ctx.fillStyle = '#1e3a8a'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 1.2; ctx.stroke();

      // Bright Green 2-Way Screw Terminal Block (top)
      roundRect(ctx, -20, y + 3, 40, 16, 2);
      ctx.fillStyle = '#16a34a'; ctx.fill();
      [-10, 10].forEach((sx) => {
        ctx.beginPath(); ctx.arc(sx, y + 11, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#cbd5e1'; ctx.fill();
      });

      // Signature Large Black R100 Shunt Resistor
      roundRect(ctx, -18, 2, 36, 14, 2);
      ctx.fillStyle = '#111827'; ctx.fill();
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-18, 2, 5, 14); ctx.fillRect(13, 2, 5, 14);
      ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
      ctx.font = '800 8px ui-monospace, monospace'; ctx.fillText('R100', 0, 12); ctx.textAlign = 'left';
      drawGoldPins(ctx, -17.5, y + h - 2, 6, 7, true);
    } else if (s.id === 'sound_mic') {
      // REALISTIC RED KY-037 MICROPHONE MODULE
      const w = 104, h = 44, x = -w / 2, y = -h / 2;
      roundRect(ctx, x + 16, y, w - 16, h, 4);
      ctx.fillStyle = '#991b1b'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#f87171'; ctx.lineWidth = 1.2; ctx.stroke();

      // Silver Electret Condenser Mic Capsule (protruding left)
      roundRect(ctx, x, -11, 20, 22, 3);
      ctx.fillStyle = '#cbd5e1'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.stroke();
      ctx.fillStyle = '#111827'; ctx.fillRect(x, -9, 4, 18); // black acoustic felt

      roundRect(ctx, 4, -10, 18, 16, 2); ctx.fillStyle = '#2563eb'; ctx.fill();
      ctx.beginPath(); ctx.arc(13, -2, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#eab308'; ctx.fill();
      drawGoldPins(ctx, x + w - 2, -10.5, 4, 7, false);
    } else {
      // REALISTIC CUSTOM SENSOR BREAKOUT PCB
      const w = 96, h = 50, x = -w / 2, y = -h / 2;
      roundRect(ctx, x, y, w, h, 5);
      ctx.fillStyle = '#0f3d56'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = riskCol; ctx.lineWidth = 1.4; ctx.stroke();
      drawMountingHole(ctx, x + 8, y + 8, 2.5);
      drawMountingHole(ctx, x + w - 8, y + 8, 2.5);
      roundRect(ctx, -14, -10, 28, 20, 3); ctx.fillStyle = '#111827'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fillStyle = riskCol; ctx.fill();
      drawGoldPins(ctx, -10.5, y + h - 2, 4, 7, true);
    }

    ctx.restore();
  }

  /* ==================== REALISTIC PHYSICAL ACTUATORS (RIGHT) ==================== */

  _drawPhysicalActuator(ctx, act, cx, cy, scale = 1) {
    const badgeCol =
      act.badge === 'danger' ? '#ef4444' :
      act.badge === 'warn' ? '#f59e0b' :
      act.badge === 'caution' ? '#38bdf8' : '#10b981';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    if (act.actuatorType === 'dc_motor') {
      // REALISTIC RED L298N H-BRIDGE + DUAL YELLOW-RIM ROBOT WHEELS
      const rot = this.phase * ((act.rpmVisual || 0) * 0.003);
      // Left & Right TT Robot Wheels
      [-40, 40].forEach((wx, idx) => {
        ctx.save();
        ctx.translate(wx, 0);
        ctx.rotate(idx === 0 ? rot : -rot);
        ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.fillStyle = '#111827'; ctx.fill();
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.5; ctx.stroke();
        // Yellow rim + 5 spokes
        ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15'; ctx.fill();
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 2;
        for (let k = 0; k < 5; k++) {
          const a = (k * Math.PI * 2) / 5;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#f8fafc'; ctx.fill();
        ctx.restore();
      });

      // Center Red L298N Driver PCB + Black Finned Heatsink + Blue Screw Terminals
      roundRect(ctx, -20, -24, 40, 48, 4);
      ctx.fillStyle = '#b91c1c'; ctx.fill();
      ctx.strokeStyle = '#f87171'; ctx.lineWidth = 1.2; ctx.stroke();
      // Black aluminum finned heatsink
      roundRect(ctx, -13, -16, 26, 20, 2);
      ctx.fillStyle = '#111827'; ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
      for (let f = -9; f <= 9; f += 4.5) {
        ctx.beginPath(); ctx.moveTo(f, -16); ctx.lineTo(f, 4); ctx.stroke();
      }
      // Blue 3-way power terminal bottom
      ctx.fillStyle = '#0284c7'; ctx.fillRect(-14, 12, 28, 9);
      ctx.beginPath(); ctx.arc(-13, 8, 2.5, 0, Math.PI * 2); ctx.fillStyle = badgeCol; ctx.fill();
    } else if (act.actuatorType === 'servo') {
      // REALISTIC TRANSLUCENT BLUE SG90 MICRO SERVO + ROTATING WHITE HORN
      // Mounting ears
      ctx.fillStyle = '#0284c7';
      roundRect(ctx, -44, -2, 88, 7, 2); ctx.fill();
      // Translucent blue servo housing
      roundRect(ctx, -32, -16, 64, 38, 4);
      const sg = ctx.createLinearGradient(-32, -16, 32, 22);
      sg.addColorStop(0, '#0ea5e9'); sg.addColorStop(1, '#0369a1');
      ctx.fillStyle = sg; ctx.fill();
      ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.2; ctx.stroke();
      // Sticker label
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(-10, 4, 36, 12);
      ctx.fillStyle = '#0f172a'; ctx.font = '800 7.5px ui-monospace, monospace';
      ctx.fillText('SG90', -3, 12.5);

      // Gear turret + live rotating white servo arm
      ctx.beginPath(); ctx.arc(-14, -4, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#0284c7'; ctx.fill(); ctx.strokeStyle = '#bae6fd'; ctx.stroke();

      ctx.save();
      ctx.translate(-14, -4);
      ctx.rotate((((act.angle || 90) - 90) * Math.PI) / 180);
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, -4.5, -28, 9, 34, 4.5);
      ctx.fill(); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#cbd5e1'; ctx.fill();
      ctx.restore();
    } else if (act.actuatorType === 'relay') {
      // REALISTIC 5V SONGLE BLUE RELAY MODULE
      roundRect(ctx, -48, -26, 96, 52, 4);
      ctx.fillStyle = '#0f3d7a'; ctx.fill(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.1; ctx.stroke();

      // Iconic Blue Songle Cube (left)
      roundRect(ctx, -40, -20, 48, 40, 3);
      ctx.fillStyle = '#0284c7'; ctx.fill(); ctx.strokeStyle = '#7dd3fc'; ctx.stroke();
      ctx.fillStyle = '#e0f2fe'; ctx.font = '800 7px ui-monospace, monospace';
      ctx.fillText('SRD-05VDC', -36, -6);

      // Live mechanical switch schematic inside relay cube
      ctx.strokeStyle = badgeCol; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-28, 10); ctx.lineTo(-4, act.isOpen ? 0 : 10); ctx.stroke();

      // Green 3-Way Screw Terminal Block (right)
      roundRect(ctx, 18, -20, 24, 40, 2);
      ctx.fillStyle = '#16a34a'; ctx.fill();
      [-12, 0, 12].forEach((sy) => {
        ctx.beginPath(); ctx.arc(30, sy, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#cbd5e1'; ctx.fill();
      });
    } else if (act.actuatorType === 'fan') {
      // REALISTIC SQUARE INDUSTRIAL BRUSHLESS FAN
      const rot = this.phase * ((act.rpmVisual || 30) * 0.003);
      roundRect(ctx, -28, -28, 56, 56, 8);
      ctx.fillStyle = '#111827'; ctx.fill(); ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.6; ctx.stroke();
      [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([hx, hy]) => drawMountingHole(ctx, hx, hy, 2.2));
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#080d18'; ctx.fill(); ctx.strokeStyle = badgeCol; ctx.lineWidth = 1.4; ctx.stroke();

      ctx.save(); ctx.rotate(rot);
      ctx.fillStyle = '#38bdf8';
      for (let b = 0; b < 5; b++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath(); ctx.ellipse(0, -11, 4.2, 9.5, 0.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fillStyle = '#e2e8f0'; ctx.fill();
      ctx.restore();
    } else if (act.actuatorType === 'buzzer') {
      // REALISTIC PIEZO BUZZER CYLINDER + '+' STICKER
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fillStyle = '#111827'; ctx.fill();
      ctx.strokeStyle = act.active ? '#ef4444' : '#64748b'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fillStyle = '#cbd5e1'; ctx.fill();
      ctx.fillStyle = '#94a3b8'; ctx.font = '800 9px ui-monospace, monospace'; ctx.fillText('+', 9, -8);

      if (act.active) {
        for (let wv = 0; wv < 2; wv++) {
          const r = 23 + ((this.phase * 0.65 + wv * 9) % 16);
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.strokeStyle = '#ef4444'; ctx.globalAlpha = Math.max(0.15, 1 - (r - 22) / 18);
          ctx.lineWidth = 1.8; ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    } else if (act.actuatorType === 'led') {
      const col = act.color || '#10b981';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-7, 14, 2.5, 14); ctx.fillRect(0, 14, 2.5, 18); ctx.fillRect(7, 14, 2.5, 14);
      ctx.shadowColor = col; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.arc(0, -2, 18, Math.PI, 0); ctx.lineTo(18, 14); ctx.lineTo(-18, 14); ctx.closePath();
      ctx.fillStyle = col; ctx.fill(); ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(-6, -7, 4.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
    } else if (act.actuatorType === 'pump') {
      roundRect(ctx, -34, -20, 68, 40, 8);
      ctx.fillStyle = '#0c4a6e'; ctx.fill(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-10, -28, 20, 10);
      if ((act.duty || 0) > 0) {
        const drop = (this.phase * 0.5) % 14;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(-6, -30 - drop * 0.4, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(6, -26 - drop * 0.5, 3, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // REALISTIC NEMA17 STEPPER MOTOR
      const rot = this.phase * ((act.rpmVisual || 0) * 0.0025);
      roundRect(ctx, -26, -26, 52, 52, 6);
      ctx.fillStyle = '#334155'; ctx.fill(); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6; ctx.stroke();
      [[-20, -20], [20, -20], [-20, 20], [20, 20]].forEach(([hx, hy]) => drawMountingHole(ctx, hx, hy, 2.4));
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fillStyle = '#cbd5e1'; ctx.fill();
      ctx.save(); ctx.rotate(rot);
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fillStyle = '#1e293b'; ctx.fill();
      ctx.strokeStyle = badgeCol; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawCompactLabel(ctx, cx, y, title, valueText, subText, accentColor) {
    const pw = 148, ph = 32, x = cx - pw / 2;
    ctx.save();
    roundRect(ctx, x, y, pw, ph, 7);
    ctx.fillStyle = 'rgba(13, 20, 36, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(51, 76, 117, 0.65)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillText(`${title} · ${valueText}`.slice(0, 24), cx, y + 13);

    ctx.fillStyle = accentColor;
    ctx.font = '600 9px ui-monospace, monospace';
    ctx.fillText(String(subText).slice(0, 24), cx, y + 25);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  draw(state, platform, seed, metrics, choice, projection, actuatorCommands) {
    this.phase += state.running ? 1.5 : 0;
    this.hitBoxes = [];

    const canvas = this.canvas;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(620, Math.floor(rect.width));
    const h = Math.max(415, Math.floor(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    this._drawBackground(ctx, w, h);

    const sensors = state.components.filter((c) => c.kind === 'sensor');
    const actuators = actuatorCommands;

    const centerX = w / 2;
    const boardCenterY = h / 2 - 24;
    const estHalfW = platform.id === 'esp32' || platform.id === 'stm32' || platform.id === 'pico_micropython' ? 76 : 126;
    const estTop = boardCenterY - 90;
    const estH = 180;

    const leftColX = Math.max(96, w * 0.14);
    const rightColX = Math.min(w - 96, w * 0.86);

    const sensorScale = sensors.length > 3 ? 0.78 : 0.94;
    const actScale = actuators.length > 3 ? 0.78 : 0.94;

    // 1. Jumper Wires (drawn behind physical modules & center board)
    sensors.forEach((s, idx) => {
      const total = sensors.length;
      const spacing = Math.min(118, (h - 56) / Math.max(1, total));
      const startY = h / 2 - ((total - 1) * spacing) / 2 - 6;
      const cy = startY + idx * spacing;
      const sr = projection.sensorRisks.find((r) => r.id === s.instanceId);
      const r01 = sr ? sr.risk01 : 0;
      const wCol = r01 >= 0.72 ? '#ef4444' : r01 >= 0.42 ? '#f59e0b' : '#00e5ff';
      const targetY = estTop + 26 + ((idx + 0.5) / Math.max(1, total)) * (estH - 52);
      this._drawWire(ctx, leftColX + 52 * sensorScale, cy, centerX - estHalfW, targetY, wCol, idx * 0.24);
    });

    actuators.forEach((a, idx) => {
      const total = actuators.length;
      const spacing = Math.min(118, (h - 56) / Math.max(1, total));
      const startY = h / 2 - ((total - 1) * spacing) / 2 - 6;
      const cy = startY + idx * spacing;
      const aCol =
        a.badge === 'danger' ? '#ef4444' :
        a.badge === 'warn' ? '#f59e0b' :
        a.badge === 'caution' ? '#38bdf8' : '#10b981';
      const srcY = estTop + 26 + ((idx + 0.5) / Math.max(1, total)) * (estH - 52);
      this._drawWire(ctx, centerX + estHalfW, srcY, rightColX - 50 * actScale, cy, aCol, 0.5 + idx * 0.21);
    });

    // 2. Realistic Center Hardware Board
    switch (platform.id) {
      case 'esp32': this._drawEsp32Devkit(ctx, centerX, boardCenterY, metrics); break;
      case 'stm32': this._drawStm32BluePill(ctx, centerX, boardCenterY, metrics); break;
      case 'raspberry_pi': this._drawRaspberryPi(ctx, centerX, boardCenterY, metrics); break;
      case 'pico_micropython': this._drawPico(ctx, centerX, boardCenterY, metrics); break;
      case 'mqtt_iot': this._drawMqttGateway(ctx, centerX, boardCenterY, metrics, choice); break;
      case 'arduino_uno':
      default: this._drawArduinoUno(ctx, centerX, boardCenterY, metrics); break;
    }

    // 3. WERR Status Dock below center board
    this._drawWerrStatusDock(ctx, centerX, h - 56, metrics, choice, seed);

    // 4. Realistic Physical Sensors (Left)
    sensors.forEach((s, idx) => {
      const total = sensors.length;
      const spacing = Math.min(118, (h - 56) / Math.max(1, total));
      const startY = h / 2 - ((total - 1) * spacing) / 2 - 6;
      const cy = startY + idx * spacing;
      const sr = projection.sensorRisks.find((r) => r.id === s.instanceId);
      const r01 = sr ? sr.risk01 : 0;
      const accent = r01 >= 0.72 ? '#fca5a5' : r01 >= 0.42 ? '#fcd34d' : '#00e5ff';

      this._drawPhysicalSensor(ctx, s, r01, leftColX, cy - 8, sensorScale);

      const step = s.step || (s.max - s.min <= 10 ? 0.1 : 1);
      const valText = `${Number(s.value).toFixed(step < 1 ? 1 : 0)} ${s.unit}`;
      this._drawCompactLabel(ctx, leftColX, cy + 25 * sensorScale, s.name, valText, s.pin, accent);

      this.hitBoxes.push({ id: s.instanceId, x: leftColX - 74, y: cy - 38, w: 148, h: 90 });
    });

    // 5. Realistic Physical Actuators / Motors (Right)
    actuators.forEach((a, idx) => {
      const total = actuators.length;
      const spacing = Math.min(118, (h - 56) / Math.max(1, total));
      const startY = h / 2 - ((total - 1) * spacing) / 2 - 6;
      const cy = startY + idx * spacing;
      const accent =
        a.badge === 'danger' ? '#f87171' :
        a.badge === 'warn' ? '#fbbf24' :
        a.badge === 'caution' ? '#38bdf8' : '#34d399';

      this._drawPhysicalActuator(ctx, a, rightColX, cy - 8, actScale);
      this._drawCompactLabel(ctx, rightColX, cy + 25 * actScale, a.name, a.pin.split(' ')[0], a.stateLabel, accent);

      this.hitBoxes.push({ id: a.instanceId, x: rightColX - 74, y: cy - 38, w: 148, h: 90 });
    });

    ctx.restore();
  }
}
