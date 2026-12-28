import { WordEntry } from '../types/dictionary';
import { findRootVerbEntry, normalizeRootKey, stripHareke } from './arabic';

export const WORD_SUBTYPES: string[] = [
  'Sülâsî Fiil',
  'Mezîd Fiil',
  'İsm-i Fâil',
  'İsm-i Mef‘ûl',
  'Sıfat-ı Müşebbehe',
  'İsm-i Tafdîl',
  'İsm-i Mekân / Zamân',
  'İsm-i Âlet',
  'Masdar',
  'Mübalağa',
  'Nispet İsmi',
  'Câmîd İsim',
  'Özel İsim',
  'Zamir',
  'İsm-i İşaret',
  'İsm-i Mevsul',
  'Soru İsmi',
  'Zarf',
  'Sayı İsmi',
  'Harf-i Cer',
  'Bağlaç',
  'Olumsuzluk Edatı',
  'Nida',
  'Edat / Harf',
];

export interface SubTypeInfo {
  label: string;
  pattern: string;
  isCustom: boolean;
}

const PRONOUNS = new Set([
  'أنا', 'انت', 'أنت', 'أنتما', 'أنتم', 'أنتن', 'هو', 'هي', 'هما', 'هم', 'هن',
  'نحن', 'إياي', 'إياك', 'إياه', 'إياها', 'إيانا', 'إياكم', 'إياهم',
]);

const DEMONSTRATIVES = new Set([
  'هذا', 'هذه', 'هذان', 'هاتان', 'هؤلاء', 'ذلك', 'تلك', 'أولئك',
  'هنا', 'هناك', 'هنالك', 'ذا', 'ذان', 'تان',
]);

const RELATIVES = new Set([
  'الذي', 'التي', 'اللذان', 'اللتان', 'الذين', 'اللاتي', 'اللائي', 'اللواتي',
]);

const PREPOSITIONS = new Set([
  'في', 'من', 'إلى', 'على', 'عن', 'مع', 'حتى', 'منذ', 'مذ', 'رب', 'ب', 'ل', 'ك', 'نحو', 'عند',
]);

const INTERROGATIVES = new Set([
  'أين', 'متى', 'كيف', 'لماذا', 'ماذا', 'كم', 'هل', 'أيان', 'أنى', 'أيهما',
]);

const NEGATIONS = new Set(['لا', 'لم', 'لن', 'ليس', 'ما', 'كلا']);

const CONJUNCTIONS = new Set(['و', 'أو', 'ثم', 'لكن', 'بل', 'أم', 'ف', 'إما', 'حتى']);

const ADVERBS = new Set([
  'بعد', 'قبل', 'فوق', 'تحت', 'أمام', 'وراء', 'خلف', 'بين', 'حول', 'دون', 'غير', 'سوى',
  'اليوم', 'أمس', 'غدا', 'دائما', 'أبدا', 'فقط', 'أيضا', 'هنا', 'هناك', 'الآن', 'قرب',
]);

const PARTICLES = new Set(['إن', 'أن', 'كأن', 'لعل', 'ليت', 'إذا', 'لو', 'لولا', 'يا', 'أيها', 'نعم']);

function normPlainArabic(raw: string): string {
  return stripHareke(raw || '')
    .replace(/[\u0640\u0670\s]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ى/g, 'ي');
}

function normPlainKeepHamza(raw: string): string {
  return stripHareke(raw || '').replace(/[\u0640\u0670\s]/g, '').replace(/ٱ/g, 'ا');
}

function stripAlPrefix(word: string): string {
  return word.length > 4 && word.startsWith('ال') ? word.slice(2) : word;
}

function isSimpleRootLetters(letters: string[], rootKey: string): boolean {
  return rootKey.length === 3 && letters.join('') === rootKey;
}

function hasDiacriticBeforeLast(vocalized: string, mark: string): boolean {
  const cleaned = vocalized.replace(/ة\u064B?|\u064C|\u064D|\u064B|\u064E|\u064F|\u0650/g, '').trim();
  // Basit sondan bir önceki harf harekesi kontrolü
  let lastLetterIdx = -1;
  let prevLetterIdx = -1;
  for (let i = cleaned.length - 1; i >= 0; i--) {
    const ch = cleaned[i];
    if (ch >= '\u0621' && ch <= '\u064A' && ch !== 'ة') {
      if (lastLetterIdx === -1) {
        lastLetterIdx = i;
      } else {
        prevLetterIdx = i;
        break;
      }
    }
  }
  if (prevLetterIdx === -1) return false;
  const between = cleaned.slice(prevLetterIdx + 1, lastLetterIdx);
  return between.includes(mark);
}

/**
 * Harfler/kelimeler arasında boşluk bulunan girdiler (ör. بَعْدَ قَلِيلٍ) terkiptir;
 * detay sayfasında tekil kelime türü bilgisi gösterilmez.
 */
export function isCompoundPhrase(entry: WordEntry | null | undefined): boolean {
  if (!entry || !entry.arabic) return false;
  return /\s+/.test(String(entry.arabic).trim());
}

export function shouldShowWordTypeMeta(entry: WordEntry | null | undefined): boolean {
  if (!entry || isCompoundPhrase(entry)) return false;
  return entry.pos === 'İsim' || entry.pos === 'Fiil' || entry.pos === 'Harf';
}

export function inferWordSubType(
  entry: WordEntry,
  babInfo?: { bab: string; sourceVerb?: WordEntry } | null,
): SubTypeInfo {
  if (entry.subType && entry.subType.trim()) {
    return { label: entry.subType.trim(), pattern: '', isCustom: true };
  }

  const keepHamza = normPlainKeepHamza(entry.arabic);
  const plainBare = stripAlPrefix(normPlainArabic(entry.arabic));
  const plainNoTa = plainBare.replace(/ة$/, '');
  const rootKey = normalizeRootKey(entry.root);
  const allMeanings = (entry.meanings || []).map((m) => m.text).join(' ').toLocaleLowerCase('tr');

  // Kesin kapalı sınıf sözcükler
  if (PRONOUNS.has(keepHamza)) return { label: 'Zamir', pattern: '', isCustom: false };
  if (DEMONSTRATIVES.has(keepHamza)) return { label: 'İsm-i İşaret', pattern: '', isCustom: false };
  if (RELATIVES.has(keepHamza)) return { label: 'İsm-i Mevsul', pattern: '', isCustom: false };
  if (INTERROGATIVES.has(keepHamza) && entry.pos !== 'Fiil') {
    return { label: 'Soru İsmi', pattern: '', isCustom: false };
  }
  if (PREPOSITIONS.has(keepHamza) && entry.pos !== 'Fiil') {
    return { label: 'Harf-i Cer', pattern: '', isCustom: false };
  }
  if (NEGATIONS.has(keepHamza) && entry.pos === 'Harf') {
    return { label: 'Olumsuzluk Edatı', pattern: '', isCustom: false };
  }
  if (CONJUNCTIONS.has(keepHamza) && entry.pos === 'Harf') {
    return { label: 'Bağlaç', pattern: '', isCustom: false };
  }
  if (ADVERBS.has(keepHamza) && entry.pos !== 'Fiil') {
    return { label: 'Zarf', pattern: '', isCustom: false };
  }
  if (PARTICLES.has(keepHamza) && entry.pos === 'Harf') {
    return { label: keepHamza === 'يا' || keepHamza === 'أيها' ? 'Nida' : 'Edat / Harf', pattern: '', isCustom: false };
  }

  // Fiiller
  if (entry.pos === 'Fiil') {
    if (babInfo && babInfo.bab) {
      const isSimple = /^[1-6]\.Bab$/.test(babInfo.bab);
      return {
        label: isSimple ? 'Sülâsî Fiil' : 'Mezîd Fiil',
        pattern: babInfo.bab,
        isCustom: false,
      };
    }
    return { label: plainBare.length === 3 ? 'Sülâsî Fiil' : 'Mezîd Fiil', pattern: '', isCustom: false };
  }

  // Masdar (sözlükteki bir fiilin masdarı olarak eşleştiyse)
  if (babInfo && babInfo.sourceVerb) {
    return { label: 'Masdar', pattern: babInfo.bab, isCustom: false };
  }

  // Morfolojik kalıp tespiti (3 harfli kök + isim)
  if (entry.pos === 'İsim' && rootKey.length === 3) {
    const rChars = [...rootKey];
    const pChars = [...plainNoTa];
    const rawCore = entry.arabic.trim().replace(/^ال/, '').replace(/ة[\u064B-\u0652]*$/, '');
    const normR = (s: string) => normPlainArabic(s);
    const nr0 = normR(rChars[0]);
    const nr1 = normR(rChars[1]);
    const nr2 = normR(rChars[2]);

    // فَاعِل (İsm-i Fâil)
    if (pChars.length === 4 && pChars[1] === 'ا' && isSimpleRootLetters([pChars[0], pChars[2], pChars[3]], normPlainArabic(rootKey))) {
      return { label: 'İsm-i Fâil', pattern: 'فَاعِل', isCustom: false };
    }
    // مَفْعُول (İsm-i Mef‘ûl)
    if (pChars.length === 5 && pChars[0] === 'م' && pChars[3] === 'و' && isSimpleRootLetters([pChars[1], pChars[2], pChars[4]], normPlainArabic(rootKey))) {
      return { label: 'İsm-i Mef‘ûl', pattern: 'مَفْعُول', isCustom: false };
    }
    // فَعَّال (Mübalağa — şeddeli)
    if (pChars.length === 4 && pChars[2] === 'ا' && rawCore.includes('\u0651') && pChars[0] === nr0 && pChars[1] === nr1 && pChars[3] === nr2) {
      return { label: 'Mübalağa', pattern: 'فَعَّال', isCustom: false };
    }
    // مِفْعَال (İsm-i Âlet)
    if (pChars.length === 5 && pChars[0] === 'م' && pChars[3] === 'ا' && rawCore.startsWith('م\u0650') && pChars[1] === nr0 && pChars[2] === nr1 && pChars[4] === nr2) {
      return { label: 'İsm-i Âlet', pattern: 'مِفْعَال', isCustom: false };
    }
    // مُ... (Mezîd İsm-i Fâil / İsm-i Mef‘ûl)
    if (rawCore.startsWith('م\u064F') && pChars.length >= 4) {
      if (hasDiacriticBeforeLast(rawCore, '\u0650')) {
        return { label: 'İsm-i Fâil', pattern: 'مُفْعِل / مُفَعِّل', isCustom: false };
      }
      if (hasDiacriticBeforeLast(rawCore, '\u064E')) {
        return { label: 'İsm-i Mef‘ûl', pattern: 'مُفْعَل / مُفَعَّل', isCustom: false };
      }
    }
    // مَفْعَل / مَفْعِل (İsm-i Mekân / Zamân)
    if (pChars.length === 4 && pChars[0] === 'م' && rawCore.startsWith('م\u064E') && pChars[1] === nr0 && pChars[2] === nr1 && pChars[3] === nr2) {
      return { label: 'İsm-i Mekân / Zamân', pattern: 'مَفْعَل / مَفْعِل', isCustom: false };
    }
    // أَفْعَل (İsm-i Tafdîl — anlam karşılaştırma içeriyorsa)
    if (pChars.length === 4 && keepHamza.startsWith('أ') && pChars[1] === nr0 && pChars[2] === nr1 && pChars[3] === nr2 && /\b(daha|en\s)\b|^(daha|en)\s/.test(allMeanings)) {
      return { label: 'İsm-i Tafdîl', pattern: 'أَفْعَل', isCustom: false };
    }
    // فَعِيل / فَعْلَان (Sıfat-ı Müşebbehe)
    if (pChars.length === 4 && pChars[2] === 'ي' && pChars[0] === nr0 && pChars[1] === nr1 && pChars[3] === nr2 && !rawCore.includes('ت\u064E')) {
      return { label: 'Sıfat-ı Müşebbehe', pattern: 'فَعِيل', isCustom: false };
    }
    if (pChars.length === 5 && pChars[3] === 'ا' && pChars[4] === 'ن' && pChars[0] === nr0 && pChars[1] === nr1 && pChars[2] === nr2) {
      return { label: 'Sıfat-ı Müşebbehe', pattern: 'فَعْلَان', isCustom: false };
    }
  }

  if (entry.pos === 'Harf') {
    return { label: 'Edat / Harf', pattern: '', isCustom: false };
  }

  return { label: entry.pos, pattern: '', isCustom: false };
}

export function findSameRootEntries(entry: WordEntry, allEntries: WordEntry[]): WordEntry[] {
  const rootKey = normalizeRootKey(entry.root);
  if (!rootKey || rootKey.length < 2) return [];
  const rootVerb = findRootVerbEntry(entry, allEntries);
  const seen = new Set<string>();
  const matches: WordEntry[] = [];

  for (const cand of allEntries) {
    if (cand.id === entry.id) continue;
    if (normalizeRootKey(cand.root) !== rootKey) continue;
    const key = normPlainArabic(cand.arabic);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    matches.push(cand);
  }

  matches.sort((a, b) => {
    const aIsRootVerb = rootVerb && a.id === rootVerb.id ? 1 : 0;
    const bIsRootVerb = rootVerb && b.id === rootVerb.id ? 1 : 0;
    if (aIsRootVerb !== bIsRootVerb) return bIsRootVerb - aIsRootVerb;
    const aIsVerb = a.pos === 'Fiil' ? 1 : 0;
    const bIsVerb = b.pos === 'Fiil' ? 1 : 0;
    if (aIsVerb !== bIsVerb) return bIsVerb - aIsVerb;
    const aVotes = (a.meanings || []).reduce((s, m) => s + m.votes, 0);
    const bVotes = (b.meanings || []).reduce((s, m) => s + m.votes, 0);
    return bVotes - aVotes;
  });

  return matches;
}

export function findRelatedEntries(entry: WordEntry, allEntries: WordEntry[]): WordEntry[] {
  const ids = entry.relatedIds;
  if (!ids || ids.length === 0) return [];
  const byId = new Map(allEntries.map((e) => [e.id, e]));
  const seen = new Set<string>();
  const out: WordEntry[] = [];
  for (const rid of ids) {
    if (rid === entry.id || seen.has(rid)) continue;
    const hit = byId.get(rid);
    if (!hit) continue;
    seen.add(rid);
    out.push(hit);
  }
  return out;
}
