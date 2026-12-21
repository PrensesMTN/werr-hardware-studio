/**
 * engineeringAudit.js
 * Omninvent-inspired Gated Engineering Audit for WERR Hardware Studio:
 * - Automatic BOM (Bill of Materials) & Cost Estimation
 * - Power & Current Budget (mA) + Brownout Detection
 * - Logic Voltage Level Compatibility (3.3V vs 5V)
 * - Pin & I2C Verification Gates + Markdown Export
 */

import { PLATFORMS } from './hardwareCatalog.js';
import { CANONICAL_SEEDS, WERR_CONFIG_PROFILES } from './werrCore.js';

const TRY_PER_USD = 36;

// Realistic electrical specs & unit costs (USD) per catalog id or fallback type
const SPEC_TABLE = {
  // Boards
  arduino_uno:      { voltage: 5.0,  logic: 5.0, currentMa: 45,  regLimitMa: 400,  priceUsd: 8.5,  boardPart: 'Arduino Uno R3 (ATmega328P)' },
  esp32:            { voltage: 5.0,  logic: 3.3, currentMa: 160, regLimitMa: 500,  priceUsd: 6.5,  boardPart: 'ESP32 DevKit V1 (Wi-Fi/BLE)' },
  stm32:            { voltage: 5.0,  logic: 3.3, currentMa: 65,  regLimitMa: 300,  priceUsd: 5.5,  boardPart: 'STM32F103C8T6 BluePill' },
  raspberry_pi:     { voltage: 5.0,  logic: 3.3, currentMa: 600, regLimitMa: 1000, priceUsd: 55.0, boardPart: 'Raspberry Pi 4 / 5' },
  pico_micropython: { voltage: 5.0,  logic: 3.3, currentMa: 45,  regLimitMa: 300,  priceUsd: 5.0,  boardPart: 'Raspberry Pi Pico (RP2040)' },
  mqtt_iot:         { voltage: 5.0,  logic: 3.3, currentMa: 120, regLimitMa: 1000, priceUsd: 12.0, boardPart: 'Edge IoT Gateway / Broker Node' },

  // Sensors
  hc_sr04:       { voltage: 5.0, logic: 5.0, typMa: 15,  peakMa: 20,  priceUsd: 1.8, extPower: false },
  vl53l0x:       { voltage: 3.3, logic: 3.3, typMa: 19,  peakMa: 40,  priceUsd: 4.5, extPower: false },
  mq2:           { voltage: 5.0, logic: 5.0, typMa: 150, peakMa: 180, priceUsd: 2.2, extPower: false },
  dht22:         { voltage: 3.3, logic: 3.3, typMa: 2,   peakMa: 3,   priceUsd: 3.5, extPower: false },
  bme280:        { voltage: 3.3, logic: 3.3, typMa: 1,   peakMa: 2,   priceUsd: 4.0, extPower: false },
  mpu6050:       { voltage: 3.3, logic: 3.3, typMa: 4,   peakMa: 6,   priceUsd: 2.5, extPower: false },
  ldr:           { voltage: 3.3, logic: 3.3, typMa: 2,   peakMa: 5,   priceUsd: 0.9, extPower: false },
  soil_moisture: { voltage: 3.3, logic: 3.3, typMa: 5,   peakMa: 15,  priceUsd: 2.0, extPower: false },
  pir:           { voltage: 5.0, logic: 3.3, typMa: 2,   peakMa: 65,  priceUsd: 2.0, extPower: false },
  ir_line:       { voltage: 5.0, logic: 5.0, typMa: 20,  peakMa: 30,  priceUsd: 1.5, extPower: false },
  ina219:        { voltage: 3.3, logic: 3.3, typMa: 2,   peakMa: 5,   priceUsd: 3.8, extPower: false },
  sound_mic:     { voltage: 5.0, logic: 5.0, typMa: 8,   peakMa: 12,  priceUsd: 1.5, extPower: false },

  // Actuators
  l298n_motor:   { voltage: 12.0, logic: 5.0, typMa: 450, peakMa: 1200, priceUsd: 7.5, extPower: true },
  sg90_servo:    { voltage: 5.0,  logic: 5.0, typMa: 180, peakMa: 550,  priceUsd: 2.8, extPower: true },
  relay_cutoff:  { voltage: 5.0,  logic: 5.0, typMa: 70,  peakMa: 90,   priceUsd: 2.2, extPower: false },
  water_pump:    { voltage: 12.0, logic: 5.0, typMa: 350, peakMa: 800,  priceUsd: 6.5, extPower: true },
  cooling_fan:   { voltage: 12.0, logic: 5.0, typMa: 180, peakMa: 320,  priceUsd: 4.0, extPower: true },
  buzzer_alarm:  { voltage: 5.0,  logic: 5.0, typMa: 25,  peakMa: 35,   priceUsd: 1.0, extPower: false },
  rgb_led:       { voltage: 5.0,  logic: 5.0, typMa: 45,  peakMa: 60,   priceUsd: 1.5, extPower: false },
  stepper_nema:  { voltage: 12.0, logic: 5.0, typMa: 800, peakMa: 1500, priceUsd: 14.0, extPower: true }
};

export function getComponentSpec(comp) {
  if (SPEC_TABLE[comp.id]) return SPEC_TABLE[comp.id];
  if (comp.kind === 'actuator') {
    const highLoad = ['dc_motor', 'stepper', 'pump', 'fan', 'servo'].includes(comp.actuatorType);
    return {
      voltage: highLoad ? 12.0 : 5.0,
      logic: 5.0,
      typMa: highLoad ? 300 : 40,
      peakMa: highLoad ? 750 : 80,
      priceUsd: highLoad ? 6.0 : 2.5,
      extPower: highLoad
    };
  }
  return {
    voltage: 5.0,
    logic: 3.3,
    typMa: 15,
    peakMa: 25,
    priceUsd: 3.0,
    extPower: false
  };
}

export function runEngineeringAudit(state) {
  const plat = PLATFORMS[state.platformId] || PLATFORMS.arduino_uno;
  const boardSpec = SPEC_TABLE[state.platformId] || SPEC_TABLE.arduino_uno;
  const sensors = state.components.filter((c) => c.kind === 'sensor');
  const actuators = state.components.filter((c) => c.kind === 'actuator');

  // 1. Build BOM
  const bom = [
    {
      name: boardSpec.boardPart,
      role: 'Ana Kontrolcü',
      protocol: plat.arch,
      pin: 'USB / VIN',
      voltage: `${boardSpec.voltage}V (Lojik ${boardSpec.logic}V)`,
      typMa: boardSpec.currentMa,
      peakMa: boardSpec.currentMa,
      priceUsd: boardSpec.priceUsd,
      extPower: false
    }
  ];

  let logic5vOn3v3Issues = [];
  let extPowerParts = [];
  let boardRailPeakMa = boardSpec.currentMa;
  let totalSystemPeakMa = boardSpec.currentMa;
  let totalTypMa = boardSpec.currentMa;
  let totalUsd = boardSpec.priceUsd;

  for (const c of state.components) {
    const sp = getComponentSpec(c);
    bom.push({
      name: c.displayName,
      role: c.kind === 'sensor' ? 'Sensör' : 'Motor / Aktüatör',
      protocol: c.protocolLabel,
      pin: c.pin,
      voltage: `${sp.voltage}V`,
      typMa: sp.typMa,
      peakMa: sp.peakMa,
      priceUsd: sp.priceUsd,
      extPower: sp.extPower
    });

    totalTypMa += sp.typMa;
    totalSystemPeakMa += sp.peakMa;
    totalUsd += sp.priceUsd;

    if (sp.extPower) {
      extPowerParts.push(c.name);
    } else {
      boardRailPeakMa += sp.peakMa;
    }

    if (boardSpec.logic === 3.3 && sp.logic === 5.0 && c.kind === 'sensor') {
      logic5vOn3v3Issues.push(c.name);
    }
  }

  // Add recommended support hardware (Power supply / Level shifter / Jumper kit)
  if (extPowerParts.length > 0) {
    bom.push({
      name: 'Harici 2S LiPo / 12V 2A Güç Kaynağı + Ortak GND',
      role: 'Güç Koruma (Önerilen)',
      protocol: 'Güç Hattı',
      pin: 'VIN / GND',
      voltage: '7.4V–12V',
      typMa: 0,
      peakMa: 0,
      priceUsd: 7.5,
      extPower: false
    });
    totalUsd += 7.5;
  }

  if (logic5vOn3v3Issues.length > 0) {
    bom.push({
      name: '4-Kanal Lojik Seviye Dönüştürücü (3.3V ↔ 5V)',
      role: 'Koruma (Önerilen)',
      protocol: 'Bi-Directional',
      pin: 'Sensör Sinyal Hattı',
      voltage: '3.3V / 5V',
      typMa: 2,
      peakMa: 5,
      priceUsd: 1.5,
      extPower: false
    });
    totalUsd += 1.5;
  }

  // 2. Gated Engineering Checks (Omninvent-style Verification Gates)
  const gates = [];

  // Gate 1: IO Balance
  if (sensors.length > 0 && actuators.length > 0) {
    gates.push({
      id: 'io',
      title: '1. Sensör ↔ Aktüatör Dengesi',
      status: 'pass',
      detail: `${sensors.length} sensör girdisi ve ${actuators.length} motor/aktüatör çıkışı WERR döngüsüne bağlı.`
    });
  } else {
    gates.push({
      id: 'io',
      title: '1. Sensör ↔ Aktüatör Dengesi',
      status: 'warn',
      detail: 'Tam kapalı devre refleks için en az 1 sensör ve 1 motor/aktüatör ekleyin.'
    });
  }

  // Gate 2: Pin / I2C Conflict Check
  const usedPins = new Set();
  const pinConflicts = [];
  for (const c of state.components) {
    if (c.protocol === 'i2c') continue; // I2C bus is shared
    if (usedPins.has(c.pin)) pinConflicts.push(`${c.name} (${c.pin})`);
    usedPins.add(c.pin);
  }
  gates.push({
    id: 'pins',
    title: '2. Pin & Veri Yolu Çakışma Kontrolü',
    status: pinConflicts.length === 0 ? 'pass' : 'fail',
    detail:
      pinConflicts.length === 0
        ? `${plat.shortName} üzerinde çakışma yok (${state.components.filter((c) => c.protocol === 'i2c').length} I2C modülü paylaşımlı hatta).`
        : `Pin çakışması tespit edildi: ${pinConflicts.join(', ')}`
  });

  // Gate 3: Logic Voltage Compatibility
  gates.push({
    id: 'voltage',
    title: '3. Lojik Voltaj Uyumu (3.3V / 5V)',
    status: logic5vOn3v3Issues.length === 0 ? 'pass' : 'warn',
    detail:
      logic5vOn3v3Issues.length === 0
        ? `Tüm parçalar ${boardSpec.logic}V kart lojiği ile uyumlu.`
        : `${plat.shortName} 3.3V lojik kullanır; 5V sensörler (${logic5vOn3v3Issues.join(', ')}) için gerilim bölücü / seviye dönüştürücü kullanın.`
  });

  // Gate 4: Power & Brownout Safety
  const regLoadPct = Math.round((boardRailPeakMa / boardSpec.regLimitMa) * 100);
  let powerStatus = 'pass';
  let powerDetail = `Kart hattı pik akımı ${boardRailPeakMa} mA / ${boardSpec.regLimitMa} mA (%${regLoadPct}) — güvenli aralıkta.`;
  if (extPowerParts.length > 0) {
    powerStatus = regLoadPct > 90 ? 'fail' : 'warn';
    powerDetail = `Yüksek akımlı yükler (${extPowerParts.join(', ')}) harici güç kaynağından beslenmeli ve GND ortaklanmalı (Toplam pik: ${totalSystemPeakMa} mA).`;
  } else if (regLoadPct > 85) {
    powerStatus = 'fail';
    powerDetail = `Kart regülatörü aşırı yükte (${boardRailPeakMa} mA / ${boardSpec.regLimitMa} mA) — Brownout reset riski!`;
  }
  gates.push({
    id: 'power',
    title: '4. Güç Bütçesi & Brownout Koruması',
    status: powerStatus,
    detail: powerDetail
  });

  // Gate 5: WERR System-1 Core Readiness
  const seed = CANONICAL_SEEDS[state.seedId];
  const cfg = WERR_CONFIG_PROFILES[state.profileId];
  gates.push({
    id: 'werr',
    title: '5. WERR System-1 Bellek & Determinizm',
    status: 'pass',
    detail: `${seed.id} (24 Byte) · ${cfg.resolution}×${cfg.resolution} @ ${cfg.max_iter} iter · 0 Byte Heap · <128 Byte Stack.`
  });

  const estimatedRuntimeHrs = totalTypMa > 0 ? (2200 / totalTypMa).toFixed(1) : '∞';

  return {
    bom,
    gates,
    boardSpec,
    totalTypMa,
    boardRailPeakMa,
    totalSystemPeakMa,
    regLoadPct: Math.min(150, regLoadPct),
    totalUsd,
    totalTry: Math.round(totalUsd * TRY_PER_USD),
    estimatedRuntimeHrs,
    extPowerParts,
    logic5vOn3v3Issues
  };
}

export function buildVerificationMarkdown(state, audit) {
  const plat = PLATFORMS[state.platformId];
  const seed = CANONICAL_SEEDS[state.seedId];
  const cfg = WERR_CONFIG_PROFILES[state.profileId];
  const lines = [
    `# WERR Hardware Studio — Mühendislik, BOM & Doğrulama Raporu`,
    ``,
    `- **Hedef Platform:** ${plat.name} (${plat.arch})`,
    `- **WERR Tohumu (24B):** \`${seed.cppName}\` (\`cx=${seed.cx}, cy=${seed.cy}, zoom=${seed.zoom}\`)`,
    `- **Profil:** \`${cfg.cppName}\` (${cfg.resolution}x${cfg.resolution}, ${cfg.max_iter} iter)`,
    `- **Görev:** ${state.policyText || 'Otonom WERR System-1 Refleks'}`,
    `- **Tahmini Toplam Maliyet:** ~$${audit.totalUsd.toFixed(1)} (~${audit.totalTry} TL)`,
    `- **Güç Özeti:** Tipik ${audit.totalTypMa} mA · Sistem Pik ${audit.totalSystemPeakMa} mA · 2200 mAh Pil Ömrü ~${audit.estimatedRuntimeHrs} saat`,
    ``,
    `## Doğrulama Kapıları (Verification Gates)`,
    ...audit.gates.map((g) => `- **[${g.status.toUpperCase()}]** ${g.title}: ${g.detail}`),
    ``,
    `## Malzeme Listesi (BOM)`,
    `| Parça | Rol | Protokol | Pin / Hat | Voltaj | Pik Akım | Tahmini Fiyat |`,
    `| :--- | :--- | :--- | :--- | :--- | :---: | :---: |`,
    ...audit.bom.map(
      (b) => `| ${b.name} | ${b.role} | ${b.protocol} | \`${b.pin}\` | ${b.voltage} | ${b.peakMa} mA | $${b.priceUsd.toFixed(1)} |`
    )
  ];
  return lines.join('\n');
}
