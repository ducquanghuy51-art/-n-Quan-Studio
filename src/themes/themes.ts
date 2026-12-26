import type { CustomPalette, ThemeId } from '../game/types';

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  // 3D Scene & Lighting
  bgColor: string;
  fogColor: string;
  tableColor: string;
  boardTopColor: string;
  boardRimColor: string;
  pitFloorColor: string;
  trimColor: string;
  trimEmissive: string;
  trimEmissiveIntensity: number;
  trimMetalness: number;
  trimRoughness: number;
  boardRoughness: number;
  boardMetalness: number;
  stoneStyle: 'pebble' | 'jade' | 'clay' | 'crystal';
  keyLightColor: string;
  keyLightIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  rimLightColor: string;
  rimLightIntensity: number;
  // Default stone palette for this theme
  defaultPalette: CustomPalette;
  // UI Palette (solid/rgba surfaces, zero backdrop-blur over WebGL)
  ui: {
    surface: string;
    surfaceElevated: string;
    border: string;
    textPrimary: string;
    textMuted: string;
    accent: string;
    accentText: string;
    badgeBg: string;
    badgeText: string;
  };
}

export const THEMES: Record<ThemeId, ThemeSpec> = {
  'heritage-wood': {
    id: 'heritage-wood',
    name: 'Gỗ Hương & Đá Cuội',
    subtitle: 'Bàn gỗ chạm khắc truyền thống',
    isDark: true,
    bgColor: '#1a120d',
    fogColor: '#1a120d',
    tableColor: '#241913',
    boardTopColor: '#6d3c22',
    boardRimColor: '#482414',
    pitFloorColor: '#3d1e10',
    trimColor: '#d4a656',
    trimEmissive: '#3a2208',
    trimEmissiveIntensity: 0.12,
    trimMetalness: 0.82,
    trimRoughness: 0.28,
    boardRoughness: 0.52,
    boardMetalness: 0.06,
    stoneStyle: 'pebble',
    keyLightColor: '#ffeed6',
    keyLightIntensity: 2.3,
    hemiSkyColor: '#ffe9cc',
    hemiGroundColor: '#2d1c12',
    hemiIntensity: 0.85,
    rimLightColor: '#ffbe78',
    rimLightIntensity: 1.0,
    defaultPalette: {
      p1Color: '#d6453a',
      p2Color: '#2b8a78',
      mandarinColor: '#e5a93c',
    },
    ui: {
      surface: 'rgba(28, 19, 14, 0.94)',
      surfaceElevated: 'rgba(42, 28, 20, 0.97)',
      border: 'rgba(212, 166, 86, 0.28)',
      textPrimary: '#f9f1e4',
      textMuted: '#c6b199',
      accent: '#d4a656',
      accentText: '#1a110b',
      badgeBg: 'rgba(24, 15, 10, 0.92)',
      badgeText: '#fef3dc',
    },
  },
  'imperial-jade': {
    id: 'imperial-jade',
    name: 'Ngọc Bích Cung Đình',
    subtitle: 'Cẩm thạch trắng & viền vàng đồng',
    isDark: false,
    bgColor: '#162421',
    fogColor: '#162421',
    tableColor: '#1d302c',
    boardTopColor: '#edeae1',
    boardRimColor: '#d2cabd',
    pitFloorColor: '#dbd5c8',
    trimColor: '#c9a145',
    trimEmissive: '#423009',
    trimEmissiveIntensity: 0.14,
    trimMetalness: 0.9,
    trimRoughness: 0.2,
    boardRoughness: 0.24,
    boardMetalness: 0.08,
    stoneStyle: 'jade',
    keyLightColor: '#fffbf0',
    keyLightIntensity: 2.1,
    hemiSkyColor: '#e9f5f0',
    hemiGroundColor: '#2c423b',
    hemiIntensity: 0.95,
    rimLightColor: '#ffe4a3',
    rimLightIntensity: 0.9,
    defaultPalette: {
      p1Color: '#148f6c',
      p2Color: '#b92b45',
      mandarinColor: '#d9a432',
    },
    ui: {
      surface: 'rgba(246, 243, 236, 0.95)',
      surfaceElevated: 'rgba(255, 253, 249, 0.98)',
      border: 'rgba(181, 145, 62, 0.34)',
      textPrimary: '#1a2723',
      textMuted: '#51635c',
      accent: '#157f61',
      accentText: '#f8faf8',
      badgeBg: 'rgba(24, 38, 34, 0.92)',
      badgeText: '#f7f4eb',
    },
  },
  terracotta: {
    id: 'terracotta',
    name: 'Sân Gạch Quê Hương',
    subtitle: 'Gạch đỏ mộc mạc & nét phấn trắng',
    isDark: true,
    bgColor: '#261712',
    fogColor: '#261712',
    tableColor: '#3a231a',
    boardTopColor: '#a64d36',
    boardRimColor: '#7c3422',
    pitFloorColor: '#863b28',
    trimColor: '#f3ede0',
    trimEmissive: '#383228',
    trimEmissiveIntensity: 0.08,
    trimMetalness: 0.04,
    trimRoughness: 0.86,
    boardRoughness: 0.84,
    boardMetalness: 0.02,
    stoneStyle: 'clay',
    keyLightColor: '#ffdfb8',
    keyLightIntensity: 2.35,
    hemiSkyColor: '#ffe8d1',
    hemiGroundColor: '#452418',
    hemiIntensity: 0.9,
    rimLightColor: '#ffb573',
    rimLightIntensity: 0.85,
    defaultPalette: {
      p1Color: '#e8b949',
      p2Color: '#3c7a89',
      mandarinColor: '#f2e8cf',
    },
    ui: {
      surface: 'rgba(42, 24, 18, 0.94)',
      surfaceElevated: 'rgba(58, 33, 25, 0.97)',
      border: 'rgba(243, 237, 224, 0.24)',
      textPrimary: '#fbf5ea',
      textMuted: '#d6beb0',
      accent: '#e89d49',
      accentText: '#23130d',
      badgeBg: 'rgba(38, 20, 14, 0.92)',
      badgeText: '#fff8ec',
    },
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk Crystal',
    subtitle: 'Nền tối viền neon & tinh thể pha lê',
    isDark: true,
    bgColor: '#070b14',
    fogColor: '#070b14',
    tableColor: '#0c1220',
    boardTopColor: '#131b2e',
    boardRimColor: '#0a0f1c',
    pitFloorColor: '#090e1a',
    trimColor: '#22d3ee',
    trimEmissive: '#0891b2',
    trimEmissiveIntensity: 0.95,
    trimMetalness: 0.72,
    trimRoughness: 0.22,
    boardRoughness: 0.34,
    boardMetalness: 0.45,
    stoneStyle: 'crystal',
    keyLightColor: '#dbeafe',
    keyLightIntensity: 1.95,
    hemiSkyColor: '#38bdf8',
    hemiGroundColor: '#1e1b4b',
    hemiIntensity: 0.75,
    rimLightColor: '#c084fc',
    rimLightIntensity: 1.25,
    defaultPalette: {
      p1Color: '#06b6d4',
      p2Color: '#f43f5e',
      mandarinColor: '#f59e0b',
    },
    ui: {
      surface: 'rgba(11, 17, 30, 0.94)',
      surfaceElevated: 'rgba(18, 26, 46, 0.97)',
      border: 'rgba(34, 211, 238, 0.30)',
      textPrimary: '#eef6ff',
      textMuted: '#94a8c4',
      accent: '#22d3ee',
      accentText: '#06101c',
      badgeBg: 'rgba(7, 12, 24, 0.94)',
      badgeText: '#e0f7ff',
    },
  },
};

export const THEME_LIST: ThemeSpec[] = [
  THEMES['heritage-wood'],
  THEMES['imperial-jade'],
  THEMES['terracotta'],
  THEMES['cyberpunk'],
];

export interface ColorSwatch {
  name: string;
  hex: string;
}

export const CURATED_SWATCHES: ColorSwatch[] = [
  { name: 'Đỏ Ruby', hex: '#d63649' },
  { name: 'Ngọc Lục Bảo', hex: '#149674' },
  { name: 'Vàng Hổ Phách', hex: '#e5a22e' },
  { name: 'Xanh Cobalt', hex: '#2868d8' },
  { name: 'Tím Thạch Anh', hex: '#8b46d9' },
  { name: 'Hồng Rose Gold', hex: '#d97b8a' },
  { name: 'Cam San Hô', hex: '#eb6c44' },
  { name: 'Trắng Ngọc Trai', hex: '#ebe7de' },
  { name: 'Đen Obsidian', hex: '#262b36' },
  { name: 'Lam Ngọc Cyan', hex: '#08b2cc' },
  { name: 'Xanh Cẩm Thạch', hex: '#4ca66b' },
  { name: 'Đồng Hoàng Gia', hex: '#b87a3d' },
];

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Auto-calibrates PBR material roughness, metalness, and subtle rim emissive based on stone color
 * luminance and active theme so dark Obsidian or bright Pearl stones always stay legible on any board.
 */
export function calibrateStoneMaterial(hex: string, theme: ThemeSpec) {
  const { l } = hexToHsl(hex);
  const isVeryDark = l < 22;
  const isVeryLight = l > 82;

  if (theme.stoneStyle === 'crystal') {
    return {
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissiveIntensity: isVeryDark ? 0.25 : 0.45,
    };
  }
  if (theme.stoneStyle === 'jade') {
    return {
      roughness: isVeryDark ? 0.16 : 0.2,
      metalness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.12,
      emissiveIntensity: isVeryDark ? 0.1 : 0.06,
    };
  }
  if (theme.stoneStyle === 'clay') {
    return {
      roughness: isVeryLight ? 0.56 : 0.62,
      metalness: 0.04,
      clearcoat: 0.22,
      clearcoatRoughness: 0.45,
      emissiveIntensity: isVeryDark ? 0.08 : 0.02,
    };
  }
  // heritage-wood smooth river pebbles
  return {
    roughness: isVeryDark ? 0.22 : 0.28,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
    emissiveIntensity: isVeryDark ? 0.12 : 0.04,
  };
}
