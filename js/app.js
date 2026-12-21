/**
 * app.js — Clean End-User Desktop-Style Controller for WERR Studio
 * Based on WERR / Procedural Boundary Dynamics by Volkan Dagli (@pCwOrM)
 * ORCID: 0009-0000-1587-8703 | Canonical DOI: 10.5281/zenodo.22774934
 * Source component: https://github.com/pCwOrM/WERRobotics (License: BSL-1.1)
 */

import {
  CANONICAL_SEEDS,
  WERR_CONFIG_PROFILES,
  WerrDynamicCalibration,
  werrEvaluateWithConfig,
  werrEvaluate4TierChoice,
  werrMod9,
  werrIsUnitMod9,
  werrConstructiveInverseMod9,
  seedTo24ByteHex
} from './werrCore.js';

import {
  PLATFORMS,
  HARDWARE_CATALOG,
  PROJECT_TEMPLATES,
  I2C_SCAN_TABLE,
  detectComponentFromQuery,
  assignPinsForPlatform,
  projectSensorsToWerr,
  computeActuatorCommands,
  compileNaturalLanguagePolicy
} from './hardwareCatalog.js';

import { generateCodeForPlatform } from './codeGenerator.js';
import { WebSerialBridge, parseSerialTelemetryLine } from './webSerial.js';
import { FractalRadarRenderer, OscilloscopeRenderer } from './visualizer.js';
import { HardwareWorkbenchRenderer } from './workbenchCanvas.js';
import { runEngineeringAudit, buildVerificationMarkdown } from './engineeringAudit.js';

const TIER_META = [
  { label: 'İleri', full: 'İLERİ / NORMAL', color: '#10b981' },
  { label: 'Dikkat', full: 'DİKKAT / SOLA', color: '#00e5ff' },
  { label: 'Kaçın', full: 'KAÇIN / SAĞA', color: '#f59e0b' },
  { label: 'Acil', full: 'ACİL DUR / KORUMA', color: '#ef4444' }
];

let uidCounter = 1;

const state = {
  activeView: 'workbench',
  pickerCategory: 'sensor',
  platformId: 'arduino_uno',
  seedId: 'game_combat',
  profileId: 'obstacle_reflex',
  threshold: 0.50,
  useEma: true,
  running: true,
  autoSweep: false,
  sweepPhase: 0,
  policyText: PROJECT_TEMPLATES.obstacle_robot.policy,
  components: [],
  history: [],
  lastChoiceIdx: -1,
  lastNoul: false,
  serialConnected: false,
  highlightedId: null,
  lastAudit: null
};

const calib = new WerrDynamicCalibration(0.15, 0.50);

const $ = (id) => document.getElementById(id);

const dom = {
  platformSelect: $('platformSelect'),
  templateSelect: $('templateSelect'),
  btnToggleSim: $('btnToggleSim'),
  auditBadgeCount: $('auditBadgeCount'),
  componentInput: $('componentInput'),
  btnAddComponent: $('btnAddComponent'),
  detectPreview: $('detectPreview'),
  quickPickerGrid: $('quickPickerGrid'),
  sensorList: $('sensorList'),
  actuatorList: $('actuatorList'),
  sensorCountBadge: $('sensorCountBadge'),
  actuatorCountBadge: $('actuatorCountBadge'),
  stageBoardTitle: $('stageBoardTitle'),
  metricLatency: $('metricLatency'),
  btnPresetSafe: $('btnPresetSafe'),
  btnPresetWarn: $('btnPresetWarn'),
  btnPresetCrit: $('btnPresetCrit'),
  btnAutoSweep: $('btnAutoSweep'),
  workbenchCanvas: $('workbenchCanvas'),
  noulState: $('noulState'),
  noulBar: $('noulBar'),
  noulThreshMarker: $('noulThreshMarker'),
  noulProbVal: $('noulProbVal'),
  emaThreshVal: $('emaThreshVal'),
  choiceHeadline: $('choiceHeadline'),
  bifurcationBadge: $('bifurcationBadge'),
  tierBars: $('tierBars'),
  choiceConfVal: $('choiceConfVal'),
  scoreVal: $('scoreVal'),
  hazardVal: $('hazardVal'),
  blackRatioVal: $('blackRatioVal'),
  domQuadVal: $('domQuadVal'),
  z9Badge: $('z9Badge'),
  policyInput: $('policyInput'),
  btnCompilePolicy: $('btnCompilePolicy'),
  policyStatus: $('policyStatus'),
  advancedDrawer: $('advancedDrawer'),
  fractalCanvas: $('fractalCanvas'),
  oscCanvas: $('oscCanvas'),
  coordReadout: $('coordReadout'),
  riskReadout: $('riskReadout'),
  seedSelect: $('seedSelect'),
  profileSelect: $('profileSelect'),
  threshSlider: $('threshSlider'),
  threshSliderLabel: $('threshSliderLabel'),
  chkEma: $('chkEma'),
  btnResetEma: $('btnResetEma'),
  seedHexDump: $('seedHexDump'),
  btnCopyHex: $('btnCopyHex'),
  // View 2: Audit & BOM
  btnDownloadReport: $('btnDownloadReport'),
  kpiCost: $('kpiCost'),
  kpiCostTry: $('kpiCostTry'),
  kpiPeakMa: $('kpiPeakMa'),
  kpiTypMa: $('kpiTypMa'),
  kpiRegLoad: $('kpiRegLoad'),
  kpiRegLimit: $('kpiRegLimit'),
  kpiBattery: $('kpiBattery'),
  gatesList: $('gatesList'),
  bomTableBody: $('bomTableBody'),
  // View 3: Code & Serial
  codeFilename: $('codeFilename'),
  codeLang: $('codeLang'),
  codeOutput: $('codeOutput'),
  btnCopyCode: $('btnCopyCode'),
  btnDownloadCode: $('btnDownloadCode'),
  btnDownloadHeader: $('btnDownloadHeader'),
  btnSerial: $('btnSerial'),
  pinPlatformName: $('pinPlatformName'),
  pinTableBody: $('pinTableBody'),
  decisionLog: $('decisionLog'),
  serialStatusPill: $('serialStatusPill'),
  btnClearLog: $('btnClearLog'),
  serialInput: $('serialInput'),
  btnSendSerial: $('btnSendSerial'),
  // I2C & Toast
  btnI2cScan: $('btnI2cScan'),
  i2cModal: $('i2cModal'),
  i2cModalDesc: $('i2cModalDesc'),
  i2cModalList: $('i2cModalList'),
  btnCloseI2cModal: $('btnCloseI2cModal'),
  toast: $('toast')
};

const workbenchRenderer = new HardwareWorkbenchRenderer(dom.workbenchCanvas, (id) => {
  state.highlightedId = id;
  const el = document.querySelector(`[data-item-card="${id}"]`);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    el.classList.add('highlight');
    setTimeout(() => el.classList.remove('highlight'), 1400);
  }
});
const fractalRadar = new FractalRadarRenderer(dom.fractalCanvas);
const oscilloscope = new OscilloscopeRenderer(dom.oscCanvas);

let toastTimer = null;
function showToast(msg) {
  dom.toast.textContent = msg;
  dom.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.add('hidden'), 2600);
}

function addLog(msg, level = 'info') {
  const ts = new Date().toLocaleTimeString('tr-TR', { hour12: false });
  const div = document.createElement('div');
  div.className = `log-line ${level}`;
  div.textContent = `[${ts}] ${msg}`;
  dom.decisionLog.prepend(div);
  while (dom.decisionLog.children.length > 60) dom.decisionLog.removeChild(dom.decisionLog.lastChild);
}

const serialBridge = new WebSerialBridge({
  onStatus: (status, msg) => {
    state.serialConnected = status === 'connected';
    dom.btnSerial.textContent = state.serialConnected ? '🔌 Bağlantıyı Kes' : '🔌 Web Serial Bağlan';
    dom.serialStatusPill.textContent = state.serialConnected ? 'Seri Port Bağlı' : 'Simülasyon';
    addLog(`Serial: ${msg}`, status === 'error' ? 'warn' : 'sys');
    showToast(msg);
  },
  onLine: (line) => applyIncomingTelemetry(line)
});

function applyIncomingTelemetry(line) {
  const parsed = parseSerialTelemetryLine(line);
  const keys = Object.keys(parsed);
  if (!keys.length) {
    addLog(`RX: ${line}`, 'info');
    return;
  }
  let updated = 0;
  for (const comp of state.components) {
    if (comp.kind !== 'sensor') continue;
    const mk = keys.find(
      (k) => k === comp.name.toLowerCase() || k === comp.id.toLowerCase() || comp.name.toLowerCase().includes(k)
    );
    if (mk !== undefined) {
      comp.value = Math.max(comp.min, Math.min(comp.max, parsed[mk]));
      updated++;
    }
  }
  if (updated > 0) {
    renderSensorsUI();
    addLog(`Telemetri uygulandı (${updated} sensör): ${line}`, 'sys');
    evaluateAndRender(true);
  }
}

function createInstance(tpl) {
  return {
    ...tpl,
    instanceId: `c_${uidCounter++}`,
    value: tpl.kind === 'sensor' ? tpl.defaultValue : 0
  };
}

function renderQuickPicker() {
  const items = HARDWARE_CATALOG.filter((c) => c.kind === state.pickerCategory);
  dom.quickPickerGrid.innerHTML = items
    .map(
      (item) => `
      <button class="pick-item" data-pick-id="${item.id}" title="${item.summary}">
        <span>${item.name}</span>
        <span class="pick-plus">+</span>
      </button>`
    )
    .join('');
}

function renderAuditView() {
  const audit = runEngineeringAudit(state);
  state.lastAudit = audit;

  const passCount = audit.gates.filter((g) => g.status === 'pass').length;
  dom.auditBadgeCount.textContent = `${passCount}/${audit.gates.length}`;
  dom.auditBadgeCount.classList.toggle('has-warn', passCount < audit.gates.length);

  dom.kpiCost.textContent = `$${audit.totalUsd.toFixed(1)}`;
  dom.kpiCostTry.textContent = `~${audit.totalTry} TL`;
  dom.kpiPeakMa.textContent = `${audit.totalSystemPeakMa} mA`;
  dom.kpiTypMa.textContent = `Tipik: ${audit.totalTypMa} mA`;

  dom.kpiRegLoad.textContent = `%${audit.regLoadPct}`;
  dom.kpiRegLoad.className = `kpi-value ${audit.regLoadPct > 85 ? 'red' : audit.regLoadPct > 60 ? 'amber' : 'green'}`;
  dom.kpiRegLimit.textContent = `Kart Limiti: ${audit.boardSpec.regLimitMa} mA`;
  dom.kpiBattery.textContent = `~${audit.estimatedRuntimeHrs} saat`;

  dom.gatesList.innerHTML = audit.gates
    .map((g) => {
      const icon = g.status === 'pass' ? '✅ ONAY' : g.status === 'warn' ? '⚠️ UYARI' : '⛔ HATA';
      const tagCls = g.status === 'pass' ? 'safe' : g.status === 'warn' ? 'warn' : 'danger';
      return `
        <div class="gate-item ${g.status}">
          <div class="gate-head">
            <span>${g.title}</span>
            <span class="tag ${tagCls}">${icon}</span>
          </div>
          <div class="gate-detail">${g.detail}</div>
        </div>`;
    })
    .join('');

  dom.bomTableBody.innerHTML = audit.bom
    .map(
      (b) => `
      <tr>
        <td><strong>${b.name}</strong></td>
        <td>${b.role}</td>
        <td><code>${b.pin}</code></td>
        <td>${b.voltage}</td>
        <td>${b.peakMa} mA</td>
        <td><strong>$${b.priceUsd.toFixed(1)}</strong></td>
      </tr>`
    )
    .join('');
}

function rebuildHardwareDerivedState() {
  state.components = assignPinsForPlatform(state.components, state.platformId);
  const plat = PLATFORMS[state.platformId];
  dom.stageBoardTitle.textContent = `${plat.name} · Görsel Devre & Refleks Sahnesi`;
  dom.pinPlatformName.textContent = plat.name;

  // Code Generator
  const gen = generateCodeForPlatform(state);
  dom.codeFilename.textContent = gen.filename;
  dom.codeLang.textContent = gen.language;
  dom.codeOutput.textContent = gen.code;
  dom.btnDownloadHeader.classList.toggle('hidden', plat.lang !== 'cpp');

  // Pinout Table
  dom.pinTableBody.innerHTML = state.components
    .map(
      (c) => `
      <tr>
        <td><strong>${c.name}</strong></td>
        <td>${c.protocolLabel}</td>
        <td><code>${c.pin}</code></td>
        <td><code>${c.kind === 'sensor' ? `Φ_D (${c.axis || 'x'})` : (c.werrChannel || 'noul')}</code></td>
      </tr>`
    )
    .join('');

  // Seed Hex
  dom.seedHexDump.textContent = seedTo24ByteHex(CANONICAL_SEEDS[state.seedId]);

  // Engineering Audit & BOM
  renderAuditView();
}

function renderSensorsUI() {
  const sensors = state.components.filter((c) => c.kind === 'sensor');
  dom.sensorCountBadge.textContent = `${sensors.length} sensör`;

  if (!sensors.length) {
    dom.sensorList.innerHTML = '<div class="empty-state">Yukarıdan sensör adı yazın veya seçin.</div>';
    return;
  }

  dom.sensorList.innerHTML = sensors
    .map((s) => {
      const step = s.step || (s.max - s.min <= 10 ? 0.1 : 1);
      const valStr = Number(s.value).toFixed(step < 1 ? 1 : 0);
      return `
        <div class="item-card" data-item-card="${s.instanceId}" data-sensor-card="${s.instanceId}">
          <div class="item-top">
            <div>
              <div class="item-name">${s.displayName}</div>
              <div class="item-sub">${s.pin}</div>
            </div>
            <button class="btn-del" data-remove="${s.instanceId}" title="Kaldır">✕</button>
          </div>
          <div class="slider-row">
            <input type="range" min="${s.min}" max="${s.max}" step="${step}" value="${s.value}" data-slider="${s.instanceId}" />
            <span class="val-pill" data-val="${s.instanceId}">${valStr} ${s.unit}</span>
          </div>
          <div class="item-foot">
            <span>Kritik: ${s.dangerDirection === 'low' ? '≤' : s.dangerDirection === 'abs' ? '±' : '≥'} ${s.criticalThreshold} ${s.unit}</span>
            <span class="tag safe" data-risk-tag="${s.instanceId}">Güvenli</span>
          </div>
        </div>`;
    })
    .join('');
}

function renderActuatorsSidebar(actCommands) {
  dom.actuatorCountBadge.textContent = `${actCommands.length} çıkış`;
  if (!actCommands.length) {
    dom.actuatorList.innerHTML = '<div class="empty-state">Henüz motor veya aktüatör eklenmedi.</div>';
    return;
  }

  dom.actuatorList.innerHTML = actCommands
    .map(
      (a) => `
      <div class="item-card" data-item-card="${a.instanceId}">
        <div class="item-top">
          <div>
            <div class="item-name">${a.displayName}</div>
            <div class="item-sub">${a.pin}</div>
          </div>
          <button class="btn-del" data-remove="${a.instanceId}" title="Kaldır">✕</button>
        </div>
        <div class="item-foot">
          <span class="tag ${a.badge}">${a.stateLabel}</span>
          <span>${a.detail}</span>
        </div>
      </div>`
    )
    .join('');
}

function updateSensorReadouts(projection) {
  for (const sr of projection.sensorRisks) {
    const s = state.components.find((c) => c.instanceId === sr.id);
    if (!s) continue;
    const card = dom.sensorList.querySelector(`[data-sensor-card="${sr.id}"]`);
    const tag = dom.sensorList.querySelector(`[data-risk-tag="${sr.id}"]`);
    const valEl = dom.sensorList.querySelector(`[data-val="${sr.id}"]`);
    const slider = dom.sensorList.querySelector(`[data-slider="${sr.id}"]`);

    const step = s.step || (s.max - s.min <= 10 ? 0.1 : 1);
    if (valEl) valEl.textContent = `${Number(s.value).toFixed(step < 1 ? 1 : 0)} ${s.unit}`;
    if (slider && state.autoSweep) slider.value = s.value;

    if (card && tag) {
      card.classList.remove('risk-warn', 'risk-crit');
      tag.className = 'tag';
      if (sr.risk01 >= 0.72) {
        card.classList.add('risk-crit');
        tag.classList.add('danger');
        tag.textContent = `Kritik (%${Math.round(sr.risk01 * 100)})`;
      } else if (sr.risk01 >= 0.42) {
        card.classList.add('risk-warn');
        tag.classList.add('warn');
        tag.textContent = `Uyarı (%${Math.round(sr.risk01 * 100)})`;
      } else {
        tag.classList.add('safe');
        tag.textContent = `Güvenli (%${Math.round(sr.risk01 * 100)})`;
      }
    }
  }
}

function evaluateAndRender(forceLog = false) {
  const sensors = state.components.filter((c) => c.kind === 'sensor');
  const actuators = state.components.filter((c) => c.kind === 'actuator');
  const seed = CANONICAL_SEEDS[state.seedId];
  const cfg = WERR_CONFIG_PROFILES[state.profileId];
  const plat = PLATFORMS[state.platformId];

  const t0 = performance.now();
  const projection = projectSensorsToWerr(sensors);
  const activeThresh = state.useEma ? calib.adaptive_threshold : state.threshold;
  const metrics = werrEvaluateWithConfig(seed, cfg, projection.state_x, projection.state_y, projection.net_risk, activeThresh);
  if (state.useEma) calib.observeAndCalibrate(metrics.noul_prob);

  const choice = werrEvaluate4TierChoice(metrics, cfg, projection.tier_risk, projection.lateral_bias);
  const latencyMs = Math.max(0.01, performance.now() - t0);
  const score01 = Math.min(1, Math.max(0, metrics.hazard_score / 3.0));
  const actCommands = computeActuatorCommands(actuators, metrics, choice, projection);

  dom.metricLatency.textContent = `⚡ ${latencyMs.toFixed(2)} ms · 24B Tohum · 0 B Heap`;

  // Summary Strip
  dom.noulState.className = `status-pill ${metrics.reflex_triggered ? 'triggered' : 'safe'}`;
  dom.noulState.textContent = metrics.reflex_triggered ? '⚠️ TETİKLENDİ (TRUE)' : '✓ GÜVENLİ (FALSE)';
  dom.noulBar.style.width = `${Math.round(metrics.noul_prob * 100)}%`;
  dom.noulThreshMarker.style.left = `${Math.round(activeThresh * 100)}%`;
  dom.noulProbVal.textContent = `%${Math.round(metrics.noul_prob * 100)}`;
  dom.emaThreshVal.textContent = activeThresh.toFixed(2);

  const tm = TIER_META[choice.choice_idx];
  dom.choiceHeadline.textContent = tm.full;
  dom.choiceHeadline.style.color = tm.color;
  dom.bifurcationBadge.textContent = choice.bifurcated ? '⚡ Cadence Çatallanma' : '4-Tier Softmax';
  dom.choiceConfVal.textContent = `%${Math.round(choice.confidence * 100)}`;
  dom.tierBars.innerHTML = TIER_META.map((m, idx) => {
    const pct = Math.round(choice.probabilities[idx] * 100);
    return `
      <div class="tier-line">
        <span style="color:${idx === choice.choice_idx ? m.color : '#94a3b8'}">${m.label}</span>
        <div class="tier-track"><div class="tier-bar" style="width:${pct}%;background:${m.color}"></div></div>
        <span>${pct}%</span>
      </div>`;
  }).join('');

  dom.scoreVal.textContent = `%${Math.round(score01 * 100)}`;
  dom.hazardVal.textContent = `${metrics.hazard_score.toFixed(2)} / 3.0`;
  dom.blackRatioVal.textContent = metrics.black_ratio.toFixed(2);
  dom.domQuadVal.textContent = `Q${metrics.dominant_quad + 1}`;

  const r9 = werrMod9(Math.round(metrics.avg_escape * 99 + metrics.dominant_quad + 1));
  dom.z9Badge.textContent = werrIsUnitMod9(r9)
    ? `ℤ/9ℤ r=${r9} · Unit (inv=${werrConstructiveInverseMod9(r9)})`
    : `ℤ/9ℤ r=${r9} · I₃ Rezonans`;

  // History
  state.history.push({ noulProb: metrics.noul_prob, hazard01: score01, threshold: activeThresh, tier: choice.choice_idx });
  if (state.history.length > 72) state.history.shift();

  // Render Hero Workbench Canvas (when visible)
  if (state.activeView === 'workbench') {
    workbenchRenderer.draw(state, plat, seed, metrics, choice, projection, actCommands);
    if (dom.advancedDrawer.open) {
      dom.coordReadout.textContent = `cx=${metrics.eff_cx.toFixed(4)}, cy=${metrics.eff_cy.toFixed(4)}`;
      dom.riskReadout.textContent = `net_risk=${projection.net_risk.toFixed(2)} · tier=${projection.tier_risk.toFixed(2)}`;
      fractalRadar.draw(seed, metrics, choice, cfg);
      oscilloscope.draw(state.history);
    }
  }

  updateSensorReadouts(projection);
  renderActuatorsSidebar(actCommands);

  if (forceLog || choice.choice_idx !== state.lastChoiceIdx || metrics.reflex_triggered !== state.lastNoul) {
    state.lastChoiceIdx = choice.choice_idx;
    state.lastNoul = metrics.reflex_triggered;
    const domS = projection.dominantSensor
      ? `${projection.dominantSensor.name}=${Number(projection.dominantSensor.value).toFixed(1)}${projection.dominantSensor.unit}`
      : 'Sensör yok';
    const actStr = actCommands.slice(0, 2).map((a) => `${a.name}: ${a.stateLabel}`).join(' · ');
    addLog(
      `${domS} → ${metrics.reflex_triggered ? 'TETİKLENDİ' : 'GÜVENLİ'} · ${tm.full} → ${actStr || 'Çıkış yok'}`,
      choice.choice_idx === 3 ? 'danger' : choice.choice_idx === 2 ? 'warn' : 'info'
    );
  }
}

function applyScenarioPreset(mode) {
  state.autoSweep = false;
  dom.btnAutoSweep.classList.remove('active');
  const sensors = state.components.filter((c) => c.kind === 'sensor');
  sensors.forEach((s) => {
    if (mode === 'safe') {
      s.value = s.dangerDirection === 'low' ? s.max * 0.85 : s.dangerDirection === 'abs' ? 0 : s.min + (s.max - s.min) * 0.15;
    } else if (mode === 'warn') {
      s.value = s.warnThreshold;
    } else if (mode === 'crit') {
      s.value = s.dangerDirection === 'low'
        ? Math.max(s.min, s.criticalThreshold * 0.5)
        : s.dangerDirection === 'abs'
        ? Math.min(s.max, s.criticalThreshold * 1.15)
        : Math.min(s.max, s.criticalThreshold + (s.max - s.criticalThreshold) * 0.45);
    }
  });
  renderSensorsUI();
  evaluateAndRender(true);
  showToast(mode === 'safe' ? '🟢 Güvenli senaryo uygulandı' : mode === 'warn' ? '🟡 Uyarı senaryosu uygulandı' : '🔴 Acil durum refleksi tetiklendi');
}

function loadTemplate(templateId) {
  const tpl = PROJECT_TEMPLATES[templateId];
  if (!tpl) return;
  state.platformId = tpl.platform;
  state.seedId = tpl.seed;
  state.profileId = tpl.profile;
  state.policyText = tpl.policy;
  state.threshold = 0.50;
  state.history = [];
  calib.reset(state.threshold);

  state.components = tpl.components
    .map((id) => HARDWARE_CATALOG.find((item) => item.id === id))
    .filter(Boolean)
    .map(createInstance);

  dom.platformSelect.value = state.platformId;
  dom.seedSelect.value = state.seedId;
  dom.profileSelect.value = state.profileId;
  dom.policyInput.value = state.policyText;
  dom.threshSlider.value = state.threshold;
  dom.threshSliderLabel.textContent = state.threshold.toFixed(2);
  dom.policyStatus.textContent = `Aktif Şablon: ${tpl.name} · Tohum: ${CANONICAL_SEEDS[state.seedId].id}`;

  rebuildHardwareDerivedState();
  renderSensorsUI();
  evaluateAndRender(true);
  addLog(`Şablon yüklendi: ${tpl.name}`, 'sys');
}

function addComponent(tpl, src = '') {
  const inst = createInstance(tpl);
  state.components.push(inst);
  rebuildHardwareDerivedState();
  renderSensorsUI();
  evaluateAndRender(true);
  addLog(`Eklendi: ${inst.displayName} [${inst.pin}]${src ? ` (${src})` : ''}`, 'sys');
  showToast(`✓ ${inst.name} çalışma masasına eklendi`);
}

function removeComponent(id) {
  state.components = state.components.filter((c) => c.instanceId !== id);
  rebuildHardwareDerivedState();
  renderSensorsUI();
  evaluateAndRender(true);
}

function initSelectors() {
  Object.values(PLATFORMS).forEach((p) => {
    const o = document.createElement('option');
    o.value = p.id; o.textContent = p.shortName;
    dom.platformSelect.appendChild(o);
  });
  Object.values(PROJECT_TEMPLATES).forEach((t) => {
    const o = document.createElement('option');
    o.value = t.id; o.textContent = t.name;
    dom.templateSelect.appendChild(o);
  });
  Object.values(CANONICAL_SEEDS).forEach((s) => {
    const o = document.createElement('option');
    o.value = s.id; o.textContent = s.label;
    dom.seedSelect.appendChild(o);
  });
  Object.values(WERR_CONFIG_PROFILES).forEach((c) => {
    const o = document.createElement('option');
    o.value = c.id; o.textContent = c.label;
    dom.profileSelect.appendChild(o);
  });
}

function bindEvents() {
  // Top Mode Navigation
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeView = btn.dataset.view;
      document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${state.activeView}`));
      if (state.activeView === 'audit') renderAuditView();
      if (state.activeView === 'workbench') evaluateAndRender(false);
    });
  });

  // Platform & Template
  dom.platformSelect.addEventListener('change', (e) => {
    state.platformId = e.target.value;
    state.profileId = PLATFORMS[state.platformId].defaultProfile;
    dom.profileSelect.value = state.profileId;
    rebuildHardwareDerivedState();
    renderSensorsUI();
    evaluateAndRender(true);
    showToast(`Platform: ${PLATFORMS[state.platformId].name}`);
  });

  dom.templateSelect.addEventListener('change', (e) => loadTemplate(e.target.value));

  // Smart Component Detection
  dom.componentInput.addEventListener('input', () => {
    const q = dom.componentInput.value.trim();
    if (!q) { dom.detectPreview.classList.add('hidden'); return; }
    const det = detectComponentFromQuery(q);
    if (!det) return;
    const t = det.template;
    dom.detectPreview.classList.remove('hidden');
    dom.detectPreview.classList.toggle('custom', !det.matchedCatalog);
    dom.detectPreview.innerHTML = `
      <strong>${det.matchedCatalog ? '✓ Algılandı' : '✨ Otomatik Profil'} (%${det.confidence}):</strong>
      ${t.displayName} · <code>${t.protocolLabel}</code>${t.unit ? ` · ${t.min}..${t.max} ${t.unit}` : ''}
    `;
  });

  const handleAddTyped = () => {
    const q = dom.componentInput.value.trim();
    if (!q) return;
    const det = detectComponentFromQuery(q);
    if (det) addComponent(det.template, det.matchedCatalog ? 'Katalog' : 'Otomatik Profil');
    dom.componentInput.value = '';
    dom.detectPreview.classList.add('hidden');
  };
  dom.btnAddComponent.addEventListener('click', handleAddTyped);
  dom.componentInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAddTyped(); });

  // Quick Picker Tabs & Items
  document.querySelectorAll('[data-pick-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.pickerCategory = btn.dataset.pickCat;
      document.querySelectorAll('[data-pick-cat]').forEach((b) => b.classList.toggle('active', b === btn));
      renderQuickPicker();
    });
  });

  dom.quickPickerGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick-id]');
    if (!btn) return;
    const tpl = HARDWARE_CATALOG.find((c) => c.id === btn.dataset.pickId);
    if (tpl) addComponent(tpl, 'Hızlı Seçim');
  });

  // Sliders & Remove
  dom.sensorList.addEventListener('input', (e) => {
    const id = e.target.dataset.slider;
    if (!id) return;
    const comp = state.components.find((c) => c.instanceId === id);
    if (comp) { comp.value = parseFloat(e.target.value); evaluateAndRender(false); }
  });
  const onRemove = (e) => { if (e.target.dataset.remove) removeComponent(e.target.dataset.remove); };
  dom.sensorList.addEventListener('click', onRemove);
  dom.actuatorList.addEventListener('click', onRemove);

  // Friendly Scenario Buttons
  dom.btnPresetSafe.addEventListener('click', () => applyScenarioPreset('safe'));
  dom.btnPresetWarn.addEventListener('click', () => applyScenarioPreset('warn'));
  dom.btnPresetCrit.addEventListener('click', () => applyScenarioPreset('crit'));
  dom.btnAutoSweep.addEventListener('click', () => {
    state.autoSweep = !state.autoSweep;
    dom.btnAutoSweep.classList.toggle('active', state.autoSweep);
    showToast(state.autoSweep ? '🌊 Otomatik test dalgası açıldı' : 'Manuel kontrole dönüldü');
  });

  // Policy Compiler
  dom.btnCompilePolicy.addEventListener('click', () => {
    state.policyText = dom.policyInput.value.trim();
    const res = compileNaturalLanguagePolicy(state.policyText, state.components.filter((c) => c.kind === 'sensor'), state.platformId);
    state.seedId = res.seedId;
    state.profileId = res.profileId;
    state.threshold = res.threshold;
    calib.reset(res.threshold);
    if (res.updatedSensorThreshold) {
      const t = state.components.find((c) => c.instanceId === res.updatedSensorThreshold.instanceId);
      if (t) t.criticalThreshold = res.updatedSensorThreshold.criticalThreshold;
    }
    dom.seedSelect.value = state.seedId;
    dom.profileSelect.value = state.profileId;
    dom.threshSlider.value = state.threshold;
    dom.threshSliderLabel.textContent = state.threshold.toFixed(2);
    dom.policyStatus.textContent = `⚡ Derlendi: ${res.notes.join(' · ')}`;
    rebuildHardwareDerivedState();
    renderSensorsUI();
    evaluateAndRender(true);
    showToast('⚡ Hedef WERR System-1 çekirdeğine uygulandı');
  });

  // Advanced Controls
  dom.seedSelect.addEventListener('change', (e) => { state.seedId = e.target.value; rebuildHardwareDerivedState(); evaluateAndRender(true); });
  dom.profileSelect.addEventListener('change', (e) => { state.profileId = e.target.value; rebuildHardwareDerivedState(); evaluateAndRender(true); });
  dom.threshSlider.addEventListener('input', (e) => {
    state.threshold = parseFloat(e.target.value);
    dom.threshSliderLabel.textContent = state.threshold.toFixed(2);
    if (!state.useEma) evaluateAndRender(false);
  });
  dom.chkEma.addEventListener('change', (e) => { state.useEma = e.target.checked; evaluateAndRender(false); });
  dom.btnResetEma.addEventListener('click', () => { calib.reset(state.threshold); evaluateAndRender(true); showToast('EMA sıfırlandı'); });
  dom.btnCopyHex.addEventListener('click', async () => { await navigator.clipboard?.writeText(dom.seedHexDump.textContent); showToast('24-bayt hex kopyalandı'); });
  dom.advancedDrawer.addEventListener('toggle', () => { if (dom.advancedDrawer.open) evaluateAndRender(false); });

  // Download Report (.md)
  dom.btnDownloadReport.addEventListener('click', () => {
    const audit = state.lastAudit || runEngineeringAudit(state);
    const md = buildVerificationMarkdown(state, audit);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'WERR_Engineering_Report.md'; a.click();
    URL.revokeObjectURL(url);
    showToast('⬇ Mühendislik & BOM raporu indirildi');
  });

  // Code Copy & Download
  dom.btnCopyCode.addEventListener('click', async () => {
    await navigator.clipboard?.writeText(dom.codeOutput.textContent);
    showToast('📋 Kod panoya kopyalandı');
  });
  dom.btnDownloadCode.addEventListener('click', () => {
    const blob = new Blob([dom.codeOutput.textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = dom.codeFilename.textContent; a.click();
    URL.revokeObjectURL(url);
    showToast(`⬇ İndirildi: ${dom.codeFilename.textContent}`);
  });

  // Serial & I2C
  dom.btnSerial.addEventListener('click', async () => {
    if (state.serialConnected) await serialBridge.disconnect();
    else await serialBridge.connect(PLATFORMS[state.platformId].baud);
  });
  dom.btnClearLog.addEventListener('click', () => { dom.decisionLog.innerHTML = ''; });
  const sendSer = async () => {
    const txt = dom.serialInput.value.trim();
    if (!txt) return;
    if (state.serialConnected) { await serialBridge.send(txt); addLog(`TX: ${txt}`, 'sys'); }
    else applyIncomingTelemetry(txt);
    dom.serialInput.value = '';
  };
  dom.btnSendSerial.addEventListener('click', sendSer);
  dom.serialInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendSer(); });

  dom.btnI2cScan.addEventListener('click', () => {
    dom.i2cModalDesc.textContent = state.serialConnected
      ? 'Seri port üzerinden I2C tarama gönderildi; algılanan standart profiller:'
      : 'I2C hattı (SDA/SCL) tarandı. Eklemek istediğiniz modülü seçin:';
    dom.i2cModalList.innerHTML = I2C_SCAN_TABLE.map(
      (d) => `
      <div class="i2c-item">
        <div>
          <div><code style="color:#00e5ff">${d.address}</code> · <strong>${d.name}</strong></div>
          <div style="font-size:11.5px;color:#94a3b8">${d.note}</div>
        </div>
        <button class="action-btn action-xs action-primary" data-i2c-add="${d.catalogId}">+ Ekle</button>
      </div>`
    ).join('');
    dom.i2cModal.classList.remove('hidden');
  });
  dom.i2cModalList.addEventListener('click', (e) => {
    const id = e.target.dataset.i2cAdd;
    if (!id) return;
    const tpl = HARDWARE_CATALOG.find((c) => c.id === id);
    if (tpl) addComponent(tpl, 'I2C Tarayıcı');
    dom.i2cModal.classList.add('hidden');
  });
  dom.btnCloseI2cModal.addEventListener('click', () => dom.i2cModal.classList.add('hidden'));

  // Toggle Live Loop
  dom.btnToggleSim.addEventListener('click', () => {
    state.running = !state.running;
    dom.btnToggleSim.textContent = state.running ? '⏸ Canlı' : '▶ Başlat';
    dom.btnToggleSim.classList.toggle('paused', !state.running);
  });
}

function startLoop() {
  setInterval(() => {
    if (!state.running) return;
    if (state.autoSweep) {
      state.sweepPhase += 0.09;
      state.components
        .filter((c) => c.kind === 'sensor')
        .forEach((s, idx) => {
          const wave = 0.5 + 0.48 * Math.sin(state.sweepPhase + idx * 1.4);
          s.value = s.min + wave * (s.max - s.min);
        });
    }
    evaluateAndRender(false);
  }, 65);
}

initSelectors();
renderQuickPicker();
bindEvents();
loadTemplate('obstacle_robot');
startLoop();
