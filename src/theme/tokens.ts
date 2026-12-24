import { Platform } from 'react-native';
import { ArabicFontPreset, FontSizePreset, ThemeMode } from '../types/dictionary';

export interface ThemePalette {
  bg: string;
  surface: string;
  card: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  invertedBg: string;
  invertedText: string;
  badgeBg: string;
  badgeText: string;
}

export const PALETTES: Record<ThemeMode, ThemePalette> = {
  light: {
    bg: '#FFFFFF',
    surface: '#F7F7F7',
    card: '#FFFFFF',
    border: '#E5E5E5',
    borderStrong: '#111111',
    text: '#111111',
    textSecondary: '#525252',
    textMuted: '#737373',
    invertedBg: '#111111',
    invertedText: '#FFFFFF',
    badgeBg: '#F0F0F0',
    badgeText: '#262626',
  },
  dark: {
    bg: '#0A0A0A',
    surface: '#141414',
    card: '#171717',
    border: '#262626',
    borderStrong: '#F5F5F5',
    text: '#F5F5F5',
    textSecondary: '#B3B3B3',
    textMuted: '#8C8C8C',
    invertedBg: '#F5F5F5',
    invertedText: '#0A0A0A',
    badgeBg: '#202020',
    badgeText: '#E5E5E5',
  },
};

export interface SizeSpec {
  id: FontSizePreset;
  label: string;
  wordSize: number;
  detailSize: number;
  exampleSize: number;
}

export const FONT_SIZES: SizeSpec[] = [
  { id: 'sm', label: 'Küçük', wordSize: 22, detailSize: 36, exampleSize: 16 },
  { id: 'md', label: 'Normal', wordSize: 28, detailSize: 44, exampleSize: 19 },
  { id: 'lg', label: 'Büyük', wordSize: 34, detailSize: 50, exampleSize: 22 },
  { id: 'xl', label: 'Çok Büyük', wordSize: 40, detailSize: 56, exampleSize: 26 },
];

export interface ArabicFontSpec {
  id: ArabicFontPreset;
  label: string;
  description: string;
  fontFamily?: string;
  fontWeight: '400' | '500' | '700';
  lineHeightMultiplier: number;
}

export const ARABIC_FONTS: ArabicFontSpec[] = [
  {
    id: 'naskh',
    label: 'Klasik Nesh',
    description: 'Geleneksel, okunaklı sözlük tarzı',
    fontFamily: Platform.select({ ios: 'Geeza Pro', android: 'serif', default: undefined }),
    fontWeight: '500',
    lineHeightMultiplier: 1.7,
  },
  {
    id: 'sans',
    label: 'Modern Sade',
    description: 'Çağdaş ve yalın arayüz yazısı',
    fontFamily: Platform.select({ ios: 'System', android: 'sans-serif', default: undefined }),
    fontWeight: '400',
    lineHeightMultiplier: 1.65,
  },
  {
    id: 'serif',
    label: 'Edebi / Kitap',
    description: 'Harekeleri ferah gösteren satır arası',
    fontFamily: Platform.select({ ios: 'Times New Roman', android: 'serif', default: undefined }),
    fontWeight: '400',
    lineHeightMultiplier: 1.85,
  },
  {
    id: 'bold',
    label: 'Kalın Kûfi',
    description: 'Yüksek kontrastlı vurgulu başlıklar',
    fontFamily: Platform.select({ ios: 'Geeza Pro', android: 'sans-serif-medium', default: undefined }),
    fontWeight: '700',
    lineHeightMultiplier: 1.6,
  },
  {
    id: 'tajawal',
    label: 'Tajawal',
    description: 'Yumuşak geometrik sans-serif',
    fontFamily: 'Tajawal',
    fontWeight: '400',
    lineHeightMultiplier: 1.7,
  },
  {
    id: 'noto_sans',
    label: 'Noto Sans Arabic',
    description: 'Modern sade Android arayüz stili',
    fontFamily: 'NotoSansArabic',
    fontWeight: '400',
    lineHeightMultiplier: 1.7,
  },
  {
    id: 'noto_naskh',
    label: 'Noto Naskh Arabic',
    description: 'Klasik sözlük (Nesh) stili',
    fontFamily: 'NotoNaskhArabic',
    fontWeight: '400',
    lineHeightMultiplier: 1.75,
  },
];

export function getSizeSpec(preset: FontSizePreset): SizeSpec {
  return FONT_SIZES.find((s) => s.id === preset) ?? FONT_SIZES[1];
}

export function getArabicFontSpec(preset: ArabicFontPreset): ArabicFontSpec {
  return ARABIC_FONTS.find((f) => f.id === preset) ?? ARABIC_FONTS[0];
}
