# ⚡ WERR Hardware Studio (`v0.5.1`)

**Canlı Demo (GitHub Pages):** https://prensesmtn.github.io/werr-hardware-studio/

Sensör veya motor adını yazarak donanımı otomatik algılayan, **WERR v0.5.1 System-1 (24-Bayt / 0 Heap)** refleks çekirdeğini tarayıcıda gerçekçi kart/sensör/motor görselleriyle canlı simüle eden, **BOM & Güç/Brownout Denetimi** yapan ve **6 farklı donanım platformu** için hazır kod üreten etkileşimli web uygulaması.

---

## Öne Çıkan Özellikler

- **🎛️ Gerçekçi Görsel Çalışma Masası:** 6 gerçekçi kart silueti (`Arduino Uno R3`, `ESP32 DevKit V1`, `STM32 BluePill`, `Raspberry Pi 4/5`, `Raspberry Pi Pico RP2040`, `Endüstriyel MQTT/ROS2 Gateway`), 12+ gerçekçi sensör (`HC-SR04`, `VL53L0X`, `MQ-2`, `DHT22`, `BME280`, `MPU6050`, `LDR`, `Toprak Nem`, `PIR`, `TCRT5000`, `INA219`, `KY-037`) ve 8+ animasyonlu motor/aktüatör (`L298N + Robot Tekerlekleri`, `SG90 Servo`, `5V Songle Röle`, `PWM Fan`, `Su Pompası`, `RGB LED`, `Buzzer`, `NEMA17 Step Motor`).
- **⚡ Gerçek WERR v0.5.1 System-1 Çekirdeği (`js/werrCore.js`):** `WerrCoreEdge.h` ile birebir matematiksel parite — 8 Canonical Tohum, 6 `WerrConfig` profili (`WERR_CFG_BIONIC_HAND` dahil), 3-noktalı Tripod (`0.60x / 1.00x / 1.60x`), 4-Tier Gaussian Risk, Cadence Pitchfork Bifurcation, Homeostatic EMA ve GAP-0331 $\mathbb{Z}/9\mathbb{Z}$ rezonansı.
- **🎯 Akıllı Parça Algılama & Doğal Dil Politika Derleyici:** Katalog içi/dışı sensör ve motor adlarını otomatik profiller; Türkçe görev metnini uygun 24-bayt tohuma ve kritik eşiklere derler.
- **🔋 BOM, Güç Bütçesi & 5 Aşamalı Doğrulama:** Tahmini maliyet, pik akım/brownout yük ölçeri, 3.3V/5V lojik uyumu ve indirilebilir `.md` mühendislik raporu.
- **💻 Çoklu Platform Kod Üretici & Web Serial:** `Arduino (.ino)`, `ESP32 (.ino)`, `STM32 (.cpp)`, `Raspberry Pi (Python/werrio)`, `Pico (MicroPython)` ve `IoT/MQTT (Python)` kodu + tek tıkla `WerrCoreEdge.h` indirme + Chrome/Edge Web Serial canlı donanım köprüsü.

---

## Yerelde Çalıştırma

```bash
python3 -m http.server 8791
# Tarayıcıda açın: http://localhost:8791/
```

---

## Bilimsel Temel ve Atıf

Bu proje, **Volkan Dağlı ([`@pCwOrM`](https://github.com/pCwOrM))** liderliğindeki **ITouch Systems Araştırma Grubu** (Volkan Dağlı, Dr. Zerrin Dağlı, Dağhan Dağlı) tarafından geliştirilen **WERR / Fractal Neural Synthesis (Prosedürel Sınır Dinamiği)** mimarisi üzerine inşa edilmiştir.

- **Kurucu Mimar:** Volkan Dağlı — ORCID: [`0009-0000-1587-8703`](https://orcid.org/0009-0000-1587-8703)
- **Eş Yazarlar:** Dr. Zerrin Dağlı ([`0000-0001-9490-6425`](https://orcid.org/0000-0001-9490-6425)), Dağhan Dağlı ([`0009-0003-2492-8313`](https://orcid.org/0009-0003-2492-8313))
- **Temel Kuram (FNS):** [`pCwOrM/fractal-neural-synthesis`](https://github.com/pCwOrM/fractal-neural-synthesis) · DOI: [`10.5281/zenodo.22774934`](https://doi.org/10.5281/zenodo.22774934) · [`arXiv:2611.32393`](https://arxiv.org/abs/2611.32393)
- **Kullanılan Bileşen (Edge Çekirdek):** [`pCwOrM/WERRobotics`](https://github.com/pCwOrM/WERRobotics) (`WerrCoreEdge.h` v0.5.1) · DOI: [`10.5281/zenodo.22939253`](https://doi.org/10.5281/zenodo.22939253) · [`arXiv:2609.25498`](https://arxiv.org/abs/2609.25498)

---

## Lisans ve Fikri Mülkiyet Bildirimi

- Bu depoda yer alan `lib/WerrCoreEdge.h` çekirdeği ve WERR v0.5.1 System-1 çekirdek paritesi **Business Source License 1.1 (BSL-1.1 — ITouch Systems)** kapsamındadır (Akademik, eğitim ve kişisel kullanım serbesttir; ticari üretim/SaaS kullanımı **ITouch Bilişim Sistemleri Ltd. Şti.** yazılı lisansına tabidir; Change Date: `2030-01-01` → `Apache-2.0`).
- **Patentler & Markalar:** TÜRKPATENT `TR 2026/016285`, `TR 2026/016633`, `TR 2026/020266`, `TR 2025/007159` ve `WERR™`, `Answerr®`, `Werracle®`, `WerrSoma™` markaları ITouch Systems'e aittir.
