import { stripHareke, normalizeRootKey } from './arabic';

interface BabCandidate {
  id: string;
  arabic: string;
  root: string;
  pos: string;
  dialect: string;
  bab?: string;
  verbForms?: {
    muzari?: string;
    masdar?: string;
    emir?: string;
  };
  meanings?: { note?: string; votes?: number }[];
}

export const SULASI_BABS: { value: string; label: string }[] = [
  { value: '1.Bab', label: '1.Bab (فَعَلَ - يَفْعُلُ)' },
  { value: '2.Bab', label: '2.Bab (فَعَلَ - يَفْعِلُ)' },
  { value: '3.Bab', label: '3.Bab (فَعَلَ - يَفْعَلُ)' },
  { value: '4.Bab', label: '4.Bab (فَعِلَ - يَفْعَلُ)' },
  { value: '5.Bab', label: '5.Bab (فَعُلَ - يَفْعُلُ)' },
  { value: '6.Bab', label: '6.Bab (فَعِلَ - يَفْعِلُ)' },
];

export interface DetectedAddBab {
  mode: 'auto' | 'manual';
  bab: string | null;
  suggestedBab: string | null;
}

/**
 * Katkı Yap formunda yazılan Arapça fiilin 3 harfli (sülâsî mücerred) mi
 * yoksa mezîd/rubâî mi olduğunu anlık analiz eder.
 * - Mezîd/rubâî ise mode: 'auto' ve bab adını döndürür.
 * - 3 harfli ise mode: 'manual' döndürür (فَعُلَ için 5.Bab önerir).
 */
export function detectVerbBabFromArabic(arabicRaw: string): DetectedAddBab {
  const raw = String(arabicRaw || '').trim();
  const letters = parseArabicLetters(raw);
  const p = normalizeRootKey(raw);
  const len = letters.length;

  if (len < 2) {
    return { mode: 'manual', bab: null, suggestedBab: null };
  }

  const hasShadda = (idx: number) => Boolean(letters[idx]?.marks.includes('\u0651'));
  const firstVowel = (idx: number) => {
    const m = letters[idx]?.marks ?? '';
    if (m.includes('\u064E')) return 'a';
    if (m.includes('\u064F')) return 'u';
    if (m.includes('\u0650')) return 'i';
    if (m.includes('\u0652')) return '0';
    return '';
  };

  // Mezîd & rubâî bablar (otomatik seçim)
  if ((len === 6 || (len === 5 && (hasShadda(4) || letters[3]?.ch === 'ا'))) && /^[اأإ]ست/.test(p)) {
    return { mode: 'auto', bab: 'استفعال', suggestedBab: null };
  }
  if (
    len === 5 &&
    /^[اأإ]/.test(p) &&
    (letters[2]?.ch === 'ت' ||
      (letters[2]?.ch === 'ط' && /[صضطظ]/.test(letters[1]?.ch ?? '')) ||
      (letters[2]?.ch === 'د' && /[دذز]/.test(letters[1]?.ch ?? '')) ||
      (hasShadda(1) && /[تطد]/.test(letters[1]?.ch ?? '')))
  ) {
    return { mode: 'auto', bab: 'افتعال', suggestedBab: null };
  }
  if (len === 4 && /^[اأإ]/.test(p) && hasShadda(1) && /[تطد]/.test(letters[1]?.ch ?? '')) {
    return { mode: 'auto', bab: 'افتعال', suggestedBab: null };
  }
  if ((len === 5 || (len === 4 && hasShadda(3))) && /^[اأإ]ن/.test(p)) {
    return { mode: 'auto', bab: 'انفعال', suggestedBab: null };
  }
  if (len === 4 && /^[اأإ]/.test(p) && hasShadda(3)) {
    return { mode: 'auto', bab: 'افعلال', suggestedBab: null };
  }
  if (len === 5 && letters[0]?.ch === 'ت' && letters[2]?.ch === 'ا') {
    return { mode: 'auto', bab: 'تفاعل', suggestedBab: null };
  }
  if (len === 4 && letters[0]?.ch === 'ت' && hasShadda(2)) {
    return { mode: 'auto', bab: 'تفعّل', suggestedBab: null };
  }
  if (len === 5 && letters[0]?.ch === 'ت' && letters[2]?.ch !== 'ا') {
    return { mode: 'auto', bab: 'تفعلل', suggestedBab: null };
  }
  if (len === 4 && letters[0]?.ch === 'ت' && firstVowel(1) === '0') {
    return { mode: 'auto', bab: 'فعللة', suggestedBab: null };
  }
  if (len === 4 && letters[1]?.ch === 'ا' && p[0] !== 'ا') {
    return { mode: 'auto', bab: 'مفاعلة', suggestedBab: null };
  }
  if (
    (len === 4 && letters[0]?.ch === 'أ') ||
    (len === 3 && letters[0]?.ch === 'أ' && hasShadda(2)) ||
    (len === 3 && letters[0]?.ch === 'آ')
  ) {
    return { mode: 'auto', bab: 'إفعال', suggestedBab: null };
  }
  if (len === 3 && hasShadda(1)) {
    return { mode: 'auto', bab: 'تفعيل', suggestedBab: null };
  }
  if (
    len === 4 &&
    !/[اأإآت]/.test(letters[0]?.ch ?? '') &&
    letters[1]?.ch !== 'ا' &&
    !hasShadda(2) &&
    !hasShadda(3)
  ) {
    return { mode: 'auto', bab: 'فعللة', suggestedBab: null };
  }

  // 3 harfli sülâsî mücerred (6 bab kullanıcı tarafından seçilir)
  const suggestedBab = len === 3 && firstVowel(1) === 'u' ? '5.Bab' : null;
  return { mode: 'manual', bab: null, suggestedBab };
}

function normalizeWithInternalHareke(input?: string): string {
  return String(input || '')
    .replace(/[\u0640\s]/g, '')
    .replace(/[\u064B-\u064D]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىي]/g, 'ي')
    .replace(/[\u064E\u064F\u0650\u0652]$/, '');
}

function parseArabicLetters(str: string): { ch: string; marks: string }[] {
  const clean = String(str || '')
    .replace(/[\u0640\s]/g, '')
    .replace(/[\u064B-\u064D]/g, '');
  const out: { ch: string; marks: string }[] = [];
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (/[\u064E-\u0652\u0670]/.test(ch)) {
      if (out.length) out[out.length - 1].marks += ch;
    } else {
      out.push({ ch, marks: '' });
    }
  }
  return out;
}

/**
 * Fiilin mazi/muzari/masdar kalıbına göre geleneksel bab adını döndürür.
 * Sülâsî mücerred: "1.Bab" .. "6.Bab"
 * Sülâsî mezîd / rubâî: Arapça masdar adı ("تفعيل", "إفعال", "استفعال", ...)
 */
export function getVerbBabLabel(entry: BabCandidate): string | null {
  if (!entry || entry.pos !== 'Fiil') return null;
  if (entry.bab) return entry.bab;

  const maziRaw = String(entry.arabic || '').trim();
  const muzariRaw = String(entry.verbForms?.muzari || '').trim();
  const masdarRaw = String(entry.verbForms?.masdar || '').trim();
  const mazi = parseArabicLetters(maziRaw);
  const muzari = parseArabicLetters(muzariRaw);
  const pMazi = normalizeRootKey(maziRaw);
  const pMuz = normalizeRootKey(muzariRaw);
  const pMasd = normalizeRootKey(masdarRaw);
  const maziLen = mazi.length;

  const hasShadda = (idx: number) => Boolean(mazi[idx]?.marks.includes('\u0651'));
  const firstVowel = (arr: { ch: string; marks: string }[], idx: number) => {
    const m = arr[idx]?.marks ?? '';
    if (m.includes('\u064E')) return 'a';
    if (m.includes('\u064F')) return 'u';
    if (m.includes('\u0650')) return 'i';
    if (m.includes('\u0652')) return '0';
    return '';
  };

  // Mezîd & rubâî bablar
  if (
    (maziLen === 6 || (maziLen === 5 && (hasShadda(4) || mazi[3]?.ch === 'ا'))) &&
    /^[اأإ]ست/.test(pMazi)
  ) {
    return 'استفعال';
  }
  if (
    pMasd.startsWith('است') &&
    pMasd.length >= 6 &&
    (pMasd[pMasd.length - 2] === 'ا' || pMasd.endsWith('ة'))
  ) {
    return 'استفعال';
  }
  if (
    maziLen === 5 &&
    /^[اأإ]/.test(pMazi) &&
    (mazi[2]?.ch === 'ت' ||
      (mazi[2]?.ch === 'ط' && /[صضطظ]/.test(mazi[1]?.ch ?? '')) ||
      (mazi[2]?.ch === 'د' && /[دذز]/.test(mazi[1]?.ch ?? '')) ||
      (hasShadda(1) && /[تطد]/.test(mazi[1]?.ch ?? '')))
  ) {
    return 'افتعال';
  }
  if (maziLen === 4 && /^[اأإ]/.test(pMazi) && hasShadda(1) && /[تطد]/.test(mazi[1]?.ch ?? '')) {
    return 'افتعال';
  }
  if ((maziLen === 5 || (maziLen === 4 && hasShadda(3))) && /^[اأإ]ن/.test(pMazi)) {
    return 'انفعال';
  }
  if (maziLen === 4 && /^[اأإ]/.test(pMazi) && hasShadda(3)) {
    return 'افعلال';
  }
  if (maziLen === 5 && mazi[0]?.ch === 'ت' && mazi[2]?.ch === 'ا') {
    return 'تفاعل';
  }
  if (maziLen === 4 && mazi[0]?.ch === 'ت' && hasShadda(2)) {
    return 'تفعّل';
  }
  if (maziLen === 5 && mazi[0]?.ch === 'ت' && mazi[2]?.ch !== 'ا') {
    return 'تفعلل';
  }
  if (maziLen === 4 && mazi[0]?.ch === 'ت' && firstVowel(muzari, 0) === 'u') {
    return 'فعللة';
  }
  if (maziLen === 4 && mazi[1]?.ch === 'ا' && pMazi[0] !== 'ا') {
    return 'مفاعلة';
  }
  if (
    (maziLen === 4 && mazi[0]?.ch === 'أ') ||
    (maziLen === 3 && mazi[0]?.ch === 'أ' && hasShadda(2)) ||
    (maziLen === 3 && mazi[0]?.ch === 'آ')
  ) {
    return 'إفعال';
  }
  if (maziLen === 3 && hasShadda(1)) {
    return 'تفعيل';
  }
  if (
    maziLen === 4 &&
    !/[اأإآت]/.test(mazi[0]?.ch ?? '') &&
    mazi[1]?.ch !== 'ا' &&
    !hasShadda(2) &&
    !hasShadda(3)
  ) {
    return 'فعللة';
  }

  // Muzari damme yedeği (II / IV / V)
  if (maziLen === 3 && firstVowel(muzari, 0) === 'u' && pMuz[0] === 'ي') {
    if (pMasd.startsWith('ت') && pMasd.includes('ي')) return 'تفعيل';
    if (pMasd.startsWith('ا')) return 'إفعال';
  }
  if (maziLen === 4 && pMazi.startsWith('ا') && firstVowel(muzari, 0) === 'u') {
    return 'إفعال';
  }
  if (maziLen === 4 && pMazi.startsWith('ت') && firstVowel(muzari, 0) === 'a' && muzari.length >= 5) {
    return 'تفعّل';
  }

  // Sülâsî mücerred (1.Bab - 6.Bab)
  if (maziLen === 3 && muzari.length >= 3) {
    const mV = firstVowel(mazi, 1);
    const zV = muzari.length >= 4 ? firstVowel(muzari, 2) : firstVowel(muzari, 1);

    // Ecvef fiiller
    if (mazi[1]?.ch === 'ا') {
      if (muzari.length >= 4 && muzari[2]?.ch === 'و') return '1.Bab';
      if (muzari.length >= 4 && muzari[2]?.ch === 'ي') return '2.Bab';
      if (muzari.length >= 4 && muzari[2]?.ch === 'ا') return '4.Bab';
    }

    // Nakıs fiiller
    if (mazi[2]?.ch === 'ا') {
      if (pMuz.endsWith('و')) return '1.Bab';
      if (pMuz.endsWith('ي')) return '2.Bab';
      if (pMuz.endsWith('ا')) return '3.Bab';
    }
    if (mazi[2]?.ch === 'ى') {
      if (pMuz.endsWith('ي')) return '2.Bab';
      if (pMuz.endsWith('ا')) return '3.Bab';
    }

    // 6 klasik hareke eşleşmesi
    if (mV === 'a' && zV === 'u') return '1.Bab';
    if (mV === 'a' && zV === 'i') return '2.Bab';
    if (mV === 'a' && zV === 'a') return '3.Bab';
    if (mV === 'i' && zV === 'a') return '4.Bab';
    if (mV === 'u' && zV === 'u') return '5.Bab';
    if (mV === 'i' && zV === 'i') return '6.Bab';

    // Misal fiiller (و/ي düşen)
    if ((mazi[0]?.ch === 'و' || mazi[0]?.ch === 'ي') && muzari.length === 3) {
      const zMid = firstVowel(muzari, 1);
      if ((mV === 'a' || !mV) && zMid === 'i') return '2.Bab';
      if ((mV === 'a' || !mV) && zMid === 'a') return '3.Bab';
      if (mV === 'i' && zMid === 'i') return '6.Bab';
      if (mV === 'i' && zMid === 'a') return '4.Bab';
      if ((mV === 'a' || !mV) && zMid === 'u') return '1.Bab';
    }

    if (mV === 'a' && muzari[muzari.length - 1]?.ch === 'و') return '1.Bab';
    if (mV === 'a' && muzari[muzari.length - 1]?.ch === 'ي') return '2.Bab';
    if (mV === 'i' && muzari[muzari.length - 1]?.ch === 'ي') return '4.Bab';
  }

  // Mudâaf fiiller (مَدَّ - يَمُدُّ, فَرَّ - يَفِرُّ)
  if (maziLen === 2 && hasShadda(1) && muzari.length >= 3) {
    const zV = firstVowel(muzari, 1);
    if (zV === 'u') return '1.Bab';
    if (zV === 'i') return '2.Bab';
    if (zV === 'a') return '4.Bab';
  }

  return null;
}

/**
 * Bir kelimenin bab bilgisini döndürür:
 * - Fiil ise kendi babı
 * - İsim ise YALNIZCA bir fiilin mastarı (verbForms.masdar) ile iç hareke ve kök uyumlu eşleşiyorsa o fiilin babı
 * - Diğer tüm kelimeler için null
 */
export function resolveEntryBab<T extends BabCandidate>(
  entry: T,
  allEntries: T[],
): { bab: string; sourceVerb?: T } | null {
  if (!entry) return null;

  if (entry.pos === 'Fiil') {
    const bab = getVerbBabLabel(entry);
    return bab ? { bab } : null;
  }

  if (entry.pos !== 'İsim') return null;

  // Zarf / edat olarak işaretlenmiş sözcükler yanlış mastar eşleşmesi almaz
  const firstNote = entry.meanings?.[0]?.note ?? '';
  if (/zarfıdır|edatıdır/i.test(firstNote)) return null;

  const targetKey = normalizeWithInternalHareke(entry.arabic);
  if (stripHareke(targetKey).length < 3) return null;
  const eRoot = normalizeRootKey(entry.root);

  const candidates: { verb: T; bab: string; votes: number }[] = [];
  for (const cand of allEntries) {
    if (cand.pos !== 'Fiil' || !cand.verbForms?.masdar) continue;
    const masdKey = normalizeWithInternalHareke(cand.verbForms.masdar);
    if (masdKey !== targetKey) continue;
    const vRoot = normalizeRootKey(cand.root);
    if (eRoot && vRoot && eRoot !== vRoot) continue;
    const bab = getVerbBabLabel(cand);
    if (!bab) continue;
    const votes = (cand.meanings ?? []).reduce((s, m) => s + (m.votes ?? 0), 0);
    candidates.push({ verb: cand, bab, votes });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.votes - a.votes);
  return { bab: candidates[0].bab, sourceVerb: candidates[0].verb };
}
