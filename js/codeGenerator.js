/**
 * codeGenerator.js
 * Generates clean, platform-native firmware / runtime code for:
 * - Arduino Uno / Nano / Mega (.ino + WerrCoreEdge.h)
 * - ESP32 DevKit / S3 (.ino + WerrCoreEdge.h)
 * - STM32 BluePill / Nucleo (.cpp + WerrCoreEdge.h)
 * - Raspberry Pi / Jetson (Python + werrio / gpiozero)
 * - Raspberry Pi Pico (MicroPython)
 * - IoT / MQTT / ROS2 Edge Service (Python + paho-mqtt)
 */

import { PLATFORMS } from './hardwareCatalog.js';
import { CANONICAL_SEEDS, WERR_CONFIG_PROFILES } from './werrCore.js';

function sanitizeId(str) {
  return str
    .toLowerCase()
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'dev';
}

function extractPinNum(pinStr, fallback = 2) {
  const m = String(pinStr || '').match(/\d+/);
  return m ? m[0] : String(fallback);
}

function generateCppFirmware(state) {
  const plat = PLATFORMS[state.platformId] || PLATFORMS.arduino_uno;
  const seed = CANONICAL_SEEDS[state.seedId] || CANONICAL_SEEDS.universal_cusp;
  const cfg = WERR_CONFIG_PROFILES[state.profileId] || WERR_CONFIG_PROFILES.obstacle_reflex;
  const sensors = state.components.filter((c) => c.kind === 'sensor');
  const actuators = state.components.filter((c) => c.kind === 'actuator');
  const hasI2C = state.components.some((c) => c.protocol === 'i2c');
  const hasServo = actuators.some((a) => a.actuatorType === 'servo');

  const lines = [];
  lines.push(`/**`);
  lines.push(` * =========================================================================`);
  lines.push(` * WERR Hardware Studio — Otomatik Üretilen System-1 Edge AI Firmware`);
  lines.push(` * Hedef Kart : ${plat.name} (${plat.arch})`);
  lines.push(` * WERR Tohum : ${seed.cppName} (24-Bayt: cx=${seed.cx}, cy=${seed.cy}, zoom=${seed.zoom})`);
  lines.push(` * Profil     : ${cfg.cppName} (res=${cfg.resolution}, iter=${cfg.max_iter}, tripod=${cfg.tripod})`);
  lines.push(` * Görev      : ${state.policyText || 'Otonom WERR System-1 Refleks Kontrolü'}`);
  lines.push(` * =========================================================================`);
  lines.push(` */`);
  lines.push(``);
  if (state.platformId === 'stm32') {
    lines.push(`#include <Arduino.h>`);
  }
  lines.push(`#include "WerrCoreEdge.h"`);
  if (hasI2C) lines.push(`#include <Wire.h>`);
  if (hasServo) {
    lines.push(state.platformId === 'esp32' ? `#include <ESP32Servo.h>` : `#include <Servo.h>`);
  }
  lines.push(``);
  lines.push(`// --- 1. DONANIM PİN TANIMLAMALARI (${plat.shortName}) ---`);

  sensors.forEach((s, i) => {
    const varName = sanitizeId(s.name).toUpperCase() + (i > 0 ? `_${i}` : '');
    if (s.protocol === 'digital_pair') {
      const nums = String(s.pin).match(/\d+/g) || ['12', '11'];
      lines.push(`constexpr uint8_t PIN_${varName}_TRIG = ${nums[0]}; // ${s.displayName}`);
      lines.push(`constexpr uint8_t PIN_${varName}_ECHO = ${nums[1] || '11'};`);
    } else if (s.protocol === 'i2c') {
      lines.push(`constexpr uint8_t I2C_${varName}_ADDR = ${s.i2cAddress || '0x48'}; // ${s.displayName} (${plat.i2cBus})`);
    } else {
      lines.push(`constexpr uint8_t PIN_${varName} = ${s.pin.startsWith('A') ? s.pin : extractPinNum(s.pin, 2 + i)}; // ${s.displayName}`);
    }
  });

  actuators.forEach((a, i) => {
    const varName = sanitizeId(a.name).toUpperCase() + (i > 0 ? `_${i}` : '');
    if (a.actuatorType === 'dc_motor') {
      const nums = String(a.pin).match(/\d+/g) || ['5', '6', '7', '8'];
      lines.push(`constexpr uint8_t PIN_${varName}_ENA = ${nums[0]}; // ${a.displayName}`);
      lines.push(`constexpr uint8_t PIN_${varName}_ENB = ${nums[1] || '6'};`);
      lines.push(`constexpr uint8_t PIN_${varName}_IN1 = ${nums[2] || '7'};`);
      lines.push(`constexpr uint8_t PIN_${varName}_IN2 = ${nums[3] || '8'};`);
    } else if (a.actuatorType === 'servo') {
      lines.push(`constexpr uint8_t PIN_${varName} = ${extractPinNum(a.pin, 9)}; // ${a.displayName}`);
      lines.push(`Servo servo_${sanitizeId(a.name)}_${i};`);
    } else if (a.protocol === 'digital_pair') {
      const nums = String(a.pin).match(/\d+/g) || ['4', '5'];
      lines.push(`constexpr uint8_t PIN_${varName}_STEP = ${nums[0]}; // ${a.displayName}`);
      lines.push(`constexpr uint8_t PIN_${varName}_DIR  = ${nums[1] || '5'};`);
    } else {
      lines.push(`constexpr uint8_t PIN_${varName} = ${extractPinNum(a.pin, 3 + i)}; // ${a.displayName}`);
    }
  });

  lines.push(``);
  lines.push(`// --- 2. WERR SYSTEM-1 ÇEKİRDEK DURUMU (0 Byte Heap) ---`);
  lines.push(`const werr::WerrSeed ACTIVE_SEED = werr::${seed.cppName};`);
  lines.push(`const werr::WerrConfig ACTIVE_CFG = werr::${cfg.cppName};`);
  lines.push(`werr::WerrDynamicCalibration werrCalib(0.15f, ${state.threshold.toFixed(2)}f);`);
  lines.push(``);

  // Sensor helper functions
  if (sensors.some((s) => s.id === 'hc_sr04' || s.protocol === 'digital_pair')) {
    lines.push(`float readUltrasonicCm(uint8_t trigPin, uint8_t echoPin) {`);
    lines.push(`  digitalWrite(trigPin, LOW); delayMicroseconds(2);`);
    lines.push(`  digitalWrite(trigPin, HIGH); delayMicroseconds(10);`);
    lines.push(`  digitalWrite(trigPin, LOW);`);
    lines.push(`  long dur = pulseIn(echoPin, HIGH, 25000UL);`);
    lines.push(`  if (dur == 0) return 200.0f;`);
    lines.push(`  return (dur * 0.0343f) * 0.5f;`);
    lines.push(`}`);
    lines.push(``);
  }

  lines.push(`// Risk Normalizasyonu (Domain Projector Phi_D)`);
  lines.push(`float normRisk(float val, float lo, float hi, bool invert) {`);
  lines.push(`  float r = (val - lo) / (hi - lo);`);
  lines.push(`  r = werr::werrClamp(r, 0.0f, 1.0f);`);
  lines.push(`  return invert ? (1.0f - r) : r;`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`void setup() {`);
  lines.push(`  Serial.begin(${plat.baud});`);
  if (hasI2C) lines.push(`  Wire.begin();`);

  sensors.forEach((s, i) => {
    const varName = sanitizeId(s.name).toUpperCase() + (i > 0 ? `_${i}` : '');
    if (s.protocol === 'digital_pair') {
      lines.push(`  pinMode(PIN_${varName}_TRIG, OUTPUT);`);
      lines.push(`  pinMode(PIN_${varName}_ECHO, INPUT);`);
    } else if (s.protocol === 'digital') {
      lines.push(`  pinMode(PIN_${varName}, INPUT);`);
    }
  });

  actuators.forEach((a, i) => {
    const varName = sanitizeId(a.name).toUpperCase() + (i > 0 ? `_${i}` : '');
    if (a.actuatorType === 'dc_motor') {
      lines.push(`  pinMode(PIN_${varName}_ENA, OUTPUT); pinMode(PIN_${varName}_ENB, OUTPUT);`);
      lines.push(`  pinMode(PIN_${varName}_IN1, OUTPUT); pinMode(PIN_${varName}_IN2, OUTPUT);`);
    } else if (a.actuatorType === 'servo') {
      lines.push(`  servo_${sanitizeId(a.name)}_${i}.attach(PIN_${varName});`);
    } else if (a.protocol === 'digital_pair') {
      lines.push(`  pinMode(PIN_${varName}_STEP, OUTPUT); pinMode(PIN_${varName}_DIR, OUTPUT);`);
    } else {
      lines.push(`  pinMode(PIN_${varName}, OUTPUT);`);
    }
  });
  lines.push(`  Serial.println(F("WERR_READY:${plat.id}:${seed.id}"));`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`void loop() {`);
  lines.push(`  // A) Sensör Okuma & Domain Projector (Phi_D)`);
  lines.push(`  float maxRisk = 0.0f, avgRisk = 0.0f;`);
  lines.push(`  float stateX = 0.0f, stateY = 0.0f, lateralBias = 0.0f;`);
  lines.push(``);

  sensors.forEach((s, i) => {
    const varName = sanitizeId(s.name).toUpperCase() + (i > 0 ? `_${i}` : '');
    const v = `val_${i}`;
    const r = `risk_${i}`;
    if (s.protocol === 'digital_pair') {
      lines.push(`  float ${v} = readUltrasonicCm(PIN_${varName}_TRIG, PIN_${varName}_ECHO);`);
    } else if (s.protocol === 'i2c') {
      lines.push(`  Wire.beginTransmission(I2C_${varName}_ADDR); Wire.endTransmission();`);
      lines.push(`  float ${v} = ${(s.defaultValue || 0).toFixed(1)}f; // TODO: ${s.name} I2C register okuma sürücüsü`);
    } else if (s.protocol === 'analog') {
      const adcMax = state.platformId === 'esp32' ? '4095.0f' : '1023.0f';
      lines.push(`  float ${v} = (analogRead(PIN_${varName}) / ${adcMax}) * ${(s.max - s.min).toFixed(1)}f + ${(s.min).toFixed(1)}f;`);
    } else {
      lines.push(`  float ${v} = (float)digitalRead(PIN_${varName});`);
    }
    const invert = s.dangerDirection === 'low' ? 'true' : 'false';
    lines.push(`  float ${r} = normRisk(${v}, ${s.min.toFixed(1)}f, ${s.max.toFixed(1)}f, ${invert});`);
    lines.push(`  if (${r} > maxRisk) maxRisk = ${r};`);
    lines.push(`  avgRisk += ${r};`);
    lines.push(`  ${s.axis === 'y' ? 'stateY' : 'stateX'} += (${r} - 0.5f) * 2.4f;`);
  });

  if (sensors.length > 0) {
    lines.push(`  avgRisk /= ${sensors.length}.0f;`);
  }
  lines.push(`  float fusedRisk = 0.35f * avgRisk + 0.65f * maxRisk;`);
  lines.push(`  float netRisk   = -1.20f + fusedRisk * 3.80f;`);
  lines.push(`  float tierRisk  = -0.95f + fusedRisk * 3.95f;`);
  lines.push(``);
  lines.push(`  // B) WERR System-1 Refleks Değerlendirmesi (~1.1 ms @ ATmega328P)`);
  lines.push(`  float activeThresh = werrCalib.adaptive_threshold;`);
  lines.push(`  werr::WerrPatchMetrics m = werr::werrEvaluateWithConfig(`);
  lines.push(`      ACTIVE_SEED, ACTIVE_CFG, stateX, stateY, netRisk, activeThresh);`);
  lines.push(`  werrCalib.observeAndCalibrate(m.noul_prob);`);
  lines.push(``);
  lines.push(`  werr::WerrChoiceResult ch = werr::werrEvaluate4TierChoice(`);
  lines.push(`      m, ACTIVE_CFG, tierRisk, lateralBias);`);
  lines.push(`  float score01 = werr::werrClamp(m.hazard_score / 3.0f, 0.0f, 1.0f);`);
  lines.push(`  uint8_t pwmVal = (uint8_t)(score01 * 255.0f);`);
  lines.push(``);
  lines.push(`  // C) Aktüatör / Motor Refleks Çıkışları`);

  actuators.forEach((a, i) => {
    const varName = sanitizeId(a.name).toUpperCase() + (i > 0 ? `_${i}` : '');
    if (a.actuatorType === 'dc_motor') {
      lines.push(`  // ${a.displayName} — WERR 4-Tier Choice`);
      lines.push(`  uint8_t cruisePwm = (ch.choice_idx == 3) ? 0 : (uint8_t)((1.0f - score01 * 0.6f) * 240.0f);`);
      lines.push(`  digitalWrite(PIN_${varName}_IN1, (ch.choice_idx == 0 || ch.choice_idx == 2) ? HIGH : LOW);`);
      lines.push(`  digitalWrite(PIN_${varName}_IN2, (ch.choice_idx == 3) ? HIGH : LOW);`);
      lines.push(`  analogWrite(PIN_${varName}_ENA, cruisePwm);`);
      lines.push(`  analogWrite(PIN_${varName}_ENB, cruisePwm);`);
    } else if (a.actuatorType === 'servo') {
      lines.push(`  // ${a.displayName} — WERR Açı Sentezi`);
      lines.push(`  int targetAngle = constrain((int)(45 + ch.choice_idx * 40), 10, 170);`);
      lines.push(`  servo_${sanitizeId(a.name)}_${i}.write(targetAngle);`);
    } else if (a.actuatorType === 'relay') {
      lines.push(`  // ${a.displayName} — WERR noul (bool) Güvenlik Kapısı`);
      lines.push(`  digitalWrite(PIN_${varName}, (m.reflex_triggered || ch.choice_idx == 3) ? HIGH : LOW);`);
    } else if (a.actuatorType === 'buzzer') {
      lines.push(`  // ${a.displayName} — WERR Acil Uyarı`);
      lines.push(`  if (m.reflex_triggered || ch.choice_idx == 3) tone(PIN_${varName}, 2400); else noTone(PIN_${varName});`);
    } else if (a.actuatorType === 'fan' || a.actuatorType === 'pump' || a.actuatorType === 'led') {
      lines.push(`  // ${a.displayName} — WERR Sürekli Skor PWM`);
      lines.push(`  analogWrite(PIN_${varName}, pwmVal);`);
    } else if (a.actuatorType === 'stepper') {
      lines.push(`  // ${a.displayName} — WERR STEP/DIR`);
      lines.push(`  digitalWrite(PIN_${varName}_DIR, ch.choice_idx <= 1 ? HIGH : LOW);`);
      lines.push(`  if (ch.choice_idx != 3) { digitalWrite(PIN_${varName}_STEP, HIGH); delayMicroseconds(500); digitalWrite(PIN_${varName}_STEP, LOW); }`);
    }
  });

  lines.push(``);
  lines.push(`  // D) WERR Hardware Studio Web Serial Telemetri Çıkışı`);
  lines.push(`  Serial.print(F("WERR_TEL:"));`);
  sensors.forEach((s, i) => {
    lines.push(`  Serial.print(F("${s.name}=")); Serial.print(val_${i}, 1); Serial.print(F(","));`);
  });
  lines.push(`  Serial.print(F("NOUL=")); Serial.print(m.reflex_triggered ? 1 : 0);`);
  lines.push(`  Serial.print(F(",CHOICE=")); Serial.print(ch.choice_idx);`);
  lines.push(`  Serial.print(F(",SCORE=")); Serial.println(score01, 3);`);
  lines.push(`  delay(40);`);
  lines.push(`}`);

  return lines.join('\n');
}

function generatePythonRaspberryPi(state) {
  const seed = CANONICAL_SEEDS[state.seedId] || CANONICAL_SEEDS.universal_cusp;
  const sensors = state.components.filter((c) => c.kind === 'sensor');
  const actuators = state.components.filter((c) => c.kind === 'actuator');

  const lines = [
    `#!/usr/bin/env python3`,
    `"""`,
    `WERR Hardware Studio — Raspberry Pi / Linux System-1 Edge Controller`,
    `Tohum : ${seed.id} (cx=${seed.cx}, cy=${seed.cy}, zoom=${seed.zoom})`,
    `Görev : ${state.policyText || 'Otonom Donanım Refleksi'}`,
    `Kurulum: pip install werrio gpiozero`,
    `"""`,
    `import time`,
    `import math`,
    `import werr  # pip install werrio`,
    ``,
    `engine = werr.WerrEngine()`,
    `THRESHOLD = ${state.threshold.toFixed(2)}`,
    ``,
    `# --- Sensör Okuma Katmanı ---`,
    `def read_sensors() -> dict:`,
    `    return {`,
    ...sensors.map(
      (s) => `        "${s.name}": ${s.defaultValue},  # ${s.displayName} (${s.pin}) [${s.min}..${s.max} ${s.unit}]`
    ),
    `    }`,
    ``,
    `# --- Aktüatör Sürme Katmanı ---`,
    `def apply_actuators(noul: bool, choice: int, score: float):`,
    ...actuators.map(
      (a) =>
        `    print(f"[${a.name} @ ${a.pin}] noul={noul} choice={choice} pwm={int(score * 255)}")`
    ),
    ...(actuators.length === 0 ? [`    print(f"[WERR] noul={noul} choice={choice} score={score:.3f}")`] : []),
    ``,
    `def main():`,
    `    print("WERR System-1 Raspberry Pi Refleks Döngüsü Başlatıldı...")`,
    `    while True:`,
    `        readings = read_sensors()`,
    `        ctx = ", ".join(f"{k}={v}" for k, v in readings.items())`,
    ``,
    `        # 1) System-1 Güvenlik Kapısı (bool)`,
    `        triggered = engine.noul(question="Acil güvenlik / koruma refleksi tetiklensin mi?", context=ctx)`,
    ``,
    `        # 2) 4-Yönlü Taktik Seçimi (0..3)`,
    `        tier = engine.choice(`,
    `            question="Aktüatör modu hangisi olmalı?",`,
    `            options=["guvenli_ileri", "dikkat_sol", "kacin_sag", "acil_dur"],`,
    `            context=ctx`,
    `        )`,
    ``,
    `        # 3) Sürekli Risk / PWM Şiddet Skoru [0.0, 1.0]`,
    `        score = engine.score(question="Anlık donanım risk şiddeti", context=ctx)`,
    ``,
    `        apply_actuators(triggered, tier, score)`,
    `        time.sleep(0.05)`,
    ``,
    `if __name__ == "__main__":`,
    `    main()`
  ];
  return lines.join('\n');
}

function generatePicoMicroPython(state) {
  const seed = CANONICAL_SEEDS[state.seedId] || CANONICAL_SEEDS.universal_cusp;
  const sensors = state.components.filter((c) => c.kind === 'sensor');
  const actuators = state.components.filter((c) => c.kind === 'actuator');

  return [
    `# WERR Hardware Studio — Raspberry Pi Pico (RP2040 MicroPython)`,
    `# 24-Bayt Tohum: cx=${seed.cx}, cy=${seed.cy}, zoom=${seed.zoom}`,
    `from machine import Pin, PWM, ADC`,
    `import math, time`,
    ``,
    `SEED_CX, SEED_CY, SEED_ZOOM = ${seed.cx}, ${seed.cy}, ${seed.zoom}`,
    `THRESH = ${state.threshold.toFixed(2)}`,
    ``,
    `def werr_reflex(net_risk, state_y=0.0):`,
    `    scale = 1.0 / SEED_ZOOM`,
    `    cx = SEED_CX + math.tanh(net_risk) * scale * 0.45`,
    `    cy = SEED_CY + math.tanh(state_y) * scale * 0.45`,
    `    esc_sum, blacks = 0, 0`,
    `    for r in range(6):`,
    `        ci = (cy - scale) + (2.0 * scale / 5.0) * r`,
    `        for c in range(6):`,
    `            cr = (cx - scale) + (2.0 * scale / 5.0) * c`,
    `            zr, zi, esc = 0.0, 0.0, 18`,
    `            for i in range(18):`,
    `                zr2, zi2 = zr * zr, zi * zi`,
    `                if zr2 + zi2 > 4.0: esc = i; break`,
    `                zi = 2.0 * zr * zi + ci; zr = zr2 - zi2 + cr`,
    `            if esc == 18: blacks += 1`,
    `            esc_sum += esc`,
    `    avg_esc = esc_sum / (36.0 * 18.0)`,
    `    prob = (1.0 / (1.0 + math.exp(-max(-12, min(12, (net_risk - 0.2) * 2.0))))) * (0.8 + 0.4 * (1.0 - avg_esc))`,
    `    prob = max(0.01, min(0.99, prob))`,
    `    tier = 3 if prob > 0.78 else (2 if prob > 0.55 else (1 if prob > 0.35 else 0))`,
    `    return prob >= THRESH, tier, prob`,
    ``,
    `# Aktif Sensörler: ${sensors.map((s) => `${s.name}(${s.pin})`).join(', ') || 'Yok'}`,
    `# Aktif Aktüatörler: ${actuators.map((a) => `${a.name}(${a.pin})`).join(', ') || 'Yok'}`,
    `adc0 = ADC(26)`,
    `pwm0 = PWM(Pin(10)); pwm0.freq(1000)`,
    ``,
    `while True:`,
    `    raw = adc0.read_u16() / 65535.0`,
    `    noul, choice, score = werr_reflex(-1.2 + raw * 3.8)`,
    `    pwm0.duty_u16(int(score * 65535))`,
    `    print("WERR_TEL:NOUL=%d,CHOICE=%d,SCORE=%.3f" % (1 if noul else 0, choice, score))`,
    `    time.sleep_ms(50)`
  ].join('\n');
}

function generateMqttBridge(state) {
  const seed = CANONICAL_SEEDS[state.seedId] || CANONICAL_SEEDS.universal_cusp;
  const sensors = state.components.filter((c) => c.kind === 'sensor');
  const actuators = state.components.filter((c) => c.kind === 'actuator');

  return [
    `#!/usr/bin/env python3`,
    `"""`,
    `WERR Hardware Studio — IoT / MQTT / ROS2 System-1 Edge Reflex Köprüsü`,
    `Tohum : ${seed.id} (cx=${seed.cx}, cy=${seed.cy}, zoom=${seed.zoom})`,
    `Kurulum: pip install paho-mqtt werrio`,
    `"""`,
    `import json`,
    `import paho.mqtt.client as mqtt`,
    `import werr`,
    ``,
    `BROKER = "localhost"`,
    `PORT = 1883`,
    `engine = werr.WerrEngine()`,
    `sensor_state = {${sensors.map((s) => `"${s.name}": ${s.defaultValue}`).join(', ')}}`,
    ``,
    `def on_connect(client, userdata, flags, rc):`,
    `    print("MQTT Bağlandı — WERR System-1 Dinleniyor...")`,
    ...sensors.map((s) => `    client.subscribe("${s.pin}")  # ${s.displayName}`),
    ``,
    `def on_message(client, userdata, msg):`,
    `    payload = json.loads(msg.payload.decode())`,
    `    sensor_state[msg.topic] = payload.get("value", 0)`,
    `    ctx = json.dumps(sensor_state)`,
    `    noul = engine.noul(question="Acil kesme veya alarm gerekli mi?", context=ctx)`,
    `    choice = engine.choice(question="Sistem modu", options=["normal", "dikkat", "kacinma", "acil_dur"], context=ctx)`,
    `    score = engine.score(question="Anlık risk skoru", context=ctx)`,
    `    cmd = {"noul": noul, "choice": choice, "score": round(score, 4), "seed": "${seed.id}"}`,
    ...actuators.map((a) => `    client.publish("${a.pin}", json.dumps({**cmd, "target": "${a.name}"}))`),
    ``,
    `client = mqtt.Client()`,
    `client.on_connect = on_connect`,
    `client.on_message = on_message`,
    `client.connect(BROKER, PORT, 60)`,
    `client.loop_forever()`
  ].join('\n');
}

export function generateCodeForPlatform(state) {
  switch (state.platformId) {
    case 'raspberry_pi':
      return { filename: 'werr_edge_controller.py', language: 'Python (werrio)', code: generatePythonRaspberryPi(state) };
    case 'pico_micropython':
      return { filename: 'main.py', language: 'MicroPython (RP2040)', code: generatePicoMicroPython(state) };
    case 'mqtt_iot':
      return { filename: 'werr_mqtt_reflex.py', language: 'Python (MQTT/IoT)', code: generateMqttBridge(state) };
    case 'stm32':
      return { filename: 'werr_stm32_reflex.cpp', language: 'C++11 (STM32 + WerrCoreEdge.h)', code: generateCppFirmware(state) };
    case 'esp32':
      return { filename: 'werr_esp32_reflex.ino', language: 'C++11 (ESP32 + WerrCoreEdge.h)', code: generateCppFirmware(state) };
    case 'arduino_uno':
    default:
      return { filename: 'werr_arduino_reflex.ino', language: 'C++11 (Arduino + WerrCoreEdge.h)', code: generateCppFirmware(state) };
  }
}
