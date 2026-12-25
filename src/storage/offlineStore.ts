import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, POS_LIST, WordEntry, WordPos } from '../types/dictionary';
import { SEED_ENTRIES } from '../data/seedEntries';

const LEGACY_ENTRIES_KEY = '@kamus/entries_v1';
const DELTA_KEY = '@kamus/delta_v2';
const SETTINGS_KEY = '@kamus/settings_v1';

interface EntryOverride {
  arabic?: string;
  verbForms?: WordEntry['verbForms'];
  meanings: WordEntry['meanings'];
  examples: WordEntry['examples'];
  comments: WordEntry['comments'];
}

interface OfflineDelta {
  userEntries: WordEntry[];
  overrides: Record<string, EntryOverride>;
}

const SEED_BY_ID = new Map(SEED_ENTRIES.map((e) => [e.id, e]));

function sameEntryDynamic(a: WordEntry, b: WordEntry): boolean {
  return (
    a.arabic === b.arabic &&
    JSON.stringify(a.verbForms ?? null) === JSON.stringify(b.verbForms ?? null) &&
    JSON.stringify(a.meanings) === JSON.stringify(b.meanings) &&
    JSON.stringify(a.examples) === JSON.stringify(b.examples) &&
    JSON.stringify(a.comments) === JSON.stringify(b.comments)
  );
}

function normalizePos(entry: WordEntry): WordEntry {
  if (POS_LIST.includes(entry.pos)) return entry;
  const seed = SEED_BY_ID.get(entry.id);
  return { ...entry, pos: (seed?.pos ?? 'İsim') as WordPos };
}

function applyDelta(delta: OfflineDelta): WordEntry[] {
  const userEntries = (delta.userEntries || []).map(normalizePos);
  const overrides = delta.overrides || {};
  const mergedSeeds = SEED_ENTRIES.map((seed) => {
    const ov = overrides[seed.id];
    if (!ov) return seed;
    return {
      ...seed,
      arabic: ov.arabic ?? seed.arabic,
      verbForms: ov.verbForms ?? seed.verbForms,
      meanings: ov.meanings ?? seed.meanings,
      examples: ov.examples ?? seed.examples,
      comments: ov.comments ?? seed.comments,
    };
  });
  return [...userEntries, ...mergedSeeds];
}

function buildDelta(entries: WordEntry[]): OfflineDelta {
  const userEntries: WordEntry[] = [];
  const overrides: Record<string, EntryOverride> = {};
  for (const entry of entries) {
    const seed = SEED_BY_ID.get(entry.id);
    if (!seed) {
      userEntries.push(normalizePos(entry));
    } else if (!sameEntryDynamic(entry, seed)) {
      overrides[entry.id] = {
        arabic: entry.arabic,
        verbForms: entry.verbForms,
        meanings: entry.meanings,
        examples: entry.examples,
        comments: entry.comments,
      };
    }
  }
  return { userEntries, overrides };
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  showHareke: true,
  fontSize: 'md',
  fontFamily: 'naskh',
  downloadedDialects: [],
  showFasihPill: false,
  useBuiltInArabicKeyboard: true,
};

export async function loadOfflineEntries(): Promise<WordEntry[]> {
  try {
    const deltaRaw = await AsyncStorage.getItem(DELTA_KEY);
    if (deltaRaw) {
      const parsed = JSON.parse(deltaRaw) as OfflineDelta;
      if (parsed && typeof parsed === 'object') {
        return applyDelta(parsed);
      }
    }

    // Eski sürümden (@kamus/entries_v1) kullanıcı kelimelerini ve değişikliklerini koruyarak aktar
    const legacyRaw = await AsyncStorage.getItem(LEGACY_ENTRIES_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw) as WordEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const delta = buildDelta(parsed.map(normalizePos));
        await AsyncStorage.setItem(DELTA_KEY, JSON.stringify(delta));
        await AsyncStorage.removeItem(LEGACY_ENTRIES_KEY);
        return applyDelta(delta);
      }
    }

    return SEED_ENTRIES;
  } catch {
    return SEED_ENTRIES;
  }
}

export async function saveOfflineEntries(entries: WordEntry[]): Promise<void> {
  const delta = buildDelta(entries);
  await AsyncStorage.setItem(DELTA_KEY, JSON.stringify(delta));
}

export async function resetOfflineEntries(): Promise<WordEntry[]> {
  await AsyncStorage.removeItem(DELTA_KEY);
  await AsyncStorage.removeItem(LEGACY_ENTRIES_KEY);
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
