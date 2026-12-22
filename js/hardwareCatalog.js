/**
 * hardwareCatalog.js
 * Universal Multi-Platform Hardware Knowledge Base + Smart Turkish/English Auto-Detector
 * + Domain Projector (Phi_D) Sensor Fusion + Actuator Reflex Synthesis + System-2 Policy Compiler.
 */

export const PLATFORMS = {
  arduino_uno: {
    id: 'arduino_uno',
    name: 'Arduino Uno / Nano',
    shortName: 'Arduino (ATmega328P)',
    arch: '8-bit AVR · 16 MHz · 2 KB SRAM',
    lang: 'cpp',
    ext: '.ino',
    defaultProfile: 'obstacle_reflex',
    digitalPins: ['D2', 'D4', 'D7', 'D8', 'D12', 'D13'],
    pwmPins: ['D3', 'D5', 'D6', 'D9', 'D10', 'D11'],
    analogPins: ['A0', 'A1', 'A2', 'A3'],
    i2cBus: 'A4 (SDA) / A5 (SCL)',
    baud: 115200
  },
  esp32: {
    id: 'esp32',
    name: 'ESP32 DevKit / S3',
    shortName: 'ESP32 (Wi-Fi/BLE)',
    arch: '32-bit Dual-Core · 240 MHz · FPU',
    lang: 'cpp',
    ext: '.ino',
    defaultProfile: 'esp32_canonical',
    digitalPins: ['GPIO4', 'GPIO5', 'GPIO16', 'GPIO17', 'GPIO18', 'GPIO19', 'GPIO23'],
    pwmPins: ['GPIO13', 'GPIO14', 'GPIO25', 'GPIO26', 'GPIO27', 'GPIO32'],
    analogPins: ['GPIO34', 'GPIO35', 'GPIO36', 'GPIO39'],
    i2cBus: 'GPIO21 (SDA) / GPIO22 (SCL)',
    baud: 115200
  },
  stm32: {
    id: 'stm32',
    name: 'STM32 BluePill / Nucleo',
    shortName: 'STM32 (ARM Cortex-M)',
    arch: '32-bit ARM · 72-168 MHz · Bare-Metal',
    lang: 'cpp',
    ext: '.cpp',
    defaultProfile: 'esp32_canonical',
    digitalPins: ['PB12', 'PB13', 'PB14', 'PB15', 'PC13', 'PA8'],
    pwmPins: ['PA0', 'PA1', 'PA2', 'PA3', 'PB0', 'PB1'],
    analogPins: ['PA4', 'PA5', 'PA6', 'PA7'],
    i2cBus: 'PB7 (SDA) / PB6 (SCL)',
    baud: 115200
  },
  raspberry_pi: {
    id: 'raspberry_pi',
    name: 'Raspberry Pi / Jetson',
    shortName: 'Raspberry Pi (Python)',
    arch: '64-bit Linux · Python + werrio',
    lang: 'python',
    ext: '.py',
    defaultProfile: 'esp32_canonical',
    digitalPins: ['GPIO17', 'GPIO27', 'GPIO22', 'GPIO23', 'GPIO24', 'GPIO25'],
    pwmPins: ['GPIO12', 'GPIO13', 'GPIO18', 'GPIO19'],
    analogPins: ['ADS1115 CH0', 'ADS1115 CH1', 'ADS1115 CH2', 'ADS1115 CH3'],
    i2cBus: 'GPIO2 (SDA) / GPIO3 (SCL)',
    baud: 115200
  },
  pico_micropython: {
    id: 'pico_micropython',
    name: 'Raspberry Pi Pico (RP2040)',
    shortName: 'Pico (MicroPython)',
    arch: 'Dual ARM M0+ · 133 MHz · MicroPython',
    lang: 'python',
    ext: '.py',
    defaultProfile: 'obstacle_reflex',
    digitalPins: ['GP2', 'GP3', 'GP4', 'GP5', 'GP6', 'GP7'],
    pwmPins: ['GP10', 'GP11', 'GP12', 'GP13', 'GP14', 'GP15'],
    analogPins: ['GP26 (ADC0)', 'GP27 (ADC1)', 'GP28 (ADC2)'],
    i2cBus: 'GP0 (SDA) / GP1 (SCL)',
    baud: 115200
  },
  mqtt_iot: {
    id: 'mqtt_iot',
    name: 'IoT / MQTT / ROS2 Köprüsü',
    shortName: 'MQTT / ROS2 (Ağ)',
    arch: 'Broker / Edge Service · JSON Topic',
    lang: 'python',
    ext: '.py',
    defaultProfile: 'esp32_canonical',
    digitalPins: ['werr/in/dig0', 'werr/in/dig1', 'werr/in/dig2'],
    pwmPins: ['werr/out/act0', 'werr/out/act1', 'werr/out/act2', 'werr/out/act3'],
    analogPins: ['werr/in/s0', 'werr/in/s1', 'werr/in/s2', 'werr/in/s3'],
    i2cBus: 'mqtt://broker.local:1883',
    baud: 115200
  }
};

export const I2C_SCAN_TABLE = [
  { address: '0x68', catalogId: 'mpu6050', name: 'MPU6050 (6-Eksen IMU)', note: 'İvmeölçer + Jiroskop' },
  { address: '0x76', catalogId: 'bme280', name: 'BME280 (Basınç / Sıcaklık)', note: 'Atmosfer & İklim' },
  { address: '0x29', catalogId: 'vl53l0x', name: 'VL53L0X (Lazer ToF Mesafe)', note: 'Milimetrik Lazer Mesafe' },
  { address: '0x40', catalogId: 'ina219', name: 'INA219 (Akım & Güç)', note: 'DC Akım / Aşırı Yük' }
];

export const HARDWARE_CATALOG = [
  // ==================== SENSÖRLER ====================
  {
    id: 'hc_sr04',
    name: 'HC-SR04',
    displayName: 'HC-SR04 Ultrasonik Mesafe',
    kind: 'sensor',
    category: 'Mesafe / Engel',
    protocol: 'digital_pair',
    protocolLabel: 'Dijital (Trig/Echo)',
    unit: 'cm',
    min: 2,
    max: 200,
    defaultValue: 85,
    dangerDirection: 'low', // Düşük değer = yüksek tehlike
    warnThreshold: 55,
    criticalThreshold: 22,
    weight: 1.25,
    axis: 'x',
    keywords: ['hc-sr04', 'hcsr04', 'ultrasonik', 'ultrasonic', 'mesafe', 'engel', 'sonar', 'distance', 'proximity'],
    summary: 'Ön engel mesafesini ölçer; 22 cm altında WERR acil kaçınma refleksini tetikler.'
  },
  {
    id: 'vl53l0x',
    name: 'VL53L0X',
    displayName: 'VL53L0X Lazer ToF Mesafe',
    kind: 'sensor',
    category: 'Mesafe / Engel',
    protocol: 'i2c',
    i2cAddress: '0x29',
    protocolLabel: 'I2C (0x29)',
    unit: 'mm',
    min: 20,
    max: 1200,
    defaultValue: 550,
    dangerDirection: 'low',
    warnThreshold: 350,
    criticalThreshold: 140,
    weight: 1.25,
    axis: 'x',
    keywords: ['vl53l0x', 'vl53', 'tof', 'lazer', 'laser', 'lidar'],
    summary: 'Yüksek hassasiyetli I2C lazer mesafe sensörü.'
  },
  {
    id: 'mq2',
    name: 'MQ-2',
    displayName: 'MQ-2 Gaz & Duman',
    kind: 'sensor',
    category: 'Gaz / Güvenlik',
    protocol: 'analog',
    protocolLabel: 'Analog (ADC)',
    unit: 'ppm',
    min: 0,
    max: 1000,
    defaultValue: 120,
    dangerDirection: 'high',
    warnThreshold: 380,
    criticalThreshold: 620,
    weight: 1.45,
    axis: 'x',
    keywords: ['mq-2', 'mq2', 'mq-135', 'mq135', 'mq4', 'mq7', 'gaz', 'gas', 'duman', 'smoke', 'lpg', 'metan', 'co2'],
    summary: 'Yanıcı gaz ve duman yoğunluğunu izler; kritik eşikte devre kesici ve fan refleksi üretir.'
  },
  {
    id: 'dht22',
    name: 'DHT22',
    displayName: 'DHT22 Sıcaklık & Nem',
    kind: 'sensor',
    category: 'İklim / Termal',
    protocol: 'digital',
    protocolLabel: 'Tek-Hat Dijital',
    unit: '°C',
    min: 0,
    max: 85,
    defaultValue: 26,
    dangerDirection: 'high',
    warnThreshold: 40,
    criticalThreshold: 58,
    weight: 1.0,
    axis: 'y',
    keywords: ['dht22', 'dht11', 'sıcaklık', 'sicaklik', 'temp', 'temperature', 'termal', 'ısı', 'isi', 'nem', 'ds18b20', 'lm35'],
    summary: 'Ortam sıcaklığını ölçer; aşırı ısınmada fan/soğutma ve koruma kapısını çalıştırır.'
  },
  {
    id: 'bme280',
    name: 'BME280',
    displayName: 'BME280 Basınç & Sıcaklık',
    kind: 'sensor',
    category: 'İklim / Barometre',
    protocol: 'i2c',
    i2cAddress: '0x76',
    protocolLabel: 'I2C (0x76)',
    unit: 'hPa',
    min: 950,
    max: 1060,
    defaultValue: 1013,
    dangerDirection: 'band',
    warnThreshold: 1032,
    criticalThreshold: 1045,
    weight: 0.85,
    axis: 'y',
    keywords: ['bme280', 'bmp280', 'bmp180', 'basınç', 'basinc', 'pressure', 'barometre', 'irtifa'],
    summary: 'I2C atmosfer basıncı ve iklim değişimini WERR düzlemine aktarır.'
  },
  {
    id: 'mpu6050',
    name: 'MPU6050',
    displayName: 'MPU6050 IMU (Eğim / Titreşim)',
    kind: 'sensor',
    category: 'Hareket / Denge',
    protocol: 'i2c',
    i2cAddress: '0x68',
    protocolLabel: 'I2C (0x68)',
    unit: '°',
    min: -90,
    max: 90,
    defaultValue: 4,
    dangerDirection: 'abs',
    warnThreshold: 28,
    criticalThreshold: 48,
    weight: 1.15,
    axis: 'y',
    keywords: ['mpu6050', 'mpu9250', 'imu', 'jiroskop', 'gyro', 'ivme', 'accel', 'eğim', 'egim', 'titreşim', 'titresim', 'denge', 'lsm303'],
    summary: 'Eğim ve titreşim sapmasını ölçer; yanal denge (lateral_bias) ve devrilme korumasını besler.'
  },
  {
    id: 'ldr',
    name: 'LDR',
    displayName: 'LDR Işık Sensörü',
    kind: 'sensor',
    category: 'Optik / Işık',
    protocol: 'analog',
    protocolLabel: 'Analog (ADC)',
    unit: 'lux',
    min: 0,
    max: 1000,
    defaultValue: 620,
    dangerDirection: 'low',
    warnThreshold: 320,
    criticalThreshold: 140,
    weight: 0.8,
    axis: 'y',
    keywords: ['ldr', 'ışık', 'isik', 'light', 'foto', 'fotodirenç', 'lux', 'bh1750', 'karanlık'],
    summary: 'Ortam ışık şiddetini okur; karanlıkta aydınlatma/büyüme LED refleksini yönetir.'
  },
  {
    id: 'soil_moisture',
    name: 'Toprak Nem',
    displayName: 'Kapasitif Toprak Nem',
    kind: 'sensor',
    category: 'Tarım / Sera',
    protocol: 'analog',
    protocolLabel: 'Analog (ADC)',
    unit: '%',
    min: 0,
    max: 100,
    defaultValue: 62,
    dangerDirection: 'low',
    warnThreshold: 40,
    criticalThreshold: 22,
    weight: 1.2,
    axis: 'x',
    keywords: ['toprak', 'soil', 'moisture', 'sulama', 'bitki', 'sera', 'nem sensörü'],
    summary: 'Toprak nemi kuruluk eşiğinin altına düştüğünde su pompası refleksini tetikler.'
  },
  {
    id: 'pir',
    name: 'HC-SR501 PIR',
    displayName: 'HC-SR501 Hareket (PIR)',
    kind: 'sensor',
    category: 'Güvenlik / Varlık',
    protocol: 'digital',
    protocolLabel: 'Dijital (HIGH/LOW)',
    unit: 'algı',
    min: 0,
    max: 1,
    step: 1,
    defaultValue: 0,
    dangerDirection: 'high',
    warnThreshold: 0.5,
    criticalThreshold: 0.8,
    weight: 1.1,
    axis: 'x',
    keywords: ['pir', 'hc-sr501', 'hareket', 'motion', 'insan', 'varlık', 'radar'],
    summary: 'Kızılötesi hareket algıladığında alarm, ışık veya güvenlik kilidini devreye alır.'
  },
  {
    id: 'ir_line',
    name: 'TCRT5000 IR',
    displayName: 'TCRT5000 Çizgi / Kızılötesi',
    kind: 'sensor',
    category: 'Robotik / Çizgi',
    protocol: 'analog',
    protocolLabel: 'Analog / Dijital',
    unit: 'sapma',
    min: -100,
    max: 100,
    defaultValue: 0,
    dangerDirection: 'abs',
    warnThreshold: 45,
    criticalThreshold: 78,
    weight: 1.0,
    axis: 'y',
    keywords: ['tcrt5000', 'ir', 'çizgi', 'cizgi', 'line', 'kızılötesi', 'kizilotesi', 'qtr'],
    summary: 'Çizgi sapma yönünü (-100 sol / +100 sağ) WERR yanal düzeltmesine aktarır.'
  },
  {
    id: 'ina219',
    name: 'INA219',
    displayName: 'INA219 Akım & Güç',
    kind: 'sensor',
    category: 'Enerji / Koruma',
    protocol: 'i2c',
    i2cAddress: '0x40',
    protocolLabel: 'I2C (0x40)',
    unit: 'A',
    min: 0,
    max: 5,
    step: 0.1,
    defaultValue: 1.1,
    dangerDirection: 'high',
    warnThreshold: 2.8,
    criticalThreshold: 3.9,
    weight: 1.35,
    axis: 'x',
    keywords: ['ina219', 'acs712', 'akım', 'akim', 'current', 'voltaj', 'gerilim', 'güç', 'guc', 'pil', 'batarya'],
    summary: 'Motor veya hat akımını izler; aşırı yükte devre kesici röleyi milisaniyede açar.'
  },
  {
    id: 'sound_mic',
    name: 'KY-037 Ses',
    displayName: 'KY-037 Akustik / Mikrofon',
    kind: 'sensor',
    category: 'Ses / Akustik',
    protocol: 'analog',
    protocolLabel: 'Analog (ADC)',
    unit: 'dB',
    min: 20,
    max: 120,
    defaultValue: 42,
    dangerDirection: 'high',
    warnThreshold: 75,
    criticalThreshold: 95,
    weight: 0.9,
    axis: 'y',
    keywords: ['ky-037', 'ky037', 'ses', 'sound', 'mikrofon', 'mic', 'akustik', 'gürültü', 'desibel'],
    summary: 'Ani ses veya akustik patlama tespitinde refleks tepkisi oluşturur.'
  },

  // ==================== AKTÜATÖRLER / MOTORLAR ====================
  {
    id: 'l298n_motor',
    name: 'L298N DC Motor',
    displayName: 'L298N Çift DC Motor Sürücü',
    kind: 'actuator',
    actuatorType: 'dc_motor',
    category: 'Hareket / Sürüş',
    protocol: 'pwm_hbridge',
    protocolLabel: 'PWM + H-Bridge (4 Pin)',
    werrChannel: 'choice+score',
    keywords: ['l298n', 'l293d', 'dc motor', 'motor', 'tekerlek', 'sürücü', 'surucu', 'drive', 'tb6612', 'robot motor'],
    summary: 'WERR 4-Tier Choice (İleri/Sol/Sağ/Acil Geri) + Score ile PWM hızını dinamik yönetir.'
  },
  {
    id: 'sg90_servo',
    name: 'SG90 Servo',
    displayName: 'SG90 / MG996R Servo Motor',
    kind: 'actuator',
    actuatorType: 'servo',
    category: 'Açı / Yönlendirme',
    protocol: 'pwm',
    protocolLabel: 'PWM (50 Hz Servo)',
    werrChannel: 'score+choice',
    keywords: ['sg90', 'mg996', 'servo', 'dümen', 'dumen', 'kol', 'kanat', 'açı', 'aci', 'pan', 'tilt'],
    summary: 'WERR kuadrant enerjisi ve risk skoruna göre 0°–180° arasında yumuşak açı üretir.'
  },
  {
    id: 'relay_cutoff',
    name: 'Röle Modülü',
    displayName: 'Güvenlik / Güç Rölesi (5V)',
    kind: 'actuator',
    actuatorType: 'relay',
    category: 'Güç / Koruma',
    protocol: 'digital',
    protocolLabel: 'Dijital Çıkış (NO/NC)',
    werrChannel: 'noul',
    keywords: ['röle', 'role', 'relay', 'şalter', 'salter', 'kesici', 'valf', 'vana', 'solenoid', 'kilit'],
    summary: 'WERR noul (bool) refleks kapısıyla gücü anında keser veya bağlı yükü devreye alır.'
  },
  {
    id: 'water_pump',
    name: 'Su Pompası',
    displayName: '12V Su Pompası (Röle/MOSFET)',
    kind: 'actuator',
    actuatorType: 'pump',
    category: 'Tarım / Sıvı',
    protocol: 'pwm',
    protocolLabel: 'MOSFET PWM / Röle',
    werrChannel: 'noul+score',
    keywords: ['pompa', 'pump', 'su pompası', 'sulama motoru', 'sıvı'],
    summary: 'Nem/seviye riski eşiği geçtiğinde akış oranını WERR skoruyla düzenler.'
  },
  {
    id: 'cooling_fan',
    name: 'PWM Fan',
    displayName: 'Egzoz / Soğutma Fanı (PWM)',
    kind: 'actuator',
    actuatorType: 'fan',
    category: 'Havalandırma',
    protocol: 'pwm',
    protocolLabel: 'PWM (0–255)',
    werrChannel: 'score',
    keywords: ['fan', 'pervane', 'soğutma', 'sogutma', 'havalandırma', 'egzoz', 'bldc'],
    summary: 'Sıcaklık veya gaz riskine bağlı olarak WERR skoruyla devir hızını %0–%100 ayarlar.'
  },
  {
    id: 'buzzer_alarm',
    name: 'Aktif Buzzer',
    displayName: 'Buzzer / Sesli Alarm',
    kind: 'actuator',
    actuatorType: 'buzzer',
    category: 'Uyarı / Ses',
    protocol: 'pwm',
    protocolLabel: 'Dijital / Tone PWM',
    werrChannel: 'noul',
    keywords: ['buzzer', 'alarm', 'siren', 'hoparlör', 'bip', 'uyarı'],
    summary: 'WERR noul tetiklendiğinde veya Tier-3 acil durumda sesli uyarı verir.'
  },
  {
    id: 'rgb_led',
    name: 'RGB / Durum LED',
    displayName: 'Durum & Büyüme LED (PWM)',
    kind: 'actuator',
    actuatorType: 'led',
    category: 'Görsel / Aydınlatma',
    protocol: 'pwm',
    protocolLabel: 'PWM (RGB / Dimmer)',
    werrChannel: 'choice+score',
    keywords: ['led', 'rgb', 'neopixel', 'ws2812', 'lamba', 'aydınlatma', 'fener'],
    summary: 'WERR karar katmanına göre renk (Yeşil/Amber/Turuncu/Kırmızı) ve parlaklık ayarlar.'
  },
  {
    id: 'stepper_nema',
    name: 'NEMA17 Step Motor',
    displayName: 'NEMA17 Step Motor (A4988)',
    kind: 'actuator',
    actuatorType: 'stepper',
    category: 'Hassas Konum',
    protocol: 'digital_pair',
    protocolLabel: 'STEP / DIR Dijital',
    werrChannel: 'choice+score',
    keywords: ['step', 'stepper', 'nema', 'a4988', 'drv8825', 'cnc', 'lineer', 'aktüatör'],
    summary: 'STEP/DIR darbeleriyle WERR yön seçimi ve hız skoru doğrultusunda konumlanır.'
  }
];

export const PROJECT_TEMPLATES = {
  obstacle_robot: {
    id: 'obstacle_robot',
    name: '🤖 Engelden Kaçan Robot',
    platform: 'arduino_uno',
    seed: 'game_combat',
    profile: 'obstacle_reflex',
    policy: 'Önde engel 22 cm altına inerse acil dur ve geri manevra yap, 55 cm altında eğime göre sola veya sağa kaçın.',
    components: ['hc_sr04', 'mpu6050', 'l298n_motor', 'sg90_servo', 'buzzer_alarm']
  },
  gas_fire_guard: {
    id: 'gas_fire_guard',
    name: '🔥 Gaz & Yangın Güvenlik',
    platform: 'esp32',
    seed: 'iot_safety',
    profile: 'esp32_canonical',
    policy: 'Gaz 600 ppm veya sıcaklık 55 °C üstüne çıkarsa röleyi anında kes, egzoz fanını %100 aç ve alarm çal.',
    components: ['mq2', 'dht22', 'relay_cutoff', 'cooling_fan', 'buzzer_alarm', 'rgb_led']
  },
  smart_greenhouse: {
    id: 'smart_greenhouse',
    name: '🌱 Otonom Akıllı Sera',
    platform: 'raspberry_pi',
    seed: 'risk_evaluator',
    profile: 'bionic_kinematics',
    policy: 'Toprak nemi düşerse su pompasını kademeli çalıştır, ışık azalırsa büyüme LED parlaklığını artır, sıcaklık artarsa havalandırma servosunu aç.',
    components: ['soil_moisture', 'ldr', 'dht22', 'water_pump', 'rgb_led', 'sg90_servo']
  },
  industrial_guard: {
    id: 'industrial_guard',
    name: '🏭 Endüstriyel Titreşim & Akım',
    platform: 'mqtt_iot',
    seed: 'financial_risk',
    profile: 'esp32_canonical',
    policy: 'Akım 3.8 A üstüne çıkar veya titreşim/eğim sapması kritik seviyeye ulaşırsa acil durdurma rölesini aç ve MQTT alarmı yayınla.',
    components: ['ina219', 'mpu6050', 'relay_cutoff', 'rgb_led', 'buzzer_alarm']
  }
};

/**
 * Smart Component Detector:
 * Matches catalog items by exact/fuzzy Turkish & English keywords OR synthesizes
 * a brand-new custom sensor/actuator profile for unknown typed names!
 */
export function detectComponentFromQuery(rawQuery) {
  const q = (rawQuery || '').trim();
  if (!q) return null;
  const lower = q.toLowerCase();

  // 1. Direct or keyword match in catalog
  let best = null;
  let bestScore = 0;

  for (const item of HARDWARE_CATALOG) {
    let score = 0;
    const nameL = item.name.toLowerCase();
    const dispL = item.displayName.toLowerCase();
    if (nameL === lower || item.id === lower) score = 100;
    else if (nameL.includes(lower) || lower.includes(nameL)) score = 85;
    else if (dispL.includes(lower)) score = 70;
    else {
      for (const kw of item.keywords) {
        if (lower === kw) {
          score = Math.max(score, 90);
        } else if (lower.includes(kw) || kw.includes(lower)) {
          score = Math.max(score, 62 + Math.min(kw.length, 15));
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (best && bestScore >= 60) {
    return { matchedCatalog: true, confidence: Math.min(99, bestScore), template: best };
  }

  // 2. Smart Heuristic Synthesis for ANY arbitrary sensor / motor / actuator name!
  const actuatorHints = [
    'motor', 'servo', 'röle', 'role', 'relay', 'pompa', 'pump', 'fan', 'led',
    'lamba', 'valf', 'vana', 'buzzer', 'siren', 'alarm', 'hoparlör', 'kilit',
    'aktüatör', 'aktuator', 'stepper', 'step', 'bldc', 'esc', 'ısıtıcı', 'isitici',
    'ekran', 'display', 'solenoid', 'şalter', 'salter', 'pervane', 'kol', 'piston'
  ];

  const isActuator = actuatorHints.some((h) => lower.includes(h));

  if (isActuator) {
    let actuatorType = 'relay';
    let protocol = 'digital';
    let protocolLabel = 'Dijital Çıkış';
    let werrChannel = 'noul';

    if (/servo|kol|dümen|dumen|açı|aci|piston/.test(lower)) {
      actuatorType = 'servo';
      protocol = 'pwm';
      protocolLabel = 'PWM (50 Hz)';
      werrChannel = 'score+choice';
    } else if (/step|nema|cnc|lineer/.test(lower)) {
      actuatorType = 'stepper';
      protocol = 'digital_pair';
      protocolLabel = 'STEP / DIR';
      werrChannel = 'choice+score';
    } else if (/motor|bldc|esc|teker/.test(lower)) {
      actuatorType = 'dc_motor';
      protocol = 'pwm_hbridge';
      protocolLabel = 'PWM + H-Bridge';
      werrChannel = 'choice+score';
    } else if (/fan|pervane|soğut|sogut/.test(lower)) {
      actuatorType = 'fan';
      protocol = 'pwm';
      protocolLabel = 'PWM (0–255)';
      werrChannel = 'score';
    } else if (/pompa|pump/.test(lower)) {
      actuatorType = 'pump';
      protocol = 'pwm';
      protocolLabel = 'MOSFET PWM';
      werrChannel = 'noul+score';
    } else if (/led|lamba|ışık|isik/.test(lower)) {
      actuatorType = 'led';
      protocol = 'pwm';
      protocolLabel = 'PWM Dimmer';
      werrChannel = 'choice+score';
    } else if (/buzzer|alarm|siren/.test(lower)) {
      actuatorType = 'buzzer';
      protocol = 'pwm';
      protocolLabel = 'Tone PWM';
      werrChannel = 'noul';
    }

    return {
      matchedCatalog: false,
      confidence: 84,
      template: {
        id: 'custom_' + lower.replace(/[^a-z0-9]+/g, '_').slice(0, 20),
        name: q,
        displayName: `${q} (Özel Aktüatör)`,
        kind: 'actuator',
        actuatorType,
        category: 'Otomatik Algılanan Çıkış',
        protocol,
        protocolLabel,
        werrChannel,
        keywords: [lower],
        summary: `WERR System-1 (${werrChannel}) çıkışı üzerinden otomatik sürülen özel aktüatör.`
      }
    };
  }

  // Synthesize Custom Sensor
  let unit = 'birim';
  let min = 0;
  let max = 100;
  let defaultValue = 25;
  let dangerDirection = 'high';
  let warnThreshold = 60;
  let criticalThreshold = 82;
  let protocol = 'analog';
  let protocolLabel = 'Analog (ADC)';
  let category = 'Otomatik Algılanan Sensör';
  let axis = 'x';

  if (/mesafe|uzaklık|uzaklik|cm|mm|lidar|sonar|engel/.test(lower)) {
    unit = 'cm'; min = 0; max = 200; defaultValue = 90;
    dangerDirection = 'low'; warnThreshold = 55; criticalThreshold = 20;
    protocol = 'digital_pair'; protocolLabel = 'Dijital / Pulse'; category = 'Mesafe';
  } else if (/sıcak|sicak|ısı|isi|temp|term/.test(lower)) {
    unit = '°C'; min = -10; max = 100; defaultValue = 25;
    warnThreshold = 45; criticalThreshold = 65; axis = 'y'; category = 'Termal';
  } else if (/basınç|basinc|baro|bmp|bme|kpa|hpa/.test(lower)) {
    unit = 'hPa'; min = 900; max = 1100; defaultValue = 1013;
    dangerDirection = 'high'; warnThreshold = 1040; criticalThreshold = 1065;
    protocol = 'i2c'; protocolLabel = 'I2C'; axis = 'y'; category = 'Basınç';
  } else if (/gaz|duman|co2|voc|hava|mq/.test(lower)) {
    unit = 'ppm'; min = 0; max = 1000; defaultValue = 140;
    warnThreshold = 400; criticalThreshold = 650; category = 'Gaz / Hava';
  } else if (/su|seviye|nem|yağmur|yagmur|ph|tds/.test(lower)) {
    unit = '%'; min = 0; max = 100; defaultValue = 45;
    warnThreshold = 70; criticalThreshold = 88; category = 'Sıvı / Nem';
  } else if (/akım|akim|volt|gerilim|pil|batarya|watt/.test(lower)) {
    unit = 'V'; min = 0; max = 24; defaultValue = 12;
    dangerDirection = 'low'; warnThreshold = 10.5; criticalThreshold = 9.2; category = 'Enerji';
  } else if (/ışık|isik|uv|lux|renk|rgb/.test(lower)) {
    unit = 'lux'; min = 0; max = 1000; defaultValue = 500;
    dangerDirection = 'low'; warnThreshold = 250; criticalThreshold = 100; axis = 'y'; category = 'Optik';
  } else if (/ağırlık|agirlik|yük|yuk|hx711|kuvvet|basma|fsr/.test(lower)) {
    unit = 'kg'; min = 0; max = 50; defaultValue = 8;
    warnThreshold = 30; criticalThreshold = 42; category = 'Kuvvet / Yük';
  }

  return {
    matchedCatalog: false,
    confidence: 82,
    template: {
      id: 'custom_' + lower.replace(/[^a-z0-9]+/g, '_').slice(0, 20),
      name: q,
      displayName: `${q} (Özel Sensör)`,
      kind: 'sensor',
      category,
      protocol,
      protocolLabel,
      unit,
      min,
      max,
      defaultValue,
      dangerDirection,
      warnThreshold,
      criticalThreshold,
      weight: 1.0,
      axis,
      keywords: [lower],
      summary: `Doğal adından otomatik profillenen sensör (${unit}) — WERR Domain Projector'a bağlı.`
    }
  };
}

/**
 * Assigns non-overlapping pins for a target platform.
 */
export function assignPinsForPlatform(components, platformId) {
  const plat = PLATFORMS[platformId] || PLATFORMS.arduino_uno;
  let dIdx = 0;
  let pIdx = 0;
  let aIdx = 0;

  const nextDigital = () => plat.digitalPins[dIdx++ % plat.digitalPins.length];
  const nextPwm = () => plat.pwmPins[pIdx++ % plat.pwmPins.length];
  const nextAnalog = () => plat.analogPins[aIdx++ % plat.analogPins.length];

  return components.map((comp) => {
    let pin = '';
    if (comp.protocol === 'i2c') {
      pin = `${plat.i2cBus} [${comp.i2cAddress || '0x48'}]`;
    } else if (comp.protocol === 'analog') {
      pin = nextAnalog();
    } else if (comp.protocol === 'pwm') {
      pin = nextPwm();
    } else if (comp.protocol === 'pwm_hbridge') {
      const enA = nextPwm();
      const enB = nextPwm();
      const in1 = nextDigital();
      const in2 = nextDigital();
      pin = `ENA:${enA} ENB:${enB} DIR:${in1}/${in2}`;
    } else if (comp.protocol === 'digital_pair') {
      const p1 = nextDigital();
      const p2 = nextDigital();
      pin = comp.kind === 'sensor' ? `TRIG:${p1} ECHO:${p2}` : `STEP:${p1} DIR:${p2}`;
    } else {
      pin = nextDigital();
    }
    return { ...comp, pin };
  });
}

/**
 * Domain Projector (Phi_D):
 * Converts all live sensor readings into normalized risk contributions,
 * complex plane coordinates (state_x, state_y), net_risk, tier_risk, and lateral_bias.
 */
export function projectSensorsToWerr(sensors) {
  if (!sensors.length) {
    return {
      state_x: 0.0,
      state_y: 0.0,
      net_risk: -0.9,
      tier_risk: -0.85,
      lateral_bias: 0.0,
      dominantSensor: null,
      sensorRisks: []
    };
  }

  let weightedRiskSum = 0;
  let maxRisk01 = 0;
  let totalWeight = 0;
  let stateX = 0;
  let stateY = 0;
  let lateralBias = 0;
  let dominantSensor = null;
  const sensorRisks = [];

  for (const s of sensors) {
    const span = Math.max(1e-5, s.max - s.min);
    let risk01 = 0; // 0 = totally safe, 1 = extreme hazard

    if (s.dangerDirection === 'low') {
      // Lower value -> higher risk (e.g. distance, soil moisture, light)
      if (s.value <= s.criticalThreshold) {
        const sub = (s.criticalThreshold - s.value) / Math.max(1e-5, s.criticalThreshold - s.min);
        risk01 = 0.78 + 0.22 * Math.min(1, Math.max(0, sub));
      } else if (s.value <= s.warnThreshold) {
        const sub = (s.warnThreshold - s.value) / Math.max(1e-5, s.warnThreshold - s.criticalThreshold);
        risk01 = 0.35 + 0.43 * Math.min(1, Math.max(0, sub));
      } else {
        const sub = (s.max - s.value) / Math.max(1e-5, s.max - s.warnThreshold);
        risk01 = 0.35 * Math.min(1, Math.max(0, sub));
      }
    } else if (s.dangerDirection === 'abs') {
      const absVal = Math.abs(s.value);
      if (absVal >= s.criticalThreshold) {
        risk01 = 0.78 + 0.22 * Math.min(1, (absVal - s.criticalThreshold) / Math.max(1e-5, s.max - s.criticalThreshold));
      } else if (absVal >= s.warnThreshold) {
        risk01 = 0.35 + 0.43 * ((absVal - s.warnThreshold) / Math.max(1e-5, s.criticalThreshold - s.warnThreshold));
      } else {
        risk01 = 0.35 * (absVal / Math.max(1e-5, s.warnThreshold));
      }
      lateralBias += (s.value / Math.max(1, s.max)) * 1.4;
    } else if (s.dangerDirection === 'band') {
      const mid = (s.min + s.max) / 2;
      const dev = Math.abs(s.value - mid) / (span / 2);
      risk01 = Math.min(1, dev);
    } else {
      // Higher value -> higher risk (e.g. gas, temperature, current, PIR)
      if (s.value >= s.criticalThreshold) {
        const sub = (s.value - s.criticalThreshold) / Math.max(1e-5, s.max - s.criticalThreshold);
        risk01 = 0.78 + 0.22 * Math.min(1, Math.max(0, sub));
      } else if (s.value >= s.warnThreshold) {
        const sub = (s.value - s.warnThreshold) / Math.max(1e-5, s.criticalThreshold - s.warnThreshold);
        risk01 = 0.35 + 0.43 * Math.min(1, Math.max(0, sub));
      } else {
        const sub = (s.value - s.min) / Math.max(1e-5, s.warnThreshold - s.min);
        risk01 = 0.35 * Math.min(1, Math.max(0, sub));
      }
    }

    const w = s.weight || 1.0;
    weightedRiskSum += risk01 * w;
    totalWeight += w;

    if (risk01 > maxRisk01) {
      maxRisk01 = risk01;
      dominantSensor = { ...s, risk01 };
    }

    const normSigned = (risk01 - 0.5) * 2.4;
    if (s.axis === 'y') stateY += normSigned * w;
    else stateX += normSigned * w;

    sensorRisks.push({ id: s.instanceId, name: s.name, value: s.value, unit: s.unit, risk01 });
  }

  // Blend average risk with worst-case critical sensor (safety-first fusion)
  const avgRisk = weightedRiskSum / Math.max(1e-5, totalWeight);
  const fusedRisk01 = Math.min(1, 0.35 * avgRisk + 0.65 * maxRisk01);

  // Map fusedRisk01 [0, 1] -> net_risk [-1.2, +2.6] and tier_risk [-0.95, +3.0]
  const net_risk = -1.2 + fusedRisk01 * 3.8;
  const tier_risk = -0.95 + fusedRisk01 * 3.95;

  return {
    state_x: stateX / Math.max(1, totalWeight),
    state_y: stateY / Math.max(1, totalWeight),
    net_risk,
    tier_risk,
    lateral_bias: lateralBias,
    fusedRisk01,
    dominantSensor,
    sensorRisks
  };
}

/**
 * Translates WERR System-1 outputs (noul, choice, score) into concrete commands
 * for every active actuator/motor in the workspace.
 */
export function computeActuatorCommands(actuators, metrics, choice, projection) {
  const tier = choice.choice_idx; // 0: Safe/Forward, 1: Caution/Left, 2: Evade/Right, 3: Emergency/Stop
  const score01 = Math.min(1, Math.max(0, metrics.hazard_score / 3.0));
  const triggered = metrics.reflex_triggered;
  const speedPct = tier === 3 ? 0 : Math.round((1 - score01 * 0.65) * 100);
  const severityPct = Math.round(score01 * 100);

  return actuators.map((act) => {
    switch (act.actuatorType) {
      case 'dc_motor': {
        if (tier === 3 || triggered && score01 > 0.72) {
          return {
            ...act,
            stateLabel: 'ACİL DUR / GERİ KAÇIŞ',
            badge: 'danger',
            pwm: 0,
            rpmVisual: -35,
            direction: 'REV',
            detail: `PWM: 0→140 (Geri) · Tier 3`
          };
        }
        if (tier === 2) {
          return {
            ...act,
            stateLabel: `SAĞA KAÇIN (%${Math.max(40, speedPct)})`,
            badge: 'warn',
            pwm: Math.round((Math.max(40, speedPct) / 100) * 255),
            rpmVisual: 55,
            direction: 'RIGHT',
            detail: `Sol: +%${Math.max(45, speedPct)} / Sağ: -%30`
          };
        }
        if (tier === 1) {
          return {
            ...act,
            stateLabel: `YAVAŞLA / SOLA (%${Math.max(50, speedPct)})`,
            badge: 'caution',
            pwm: Math.round((Math.max(50, speedPct) / 100) * 255),
            rpmVisual: 70,
            direction: 'LEFT',
            detail: `Sol: %35 / Sağ: +%${Math.max(55, speedPct)}`
          };
        }
        return {
          ...act,
          stateLabel: `İLERİ SEYİR (%${Math.max(70, speedPct)})`,
          badge: 'safe',
          pwm: Math.round((Math.max(70, speedPct) / 100) * 255),
          rpmVisual: 110,
          direction: 'FWD',
          detail: `PWM: ${Math.round((Math.max(70, speedPct) / 100) * 255)}/255 · Tier 0`
        };
      }

      case 'servo': {
        // Angle driven by tier + quadrant asymmetry + lateral bias
        const baseAngles = [90, 52, 128, 165];
        const quadTilt = (metrics.quad_ratios[1] - metrics.quad_ratios[0]) * 35;
        const angle = Math.round(
          Math.max(10, Math.min(170, baseAngles[tier] + quadTilt + (projection.lateral_bias || 0) * 18))
        );
        return {
          ...act,
          stateLabel: `HEDEF AÇI: ${angle}°`,
          badge: tier >= 3 ? 'danger' : tier >= 2 ? 'warn' : 'safe',
          angle,
          detail: `PWM: ${Math.round(500 + (angle / 180) * 2000)} µs · Q${metrics.dominant_quad + 1}`
        };
      }

      case 'relay': {
        const cut = triggered || tier === 3;
        return {
          ...act,
          stateLabel: cut ? 'KESİCİ AKTİF (AÇIK)' : 'NORMAL İLETİM (RÖLE BEKLEMEDE)',
          badge: cut ? 'danger' : 'safe',
          isOpen: cut,
          detail: `noul=${triggered ? 'TRUE' : 'FALSE'} · P=${(metrics.noul_prob * 100).toFixed(0)}%`
        };
      }

      case 'pump': {
        const active = triggered || tier >= 2;
        const duty = active ? Math.max(45, severityPct) : (tier === 1 ? 30 : 0);
        return {
          ...act,
          stateLabel: duty > 0 ? `SULAMA AKTİF (%${duty})` : 'BEKLEMEDE (%0)',
          badge: duty > 60 ? 'warn' : duty > 0 ? 'caution' : 'safe',
          pwm: Math.round((duty / 100) * 255),
          duty,
          detail: `Debi PWM: ${Math.round((duty / 100) * 255)}/255`
        };
      }

      case 'fan': {
        const duty = tier === 0 ? Math.max(15, Math.round(severityPct * 0.4)) : Math.min(100, Math.max(45, severityPct + 15));
        return {
          ...act,
          stateLabel: `DEVİR: %${duty}`,
          badge: duty > 75 ? 'danger' : duty > 45 ? 'warn' : 'safe',
          pwm: Math.round((duty / 100) * 255),
          rpmVisual: duty * 1.4,
          detail: `PWM: ${Math.round((duty / 100) * 255)}/255 · Hazard ${metrics.hazard_score.toFixed(2)}`
        };
      }

      case 'buzzer': {
        const on = triggered || tier === 3;
        const freq = tier === 3 ? 2800 : 1400;
        return {
          ...act,
          stateLabel: on ? `ALARM ÇALIYOR (${freq} Hz)` : 'SESSİZ',
          badge: on ? 'danger' : 'safe',
          active: on,
          freq,
          detail: on ? `noul=TRUE · Acil Uyarı` : `Bekleme modu`
        };
      }

      case 'led': {
        const colors = [
          { hex: '#10b981', name: 'YEŞİL (Güvenli)' },
          { hex: '#38bdf8', name: 'MAVİ (Dikkat)' },
          { hex: '#f59e0b', name: 'AMBER (Kaçınma)' },
          { hex: '#ef4444', name: 'KIRMIZI (Kritik)' }
        ];
        const c = colors[tier];
        const brightness = Math.min(100, Math.max(25, Math.round(30 + score01 * 70)));
        return {
          ...act,
          stateLabel: `${c.name} · %${brightness}`,
          badge: tier === 3 ? 'danger' : tier === 2 ? 'warn' : tier === 1 ? 'caution' : 'safe',
          color: c.hex,
          brightness,
          detail: `Tier ${tier} · PWM ${Math.round((brightness / 100) * 255)}`
        };
      }

      case 'stepper': {
        const steps = tier === 3 ? 0 : tier === 2 ? -200 : tier === 1 ? 100 : 400;
        return {
          ...act,
          stateLabel: steps === 0 ? 'KİLİTLİ (0 adım/sn)' : `${steps > 0 ? '+' : ''}${steps} adım/sn`,
          badge: tier === 3 ? 'danger' : tier >= 1 ? 'caution' : 'safe',
          rpmVisual: steps / 4,
          detail: `DIR=${steps >= 0 ? 'CW' : 'CCW'} · Tier ${tier}`
        };
      }

      default:
        return {
          ...act,
          stateLabel: triggered ? 'TETİKLENDİ' : 'NORMAL',
          badge: triggered ? 'danger' : 'safe',
          detail: `Score: ${score01.toFixed(2)}`
        };
    }
  });
}

/**
 * System-2 Natural Language Policy Compiler:
 * Reads Turkish/English goal text + active sensors and automatically selects
 * the optimal Canonical WERR Seed, WerrConfig Profile, and sensitivity threshold.
 */
export function compileNaturalLanguagePolicy(policyText, sensors, platformId) {
  const txt = (policyText || '').toLowerCase();
  const sensorIds = sensors.map((s) => s.id).join(' ');

  let seedId = 'universal_cusp';
  let profileId = PLATFORMS[platformId]?.defaultProfile || 'obstacle_reflex';
  let threshold = 0.50;
  const notes = [];

  if (/gaz|duman|yangın|yangin|alev|zehir|acil kes|güvenlik|guvenlik/.test(txt) || /mq2/.test(sensorIds)) {
    seedId = 'iot_safety';
    threshold = 0.44;
    notes.push('Gaz/yangın güvenliği algılandı → WERR_SEED_IOT_SAFETY (eşik 0.44)');
  } else if (/akım|akim|voltaj|kısa devre|devre kes|aşırı yük|asiri yuk/.test(txt) || /ina219/.test(sensorIds)) {
    seedId = 'financial_risk';
    threshold = 0.46;
    notes.push('Enerji/aşırı yük koruması → WERR_SEED_FINANCIAL_RISK (devre kesici)');
  } else if (/engel|kaçın|kacin|robot|mesafe|çarpma|carpma|ultrasonik/.test(txt) || /hc_sr04|vl53l0x/.test(sensorIds)) {
    seedId = 'game_combat';
    profileId = platformId === 'arduino_uno' ? 'obstacle_reflex' : profileId;
    threshold = 0.48;
    notes.push('Engelden kaçınma dinamiği → WERR_SEED_GAME_COMBAT + Cadence Bifurcation');
  } else if (/sera|sulama|toprak|bitki|ışık|isik|fan|sıcaklık|sicaklik|yumuşak|kademeli/.test(txt) || /soil_moisture|ldr/.test(sensorIds)) {
    seedId = 'risk_evaluator';
    profileId = 'bionic_kinematics';
    threshold = 0.52;
    notes.push('Kademeli iklim/sera kontrolü → WERR_SEED_RISK_EVALUATOR (yumuşak gradyan)');
  } else if (/titreşim|titresim|anomali|sarsıntı/.test(txt)) {
    seedId = 'ecommerce_fraud';
    threshold = 0.47;
    notes.push('Anomali/titreşim takibi → WERR_SEED_ECOMMERCE_FRAUD');
  } else if (/yönlendir|rota|çizgi|cizgi|kavşak|kavsak/.test(txt)) {
    seedId = 'smart_router';
    profileId = 'market_router';
    notes.push('Çoklu yönlendirme → WERR_SEED_SMART_ROUTER');
  }

  if (/hassas|hemen|anında|aninda|sıkı|siki/.test(txt)) {
    threshold = Math.max(0.35, threshold - 0.08);
    notes.push(`Hassas refleks modu → eşik ${threshold.toFixed(2)} değerine çekildi`);
  } else if (/rahat|tolerans|gecikmeli/.test(txt)) {
    threshold = Math.min(0.68, threshold + 0.08);
    notes.push(`Toleranslı mod → eşik ${threshold.toFixed(2)} değerine yükseltildi`);
  }

  // Extract explicit numeric threshold hints if present (e.g., "25 cm", "500 ppm")
  const numMatch = txt.match(/(\d+(?:\.\d+)?)\s*(cm|mm|ppm|°c|c|%|a|v|lux)/i);
  if (numMatch && sensors.length) {
    const val = parseFloat(numMatch[1]);
    const unitHint = numMatch[2].toLowerCase().replace('c', '°c');
    const target = sensors.find((s) => s.unit.toLowerCase() === unitHint) || sensors[0];
    if (target && val >= target.min && val <= target.max) {
      notes.push(`"${target.name}" kritik eşiği → ${val} ${target.unit} olarak güncellendi`);
      return { seedId, profileId, threshold, notes, updatedSensorThreshold: { instanceId: target.instanceId, criticalThreshold: val } };
    }
  }

  if (!notes.length) {
    notes.push('Genel amaçlı WERR System-1 refleks profili derlendi');
  }

  return { seedId, profileId, threshold, notes, updatedSensorThreshold: null };
}
