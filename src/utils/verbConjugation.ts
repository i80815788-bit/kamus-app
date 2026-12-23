/**
 * Türkçe mastar anlamından (ör. "Benzemek", "Yazmak", "Rezerve etmek")
 * Mazi / Muzari / Masdar / Emir karşılıklarını üretir.
 */
export interface TurkishVerbGlosses {
  mazi: string;
  muzari: string;
  masdar: string;
  emir: string;
}

const BACK_VOWELS = new Set(['a', 'ı', 'o', 'u']);
const ALL_VOWELS = new Set(['a', 'e', 'ı', 'i', 'o', 'ö', 'u', 'ü']);
const VOICELESS = new Set(['f', 's', 't', 'k', 'ç', 'ş', 'h', 'p']);

function lastVowel(word: string): string {
  for (let i = word.length - 1; i >= 0; i--) {
    if (ALL_VOWELS.has(word[i])) return word[i];
  }
  return 'e';
}

function trLower(s: string): string {
  return s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
}

function trCap(s: string): string {
  if (!s) return s;
  const first = s[0];
  const up = first === 'i' ? 'İ' : first === 'ı' ? 'I' : first.toUpperCase();
  return up + s.slice(1);
}

function fourWay(v: string): string {
  if (v === 'a' || v === 'ı') return 'ı';
  if (v === 'o' || v === 'u') return 'u';
  if (v === 'ö' || v === 'ü') return 'ü';
  return 'i';
}

function conjugateSingleStem(stemRaw: string): TurkishVerbGlosses {
  const s = trLower(stemRaw);
  // Yaygın düzensiz Türkçe fiiller
  if (s === 'et' || s.endsWith(' et')) {
    const pre = s.slice(0, -2);
    return {
      mazi: trCap(`${pre}etti`),
      muzari: trCap(`${pre}ediyor`),
      masdar: trCap(`${pre}etmek`),
      emir: trCap(`${pre}et`),
    };
  }
  if (s === 'git' || s.endsWith(' git')) {
    const pre = s.slice(0, -3);
    return {
      mazi: trCap(`${pre}gitti`),
      muzari: trCap(`${pre}gidiyor`),
      masdar: trCap(`${pre}gitmek`),
      emir: trCap(`${pre}git`),
    };
  }
  if (s === 'de') {
    return { mazi: 'Dedi', muzari: 'Diyor', masdar: 'Demek', emir: 'De' };
  }
  if (s === 'ye') {
    return { mazi: 'Yedi', muzari: 'Yiyor', masdar: 'Yemek', emir: 'Ye' };
  }
  if (s === 'seyret') {
    return { mazi: 'Seyretti', muzari: 'Seyrediyor', masdar: 'Seyretmek', emir: 'Seyret' };
  }

  const lv = lastVowel(s);
  const lastChar = s[s.length - 1];
  const endsWithVowel = ALL_VOWELS.has(lastChar);
  const dCons = VOICELESS.has(lastChar) ? 't' : 'd';
  const i4 = fourWay(lv);

  const mazi = `${s}${dCons}${i4}`;
  // Şimdiki zaman (-iyor): ünlü ile bitiyorsa son ünlü daralır (benze -> benziyor, oyna -> oynuyor, oku -> okuyor)
  let muzariStem = s;
  if (endsWithVowel) {
    if (s.length > 1) {
      muzariStem = s.slice(0, -1) + i4;
    }
  } else {
    // yumuşama: tat -> tadıyor, güt -> güdüyor (temel kural)
    muzariStem = `${s}${i4}`;
  }
  const muzari = `${muzariStem}yor`;
  const masdar = BACK_VOWELS.has(lv) ? `${s}mak` : `${s}mek`;
  return {
    mazi: trCap(mazi),
    muzari: trCap(muzari),
    masdar: trCap(masdar),
    emir: trCap(s),
  };
}

export function conjugateTurkishVerb(meaningText: string): TurkishVerbGlosses | null {
  if (!meaningText) return null;
  // İlk anlam parçasını al (ör. "Benzemek, andırmak" -> "Benzemek")
  const firstPart = meaningText.split(/[,;/]/)[0].trim();
  const clean = trLower(firstPart).replace(/\([^)]*\)/g, '').trim();
  const m = clean.match(/^(.+?)(mak|mek)$/);
  if (!m) return null;
  const stem = m[1].trim();
  if (!stem) return null;
  return conjugateSingleStem(stem);
}
