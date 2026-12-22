/**
 * visualizer.js
 * High-DPI HTML5 Canvas renderers for:
 * 1. Complex Quadratic Boundary (∂M) 3-Point Tripod Reflex Radar
 * 2. Real-Time WERR Reflex Oscilloscope (noul_prob, hazard_score, EMA threshold)
 */

export class FractalRadarRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cachedKey = '';
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = 140;
    this.offscreen.height = 140;
  }

  _renderFractalBackdrop(cx, cy, zoom, maxIter) {
    const key = `${cx.toFixed(5)}_${cy.toFixed(5)}_${zoom.toFixed(2)}_${maxIter}`;
    if (key === this.cachedKey) return;
    this.cachedKey = key;

    const w = this.offscreen.width;
    const h = this.offscreen.height;
    const ctx = this.offscreen.getContext('2d');
    const img = ctx.createImageData(w, h);
    const data = img.data;

    const scale = 1.6 / Math.max(1e-5, zoom);
    const iterCap = Math.max(24, Math.min(48, maxIter + 12));

    for (let py = 0; py < h; py++) {
      const ci = (cy - scale) + (2 * scale * py) / (h - 1);
      for (let px = 0; px < w; px++) {
        const cr = (cx - scale) + (2 * scale * px) / (w - 1);
        let zr = 0;
        let zi = 0;
        let i = 0;
        while (i < iterCap) {
          const zr2 = zr * zr;
          const zi2 = zi * zi;
          if (zr2 + zi2 > 4.0) break;
          zi = 2 * zr * zi + ci;
          zr = zr2 - zi2 + cr;
          i++;
        }

        const idx = (py * w + px) * 4;
        if (i === iterCap) {
          // Interior stability (deep obsidian-indigo)
          data[idx] = 8;
          data[idx + 1] = 13;
          data[idx + 2] = 28;
          data[idx + 3] = 255;
        } else {
          // Smooth boundary glow (cyan -> violet -> amber cusp)
          const t = i / iterCap;
          data[idx] = Math.round(14 + 220 * Math.pow(t, 1.8));
          data[idx + 1] = Math.round(40 + 195 * Math.sin(t * Math.PI));
          data[idx + 2] = Math.round(95 + 160 * Math.pow(1 - t * 0.4, 0.8));
          data[idx + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  draw(seed, metrics, choice, cfg) {
    const canvas = this.canvas;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(180, Math.floor(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Render Complex Quadratic Boundary (∂M) polynomial escape patch centered at seed
    this._renderFractalBackdrop(seed.cx, seed.cy, seed.zoom, cfg.max_iter);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.offscreen, 0, 0, w, h);

    // Subtle vignette
    const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.15, w / 2, h / 2, w * 0.7);
    grad.addColorStop(0, 'rgba(6, 10, 20, 0.0)');
    grad.addColorStop(1, 'rgba(6, 10, 20, 0.55)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Quadrant divider lines & live Q1..Q4 badges
    const viewScale = 1.6 / Math.max(1e-5, seed.zoom);
    const dxNorm = (metrics.eff_cx - seed.cx) / viewScale;
    const dyNorm = (metrics.eff_cy - seed.cy) / viewScale;
    const cxPx = Math.max(24, Math.min(w - 24, w / 2 + dxNorm * (w / 2)));
    const cyPx = Math.max(24, Math.min(h - 24, h / 2 + dyNorm * (h / 2)));

    ctx.strokeStyle = 'rgba(0, 229, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cxPx, 0);
    ctx.lineTo(cxPx, h);
    ctx.moveTo(0, cyPx);
    ctx.lineTo(w, cyPx);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. 3-Point Multi-Scale Tripod rings {0.60x, 1.00x, 1.60x}
    const tierColors = ['#10b981', '#38bdf8', '#f59e0b', '#ef4444'];
    const activeColor = tierColors[choice.choice_idx] || '#00e5ff';

    const ringRadii = [w * 0.12, w * 0.22, w * 0.34];
    const ringLabels = ['1.60x', '1.00x', '0.60x'];
    const labelAngles = [-Math.PI / 3, 0, Math.PI / 3];
    ringRadii.forEach((rad, idx) => {
      ctx.beginPath();
      ctx.arc(cxPx, cyPx, rad, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 1 ? activeColor : 'rgba(148, 163, 184, 0.38)';
      ctx.lineWidth = idx === 1 ? 1.8 : 1;
      ctx.stroke();

      const ang = labelAngles[idx];
      const lx = Math.max(8, Math.min(w - 34, cxPx + Math.cos(ang) * (rad + 4)));
      const ly = Math.max(28, Math.min(h - 20, cyPx + Math.sin(ang) * (rad + 4)));
      ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(ringLabels[idx], lx, ly);
    });

    // 4. Target crosshair
    ctx.beginPath();
    ctx.arc(cxPx, cyPx, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = activeColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // 5. Quadrant energy labels
    const qLabels = [
      { label: 'Q1', x: 10, y: 18, val: metrics.quad_ratios[0] },
      { label: 'Q2', x: w - 68, y: 18, val: metrics.quad_ratios[1] },
      { label: 'Q3', x: 10, y: h - 10, val: metrics.quad_ratios[2] },
      { label: 'Q4', x: w - 68, y: h - 10, val: metrics.quad_ratios[3] }
    ];
    ctx.font = '600 11px ui-monospace, monospace';
    qLabels.forEach((q, idx) => {
      const isDom = idx === metrics.dominant_quad;
      ctx.fillStyle = isDom ? 'rgba(0, 229, 255, 0.95)' : 'rgba(203, 213, 225, 0.72)';
      ctx.fillText(`${q.label}: ${(q.val * 100).toFixed(0)}%`, q.x, q.y);
    });

    ctx.restore();
  }
}

export class OscilloscopeRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(history) {
    const canvas = this.canvas;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(140, Math.floor(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (h - 22) * (i / 4) + 6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (!history.length) {
      ctx.restore();
      return;
    }

    const plotH = h - 26;
    const stepX = w / Math.max(1, history.length - 1);

    // Tier timeline strip at bottom
    const tierColors = ['#10b981', '#38bdf8', '#f59e0b', '#ef4444'];
    history.forEach((pt, i) => {
      ctx.fillStyle = tierColors[pt.tier] || '#10b981';
      ctx.fillRect(i * stepX, h - 10, Math.ceil(stepX) + 1, 6);
    });

    // Helper for polyline
    const drawSeries = (getter, color, dashed = false, lineW = 2) => {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.setLineDash(dashed ? [5, 4] : []);
      history.forEach((pt, i) => {
        const x = i * stepX;
        const y = 8 + (1 - Math.max(0, Math.min(1, getter(pt)))) * (plotH - 8);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    };

    // EMA threshold line
    drawSeries((p) => p.threshold, 'rgba(168, 85, 247, 0.85)', true, 1.5);
    // Hazard score / 3
    drawSeries((p) => p.hazard01, '#f59e0b', false, 1.8);
    // Noul probability
    drawSeries((p) => p.noulProb, '#00e5ff', false, 2.2);

    // Legend
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillStyle = '#00e5ff';
    ctx.fillText('● noul_prob', 8, 15);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('● hazard', 86, 15);
    ctx.fillStyle = '#c084fc';
    ctx.fillText('--- EMA eşik', 148, 15);

    ctx.restore();
  }
}
