import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, WordEntry } from '../types/dictionary';
import { SEED_ENTRIES } from '../data/seedEntries';

const ENTRIES_KEY = '@kamus/entries_v1';
const SETTINGS_KEY = '@kamus/settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  showHareke: true,
  fontSize: 'md',
  fontFamily: 'naskh',
  downloadedDialects: [],
  showFasihPill: false,
};

export async function loadOfflineEntries(): Promise<WordEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(ENTRIES_KEY);
    if (!raw) return SEED_ENTRIES;
    const parsed = JSON.parse(raw) as WordEntry[];
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_ENTRIES;
    const existingIds = new Set(parsed.map((e) => e.id));
    const additions = SEED_ENTRIES.filter((e) => !existingIds.has(e.id));
    if (additions.length > 0) {
      const merged = [...parsed, ...additions];
      await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(merged));
      return merged;
    }
    return parsed;
  } catch {
    return SEED_ENTRIES;
  }
}

export async function saveOfflineEntries(entries: WordEntry[]): Promise<void> {
  await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
}

export async function resetOfflineEntries(): Promise<WordEntry[]> {
  await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(SEED_ENTRIES));
  return SEED_ENTRIES;
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
