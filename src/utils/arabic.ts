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
