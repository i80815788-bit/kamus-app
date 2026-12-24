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

