/**
 * webSerial.js
 * Real Web Serial API bridge for Arduino / ESP32 / STM32 / RP2040 + I2C Bus Scanner.
 */

export class WebSerialBridge {
  constructor({ onLine, onStatus }) {
    this.port = null;
    this.reader = null;
    this.writer = null;
    this.keepReading = false;
    this.onLine = onLine;
    this.onStatus = onStatus;
  }

  static isSupported() {
    return typeof navigator !== 'undefined' && 'serial' in navigator;
  }

  async connect(baudRate = 115200) {
    if (!WebSerialBridge.isSupported()) {
      this.onStatus?.('unsupported', 'Bu tarayıcı Web Serial API desteklemiyor (Chrome/Edge kullanın).');
      return false;
    }
    try {
      this.port = await navigator.serial.requestPort();
      await this.port.open({ baudRate });
      this.keepReading = true;
      this.onStatus?.('connected', `Seri port bağlandı (${baudRate} baud)`);
      this._readLoop();
      return true;
    } catch (err) {
      this.onStatus?.('error', `Bağlantı iptal edildi veya hata: ${err.message}`);
      return false;
    }
  }

  async disconnect() {
    this.keepReading = false;
    try {
      if (this.reader) {
        await this.reader.cancel();
        this.reader.releaseLock();
        this.reader = null;
      }
      if (this.writer) {
        this.writer.releaseLock();
        this.writer = null;
      }
      if (this.port) {
        await this.port.close();
        this.port = null;
      }
    } catch (_) {
      // Ignore close race
    }
    this.onStatus?.('disconnected', 'Seri port bağlantısı kapatıldı.');
  }

  async send(text) {
    if (!this.port || !this.port.writable) return false;
    try {
      const encoder = new TextEncoder();
      const writer = this.port.writable.getWriter();
      await writer.write(encoder.encode(text + '\n'));
      writer.releaseLock();
      return true;
    } catch (err) {
      this.onStatus?.('error', `Gönderim hatası: ${err.message}`);
      return false;
    }
  }

  async _readLoop() {
    const decoder = new TextDecoder();
    let buffer = '';
    while (this.port && this.port.readable && this.keepReading) {
      this.reader = this.port.readable.getReader();
      try {
        while (true) {
          const { value, done } = await this.reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || '';
          for (const line of lines) {
            if (line.trim()) this.onLine?.(line.trim());
          }
        }
      } catch (err) {
        this.onStatus?.('error', `Okuma hatası: ${err.message}`);
      } finally {
        this.reader.releaseLock();
        this.reader = null;
      }
    }
  }
}

/**
 * Parses incoming hardware lines like:
 *   "WERR_TEL:HC-SR04=18.4,MQ-2=450"
 *   "HC-SR04:22.0,DHT22:41.5"
 *   '{"HC-SR04": 15, "MQ-2": 620}'
 */
export function parseSerialTelemetryLine(line) {
  const clean = line.replace(/^WERR_TEL:/i, '').trim();
  const pairs = {};

  if (clean.startsWith('{') && clean.endsWith('}')) {
    try {
      const obj = JSON.parse(clean);
      for (const [k, v] of Object.entries(obj)) {
        const num = Number(v);
        if (!Number.isNaN(num)) pairs[k.toLowerCase()] = num;
      }
      return pairs;
    } catch (_) {
      return pairs;
    }
  }

  const tokens = clean.split(/[,;|\s]+/);
  for (const tok of tokens) {
    const m = tok.match(/^([A-Za-z0-9_\-\.]+)[:=](-?\d+(?:\.\d+)?)$/);
    if (m) {
      pairs[m[1].toLowerCase()] = parseFloat(m[2]);
    }
  }
  return pairs;
}
