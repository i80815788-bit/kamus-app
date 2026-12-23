import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, POS_LIST, WordEntry, WordPos } from '../types/dictionary';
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
    const seedPosMap = new Map(SEED_ENTRIES.map((e) => [e.id, e.pos]));
    let changed = false;
    const normalized: WordEntry[] = parsed.map((e) => {
      if (!POS_LIST.includes(e.pos)) {
        changed = true;
        return { ...e, pos: (seedPosMap.get(e.id) ?? 'İsim') as WordPos };
      }
      return e;
    });
    const existingIds = new Set(normalized.map((e) => e.id));
    const additions = SEED_ENTRIES.filter((e) => !existingIds.has(e.id));
    if (additions.length > 0 || changed) {
      const merged = [...normalized, ...additions];
      await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(merged));
      return merged;
    }
    return normalized;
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
