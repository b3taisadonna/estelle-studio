export type SdkComponent = {
  id: string;
  name: string;
  version: string;
  group: 'platforms' | 'buildtools' | 'tools' | 'optional';
  sizeMb: number;
  installed: boolean;
  required?: boolean;
  description: string;
};

export const SDK_COMPONENTS: SdkComponent[] = [
  {
    id: 'platform-36',
    name: 'Android SDK Platform 36',
    version: 'API 36',
    group: 'platforms',
    sizeMb: 118,
    installed: false,
    required: true,
    description: 'Android 16 (Baklava) — Betriebssystem-Bibliotheken für compileSdk 36.',
  },
  {
    id: 'platform-35',
    name: 'Android SDK Platform 35',
    version: 'API 35',
    group: 'platforms',
    sizeMb: 110,
    installed: true,
    required: true,
    description: 'Android 15 (Vanilla Ice Cream) — Standard-Plattform für die meisten Projekte.',
  },
  {
    id: 'platform-34',
    name: 'Android SDK Platform 34',
    version: 'API 34',
    group: 'platforms',
    sizeMb: 104,
    installed: true,
    description: 'Android 14 (Upside Down Cake) — für ältere Projekte.',
  },
  {
    id: 'buildtools-35',
    name: 'Android SDK Build-Tools',
    version: '35.0.0',
    group: 'buildtools',
    sizeMb: 62,
    installed: true,
    required: true,
    description: 'aapt2, d8, r8, zipalign und apksigner — erzeugen die APK.',
  },
  {
    id: 'buildtools-34',
    name: 'Android SDK Build-Tools',
    version: '34.0.0',
    group: 'buildtools',
    sizeMb: 58,
    installed: true,
    description: 'Ältere Build-Tools für Repositories mit fest verdrahteter Version.',
  },
  {
    id: 'platform-tools',
    name: 'SDK Platform-Tools',
    version: '35.0.2',
    group: 'tools',
    sizeMb: 14,
    installed: true,
    required: true,
    description: 'ADB und Fastboot — Kommunikation mit Geräten und Emulatoren.',
  },
  {
    id: 'cmdline-tools',
    name: 'Android SDK Command-line Tools',
    version: '16.0',
    group: 'tools',
    sizeMb: 122,
    installed: true,
    required: true,
    description: 'sdkmanager, avdmanager und apkanalyzer für das Terminal.',
  },
  {
    id: 'emulator',
    name: 'Android Emulator',
    version: '35.4.9',
    group: 'tools',
    sizeMb: 402,
    installed: true,
    required: true,
    description: 'Startet virtuelle Geräte (AVDs) für Pixel, Tablet, Wear OS und TV.',
  },
  {
    id: 'ndk',
    name: 'NDK (Side by side)',
    version: '27.2.12479018',
    group: 'optional',
    sizeMb: 1024,
    installed: false,
    description: 'Native Development Kit für C/C++ — nötig für Spiele und native Libraries.',
  },
  {
    id: 'cmake',
    name: 'CMake',
    version: '3.22.1',
    group: 'optional',
    sizeMb: 218,
    installed: false,
    description: 'Build-System für native Teile eines Moduls.',
  },
  {
    id: 'play-services',
    name: 'Google Play Services',
    version: '25.02.30',
    group: 'optional',
    sizeMb: 84,
    installed: false,
    description: 'Bibliotheken für Karten, Push, In-App-Käufe und Play Integrity.',
  },
  {
    id: 'usb-driver',
    name: 'Google USB Driver',
    version: '13.0',
    group: 'optional',
    sizeMb: 9,
    installed: false,
    description: 'Windows-Treiber für physische Geräte per USB.',
  },
  {
    id: 'hypervisor',
    name: 'Android Emulator Hypervisor Driver',
    version: '2.2.0',
    group: 'optional',
    sizeMb: 3,
    installed: false,
    description: 'Hardware-Beschleunigung für flüssige Emulator-Frames.',
  },
];

export const SDK_GROUPS: { id: SdkComponent['group']; title: string; hint: string }[] = [
  { id: 'platforms', title: 'SDK-Plattformen', hint: 'Android-Betriebssystem-Bibliotheken je API-Level' },
  { id: 'buildtools', title: 'SDK Build-Tools', hint: 'aapt2, d8/r8, zipalign, apksigner' },
  { id: 'tools', title: 'SDK Tools', hint: 'Platform-Tools (ADB), Command-line Tools, Emulator' },
  { id: 'optional', title: 'Optionale Pakete', hint: 'NDK, CMake, Play Services, Treiber' },
];

export type DeviceProfile = {
  id: string;
  name: string;
  form: 'phone' | 'tablet' | 'wear' | 'tv';
  api: string;
  density: string;
  resolution: string;
  ram: string;
  abi: string;
};

export const DEVICE_PROFILES: DeviceProfile[] = [
  {
    id: 'pixel-8',
    name: 'Pixel 8',
    form: 'phone',
    api: '35',
    density: '420 dpi',
    resolution: '1080 × 2400',
    ram: '8 GB',
    abi: 'arm64-v8a',
  },
  {
    id: 'pixel-fold',
    name: 'Pixel Fold',
    form: 'tablet',
    api: '35',
    density: '480 dpi',
    resolution: '2208 × 1840',
    ram: '12 GB',
    abi: 'arm64-v8a',
  },
  {
    id: 'wear-5',
    name: 'Wear OS 5 Round',
    form: 'wear',
    api: '34',
    density: '320 dpi',
    resolution: '454 × 454',
    ram: '2 GB',
    abi: 'arm64-v8a',
  },
  {
    id: 'tv-4k',
    name: 'Android TV 4K',
    form: 'tv',
    api: '34',
    density: '320 dpi',
    resolution: '1920 × 1080',
    ram: '3 GB',
    abi: 'x86_64',
  },
];
