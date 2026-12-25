/**
 * Arapça hareke (teşkil) işaretlerini metinden kaldırır.
 */
export function stripHareke(input: string): string {
  return (input || '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
}

/**
 * Harekeli/harekesiz Arapça ve Türkçe aksanlı aramalar için metni normalleştirir.
 */
export function normalizeForSearch(input: string): string {
  if (!input) return '';
  return stripHareke(input)
    .toLocaleLowerCase('tr')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/â/g, 'a')
    .replace(/ê/g, 'e')
    .replace(/î/g, 'i')
    .replace(/ô/g, 'o')
    .replace(/û/g, 'u')
    .replace(/q/g, 'k')
    .replace(/[-ـ\s]+/g, ' ')
    .trim();
}

export function formatArabicDisplay(text: string, showHareke: boolean): string {
  return showHareke ? text : stripHareke(text);
}

/**
 * Kök (cezir) metnini hareke ve ayırıcı karakterlerden arındırarak karşılaştırmaya hazırlar.
 */
export function normalizeRootKey(input?: string): string {
  if (!input || input === '—') return '';
  return stripHareke(input)
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىي]/g, 'ي')
    .replace(/[ؤ]/g, 'و')
    .replace(/[ئ]/g, 'ي')
    .replace(/[\s\-–—·,،.\/ـ]+/g, '');
}

/**
 * Kök (cezir) harflerini tire veya bitişik yazım yerine tek boşlukla ayırarak biçimlendirir.
 * Örn: "ع-ل-م" -> "ع ل م", "فرح" -> "ف ر ح", "فَرِحَ" -> "ف ر ح"
 */
export function formatRootDisplay(input?: string): string {
  if (!input || input === '—') return '';
  const compact = stripHareke(String(input)).replace(/[\s\-–—·,،.\/ـ]+/g, '');
  if (!compact) return '';
  return Array.from(compact).join(' ');
}

/**
 * Bir kelimenin köküne (cezir) karşılık gelen en temel (tercihen sülasi/mazi) fiil kaydını bulur.
 */
export function findRootVerbEntry<
  T extends {
    id: string;
    arabic: string;
    root: string;
    pos: string;
    dialect: string;
    meanings: { votes: number }[];
  },
>(entry: T, allEntries: T[], getBab?: (cand: T) => string | null): T | null {
  const rootKey = normalizeRootKey(entry.root);
  if (!rootKey) return null;

  const isHollowOrDefectiveForm1 = (plainAr: string): boolean => {
    if (plainAr.length !== 3 || rootKey.length !== 3) return false;
    const c0 = plainAr[0] === rootKey[0];
    const c1 = plainAr[1] === rootKey[1] || ((rootKey[1] === 'و' || rootKey[1] === 'ي') && plainAr[1] === 'ا');
    const c2 = plainAr[2] === rootKey[2] || ((rootKey[2] === 'و' || rootKey[2] === 'ي') && (plainAr[2] === 'ا' || plainAr[2] === 'ي'));
    return c0 && c1 && c2;
  };

  const isBaseRootVerb = (cand: T): boolean => {
    if (cand.pos !== 'Fiil') return false;
    if (getBab) {
      const bab = getBab(cand);
      if (bab) {
        return /^[1-6]\.Bab$/.test(bab) || (rootKey.length === 4 && bab === 'فعللة');
      }
      return false;
    }
    // Yedek kontrol: sadece şeddesiz/mücerred sülâsî ya da rubâî
    const plainAr = normalizeRootKey(cand.arabic);
    const hasShadda = /\u0651/.test(cand.arabic);
    if (rootKey.length === 3 && !hasShadda && (plainAr === rootKey || isHollowOrDefectiveForm1(plainAr))) {
      return true;
    }
    if (rootKey.length === 4 && !hasShadda && plainAr === rootKey) {
      return true;
    }
    return false;
  };

  // Zaten temel kök fiilin kendisindeysek başka bir fiile yönlendirme
  if (isBaseRootVerb(entry)) return null;

  const candidates = allEntries.filter((cand) => {
    if (cand.id === entry.id || !isBaseRootVerb(cand)) return false;
    const candRoot = normalizeRootKey(cand.root);
    const candPlain = normalizeRootKey(cand.arabic);
    return candRoot === rootKey || candPlain === rootKey;
  });

  if (candidates.length === 0) return null;

  const coreRank = (cand: T) => {
    const plainAr = normalizeRootKey(cand.arabic);
    const formRank = plainAr === rootKey ? 0 : isHollowOrDefectiveForm1(plainAr) ? 1 : 2;
    const shaddaRank = /\u0651/.test(cand.arabic) ? 1 : 0;
    const imperfectPenalty = plainAr.length > rootKey.length && /^[يتنأا]/.test(plainAr) ? 1 : 0;
    const lenDiff = Math.abs(plainAr.length - rootKey.length);
    return [formRank, shaddaRank, imperfectPenalty, lenDiff];
  };

  const compareTuple = (a: number[], b: number[]) => {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return a[i] - b[i];
    }
    return 0;
  };

  const rank = (cand: T) => {
    const dialectRank = cand.dialect === entry.dialect ? 0 : cand.dialect === 'Fasih' ? 1 : 2;
    const votes = cand.meanings.reduce((s, m) => s + (m.votes || 0), 0);
    return [dialectRank, ...coreRank(cand), -votes];
  };

  candidates.sort((a, b) => compareTuple(rank(a), rank(b)));
  return candidates[0];
}

/**
 * Yalnızca çıplak elif-lam (ا + ل) belirli artikelini kırpar; أَلْ gibi hemzeli kökleri korur.
 */
export function stripDefiniteAl(rawAr: string, normalizedKey?: string): string {
  const key = normalizedKey ?? normalizeForSearch(rawAr);
  const rawBare = stripHareke(rawAr || '').replace(/\u0640/g, '').trim();
  if (rawBare.startsWith('ال') && key.startsWith('ال') && key.length > 3) {
    return key.slice(2);
  }
  return key;
}

function normalizePluralLinkKey(input: string): string {
  return stripDefiniteAl(input, normalizeForSearch(input)).replace(/\s+/g, ' ').trim();
}

function countNonArticleShaddas(rawAr: string): number {
  let s = (rawAr || '').replace(/[\u064B-\u0650\u0652-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').trim();
  if (s.startsWith('ال') && s.length > 3) {
    s = s.slice(2);
    // Şemsî harflerde elif-lam sonrası gelen şeddeyi sayma (ör. اَلنَّاس <-> نَاسٌ)
    if (s.length > 1 && s[1] === '\u0651') {
      s = s[0] + s.slice(2);
    }
  }
  return (s.match(/\u0651/g) || []).length;
}

function leadingNonAlHamza(rawAr: string): string {
  const bare = stripHareke(rawAr || '').replace(/\u0640/g, '').trim();
  const body = bare.startsWith('ال') && bare.length > 3 ? bare.slice(2) : bare;
  const ch = body[0] || '';
  return /[أإآ]/.test(ch) ? ch : '';
}

function isPluralLikeMeaning(text: string): boolean {
  const m = (text || '').toLocaleLowerCase('tr');
  return /(çoğul|lar\b|ler\b|insanlar|kadınlar|erkekler|kardeşler|köyler|akıllar|ilimler|masalar|lokantalar|bilgisayarlar|otobüsler|gök|ihvan|araçlar|çözümler)/i.test(m);
}

/**
 * Bir isim kaydından (plurals alanı ve "Çoğulu:" anlam notları) çoğul kalıplarını çıkarır.
 * "(dişil)" / "müennes" gibi dişil açıklamalarını çoğul sanmamak için eler.
 */
export function extractPluralsFromEntry(entry: {
  pos?: string;
  plurals?: string[];
  meanings?: { note?: string }[];
}): string[] {
  if (entry.pos !== 'İsim') return [];
  const out: string[] = [];
  const seen = new Set<string>();

  const pushClean = (raw: string) => {
    const clean = (raw || '')
      .replace(/\([^)]*\)/g, '')
      .replace(/[\s.,;:!?؛،]+$/g, '')
      .trim();
    if (!clean || !/[\u0621-\u064A]/.test(clean)) return;
    const key = normalizePluralLinkKey(clean);
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(clean);
  };

  if (Array.isArray(entry.plurals)) {
    entry.plurals.forEach(pushClean);
  }
  for (const m of entry.meanings || []) {
    const note = m?.note || '';
    const match = note.match(/Çoğulu\s*:\s*([^.\n]+)/i);
    if (!match) continue;
    const seg = match[1];
    if (/dişil|müennes/i.test(seg)) continue;
    seg.split(/[\/،]/).forEach(pushClean);
  }
  return out;
}

export interface PluralLinkMaps {
  singularToPluralIds: Map<string, string[]>;
  pluralToSingularIds: Map<string, string[]>;
  singularLabelByPluralId: Map<string, string>;
}

/**
 * Sözlükteki tekil isimler ile bağımsız kayıtlı çoğul isimler arasında
 * yanlış eşleşmesiz (tür, kök, hemze, şedde ve anlam kontrollü) çift yönlü bağ kurar.
 */
export function buildPluralLinkMaps<
  T extends {
    id: string;
    arabic: string;
    root: string;
    pos: string;
    plurals?: string[];
    meanings?: { text?: string; note?: string }[];
  },
>(entries: T[]): PluralLinkMaps {
  const singularToPluralIds = new Map<string, string[]>();
  const pluralToSingularIds = new Map<string, string[]>();
  const singularLabelByPluralId = new Map<string, string>();

  const byKey = new Map<string, T[]>();
  for (const e of entries) {
    if (e.pos !== 'İsim') continue;
    const k = normalizePluralLinkKey(e.arabic);
    if (!k) continue;
    const list = byKey.get(k);
    if (list) list.push(e);
    else byKey.set(k, [e]);
  }

  for (const sing of entries) {
    if (sing.pos !== 'İsim') continue;
    const plurals = extractPluralsFromEntry(sing);
    if (plurals.length === 0) continue;
    const singRoot = normalizeRootKey(sing.root);

    for (const pl of plurals) {
      const pKey = normalizePluralLinkKey(pl);
      const candidates = byKey.get(pKey);
      if (!candidates) continue;

      const pHamza = leadingNonAlHamza(pl);
      const pShaddas = countNonArticleShaddas(pl);

      for (const cand of candidates) {
        if (cand.id === sing.id) continue;
        const cHamza = leadingNonAlHamza(cand.arabic);
        if (pHamza && cHamza && pHamza !== cHamza) continue;
        const cShaddas = countNonArticleShaddas(cand.arabic);
        if (pShaddas === 0 && cShaddas > 0) continue;
        const candRoot = normalizeRootKey(cand.root);
        if (singRoot && candRoot && singRoot !== candRoot) continue;
        const candMeaning = cand.meanings?.[0]?.text || '';
        if (!isPluralLikeMeaning(candMeaning)) continue;

        const sp = singularToPluralIds.get(sing.id) ?? [];
        if (!sp.includes(cand.id)) sp.push(cand.id);
        singularToPluralIds.set(sing.id, sp);

        const ps = pluralToSingularIds.get(cand.id) ?? [];
        if (!ps.includes(sing.id)) ps.push(sing.id);
        pluralToSingularIds.set(cand.id, ps);

        if (!singularLabelByPluralId.has(cand.id)) {
          singularLabelByPluralId.set(cand.id, sing.arabic);
        }
      }
    }
  }

  return { singularToPluralIds, pluralToSingularIds, singularLabelByPluralId };
}

const TURKISH_FRONT_VOWEL_EXCEPTIONS = new Set([
  'saat', 'kalp', 'hayal', 'hal', 'harf', 'rol', 'alkol', 'gol', 'sembol',
  'dikkat', 'hakikat', 'seyahat', 'ikamet', 'adet', 'ibadet', 'ticaret', 'ziyaret',
  'sanat', 'cemaat', 'tabiat', 'kainat', 'kâinat', 'kanaat', 'şefaat', 'itaat',
  'sıhhat', 'evrak', 'idrak', 'istirahat', 'mülakat', 'nasihat', 'kabahat', 'felaket',
  'hamal', 'kemal', 'misal', 'meal', 'cehal', 'festival', 'sinyal', 'normal', 'lokal',
  'usul', 'kabul', 'makul', 'mahsul', 'meçhul', 'meşgul', 'meşru', 'mahluk', 'resul',
  'akıl', 'fikir', 'ömür', 'sabır', 'şehir', 'nehir', 'vakit', 'vücut', 'şükür', 'emir',
]);

/**
 * Birden çok anlamı virgülle ayrılan metinden yalnızca ilk anlamı döndürür.
 */
export function getFirstMeaning(text?: string): string {
  let t = (text || '').trim();
  t = t.replace(/^Çoğul ad çekimi\s*,?\s*/i, '').trim();
  t = t.replace(/\s*\([^)]*\)/g, '').trim();
  if (t.includes(',')) t = t.split(',')[0].trim();
  if (t.includes(';')) t = t.split(';')[0].trim();
  if (!t) return '';
  return t[0].toLocaleUpperCase('tr') + t.slice(1);
}

/**
 * Bağımsız çoğul kaydı olmayan isimlerin Türkçe ilk anlamından doğal çoğul karşılığı üretir.
 */
export function toTurkishPlural(word?: string): string {
  const w = (word || '').trim();
  if (!w) return '';
  const lw = w.toLocaleLowerCase('tr');
  if (lw.endsWith('limanı')) return w.slice(0, -1) + 'ları';
  if ((lw.endsWith('lar') || lw.endsWith('ler')) && lw !== 'dolar') return w;
  const lastToken = lw.split(/\s+/).pop() || lw;
  if (TURKISH_FRONT_VOWEL_EXCEPTIONS.has(lastToken)) return w + 'ler';
  const vowels = lw.match(/[aıoueiöüâîû]/g);
  if (!vowels || vowels.length === 0) return w + 'lar';
  const lv = vowels[vowels.length - 1];
  return 'eiöüî'.includes(lv) ? w + 'ler' : w + 'lar';
}



