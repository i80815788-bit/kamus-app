import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArabicKeyboard } from '../components/ArabicKeyboard';
import {
  AppSettings,
  DialectFilter,
  VerbPreposition,
  WordEntry,
} from '../types/dictionary';
import { ThemePalette, getArabicFontSpec, getSizeSpec } from '../theme/tokens';
import {
  buildPluralLinkMaps,
  extractPluralsFromEntry,
  formatArabicDisplay,
  getFirstMeaning,
  normalizeForSearch,
  stripDefiniteAl,
  stripHareke,
  toTurkishPlural,
} from '../utils/arabic';

type SortOption = 'top' | 'votes' | 'new';

interface SearchScreenProps {
  entries: WordEntry[];
  settings: AppSettings;
  palette: ThemePalette;
  onSelectWord: (wordId: string) => void;
  onGoToAdd: () => void;
  onOpenDialectPacks: () => void;
}

function totalVotes(entry: WordEntry): number {
  return entry.meanings.reduce((acc, m) => acc + m.votes, 0);
}

interface SearchIndex {
  arKey: string;
  arNoAl: string;
  trKey: string;
  rootKey: string;
  meaningKey: string;
  meaningParts: string[];
  isPastVerb: boolean;
  plurals: string[];
  pluralKeys: string[];
  pluralNoAlKeys: string[];
  prepositions: VerbPreposition[];
  prepKeys: string[];
}

function isPastTenseVerb(entry: WordEntry): boolean {
  if (entry.pos !== 'Fiil') return false;
  const rawAr = (entry.arabic || '').trim();
  const plain = stripHareke(rawAr).replace(/[\u0640]/g, '').trim();
  if (!plain || plain.includes(' ')) return false;
  const len = plain.length;
  if (len < 2 || len > 7) return false;
  // Başında muzari "ي" olan formlar (ör. يَكُون، يحب، يشتري) mazi değil
  if (plain.startsWith('ي')) return false;
  if (plain.startsWith('و') && len >= 4 && (plain.endsWith('وا') || plain.endsWith('نا'))) return false;
  const mText = (entry.meanings[0]?.text || '').toLocaleLowerCase('tr');
  const isInfinitive = /(mak|mek)\b/.test(mText);
  if (!isInfinitive && /(iyor|ıyor|uyor|üyor|ırım|irim|urum|ürüm|ırız|iriz|uruz|ürüz|acak|ecek)/.test(mText)) return false;
  if (plain.startsWith('انف') && len === 6) return false;
  if (/\u064E$/.test(rawAr) && isInfinitive) return true;
  if (isInfinitive) {
    if (plain.startsWith('ن') && len === 4 && !plain.startsWith('نا') && !plain.endsWith('ى')) return false;
    return true;
  }
  return false;
}

function buildSearchIndex(entry: WordEntry): SearchIndex {
  const arKey = normalizeForSearch(entry.arabic);
  const arNoAl = stripDefiniteAl(entry.arabic, arKey);
  const trKey = normalizeForSearch(entry.translit);
  const rootKey = normalizeForSearch(entry.root).replace(/\s+/g, '');
  const meaningRawList = entry.meanings.map((m) => m.text || '');
  const meaningKey = normalizeForSearch(meaningRawList.join(' , '));
  const meaningParts = meaningRawList
    .flatMap((t) => t.split(/[,;/]/))
    .map(normalizeForSearch)
    .filter(Boolean);
  const isPastVerb = isPastTenseVerb(entry);
  const plurals = extractPluralsFromEntry(entry);
  const pluralKeys = plurals.map(normalizeForSearch).filter(Boolean);
  const pluralNoAlKeys = plurals
    .map((p, i) => stripDefiniteAl(p, pluralKeys[i]))
    .filter(Boolean);
  const prepositions = Array.isArray(entry.prepositions) ? entry.prepositions : [];
  const prepKeys = prepositions.map((p) => normalizeForSearch(p.prep).replace(/\s+/g, ''));
  return {
    arKey,
    arNoAl,
    trKey,
    rootKey,
    meaningKey,
    meaningParts,
    isPastVerb,
    plurals,
    pluralKeys,
    pluralNoAlKeys,
    prepositions,
    prepKeys,
  };
}

function getMatchedPreposition(idx: SearchIndex, q: string): VerbPreposition | null {
  if (!q || idx.prepositions.length === 0) return null;
  if (!/[\u0621-\u064A]/.test(q)) return null;
  const parts = q.split(' ').filter(Boolean);
  if (parts.length < 2) return null;
  const verbQ = parts[0];
  const prepQ = parts.slice(1).join('');
  if (idx.arKey !== verbQ && idx.arNoAl !== verbQ) return null;
  for (let i = 0; i < idx.prepositions.length; i++) {
    if (idx.prepKeys[i] === prepQ) return idx.prepositions[i];
  }
  for (let i = 0; i < idx.prepositions.length; i++) {
    if (idx.prepKeys[i] && idx.prepKeys[i].startsWith(prepQ)) return idx.prepositions[i];
  }
  return null;
}

function scoreEntryMatch(idx: SearchIndex, q: string, rawQ: string): number {
  if (!q) return 0;
  const isArabic = /[\u0621-\u064A]/.test(q);
  const qCompact = q.replace(/\s+/g, '');
  const isRootPattern = isArabic && rawQ.includes('-');

  if (isRootPattern) {
    if (idx.rootKey && idx.rootKey !== '—' && idx.rootKey === qCompact) return 100;
    if (idx.arKey.includes(qCompact)) return 75;
    return 0;
  }

  if (isArabic) {
    if (getMatchedPreposition(idx, q)) return 100;
    const qNoAlStripped = stripDefiniteAl(rawQ, q);
    const qNoAl = qNoAlStripped !== q ? qNoAlStripped : '';
    if (idx.arKey === q || idx.arNoAl === q) return 100;
    if (q.length >= 3 && idx.isPastVerb && idx.rootKey && idx.rootKey !== '—' && idx.rootKey === qCompact) return 100;
    // Çoğul kalıpla birebir eşleşme -> tekil kaydı doğrudan üstte getir
    if (
      idx.pluralKeys.includes(q) ||
      idx.pluralNoAlKeys.includes(q) ||
      (qNoAl && (idx.pluralNoAlKeys.includes(qNoAl) || idx.pluralKeys.includes(qNoAl)))
    ) {
      return 98;
    }
    if (idx.arKey.startsWith(q)) return 92;
    if (q.length >= 2 && idx.pluralKeys.some((pk) => pk.startsWith(q))) return 88;
    if (q.length >= 2 && idx.arNoAl.startsWith(q)) return 84;
    if (q.length >= 2 && idx.pluralNoAlKeys.some((pk) => pk.startsWith(q))) return 82;
    if (qNoAl && (idx.arNoAl.startsWith(qNoAl) || idx.arKey.startsWith(qNoAl))) return 80;
    if (qNoAl && qNoAl.length >= 2 && idx.pluralNoAlKeys.some((pk) => pk.startsWith(qNoAl))) return 79;
    // 1-2 harfli Arapça aramalarda yalnızca o harflerle başlayan kelimeleri öner
    if (q.length <= 2) return 0;
    if (` ${idx.arKey}`.includes(` ${q}`)) return 62;
    if (idx.arKey.includes(q)) return 46;
    if (idx.rootKey && idx.rootKey !== '—' && idx.rootKey === qCompact) return 35;
    return 0;
  }

  if (idx.trKey === q || idx.meaningParts.includes(q)) return 100;
  if (idx.trKey.startsWith(q) || idx.meaningParts.some((p) => p.startsWith(q))) return 86;
  if (` ${idx.meaningKey}`.includes(` ${q}`) || ` ${idx.trKey}`.includes(` ${q}`)) return 64;
  if (idx.meaningKey.includes(q) || idx.trKey.includes(q)) return 42;
  return 0;
}

function getMatchedPluralForm(idx: SearchIndex, q: string, rawQ: string): string | null {
  if (!q || !/[\u0621-\u064A]/.test(q) || rawQ.includes('-')) return null;
  if (idx.plurals.length === 0) return null;

  const qNoAlStripped = stripDefiniteAl(rawQ, q);
  const qNoAl = qNoAlStripped !== q ? qNoAlStripped : '';

  const directExact =
    idx.arKey === q ||
    idx.arNoAl === q ||
    (qNoAl && (idx.arNoAl === qNoAl || idx.arKey === qNoAl));
  if (directExact) return null;

  for (let i = 0; i < idx.plurals.length; i++) {
    const pk = idx.pluralKeys[i] || '';
    const pNoAl = idx.pluralNoAlKeys[i] || '';
    if (pk === q || pNoAl === q || (qNoAl && (pNoAl === qNoAl || pk === qNoAl))) {
      return idx.plurals[i];
    }
  }

  const directPrefix =
    idx.arKey.startsWith(q) ||
    (q.length >= 2 && idx.arNoAl.startsWith(q)) ||
    (qNoAl && (idx.arNoAl.startsWith(qNoAl) || idx.arKey.startsWith(qNoAl)));
  if (directPrefix) return null;

  if (q.length >= 2) {
    for (let i = 0; i < idx.plurals.length; i++) {
      const pk = idx.pluralKeys[i] || '';
      const pNoAl = idx.pluralNoAlKeys[i] || '';
      if (
        pk.startsWith(q) ||
        pNoAl.startsWith(q) ||
        (qNoAl && qNoAl.length >= 2 && pNoAl.startsWith(qNoAl))
      ) {
        return idx.plurals[i];
      }
    }
  }

  return null;
}

export function SearchScreen({
  entries,
  settings,
  palette,
  onSelectWord,
  onGoToAdd,
  onOpenDialectPacks,
}: SearchScreenProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [dialect, setDialect] = useState<DialectFilter>('Tümü');
  const [sortBy, setSortBy] = useState<SortOption>('top');
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [arabicKeyboardOpen, setArabicKeyboardOpen] = useState(false);

  const handleToggleArabicKeyboard = () => {
    setAttachMenuOpen(false);
    setArabicKeyboardOpen((prev) => {
      const next = !prev;
      if (next) Keyboard.dismiss();
      return next;
    });
  };

  const handleInsertArabic = (ch: string) => {
    setQuery((prev) => prev + ch);
  };

  const handleBackspaceArabic = () => {
    setQuery((prev) => {
      const chars = Array.from(prev);
      chars.pop();
      return chars.join('');
    });
  };

  useEffect(() => {
    if (!query) {
      setDebouncedQuery('');
      return;
    }
    const timer = setTimeout(() => setDebouncedQuery(query), 90);
    return () => clearTimeout(timer);
  }, [query]);

  const handlePickAttachment = (label: string) => {
    setAttachMenuOpen(false);
    Alert.alert(
      label,
      `${label} ile arama/kelime tarama özelliği cihaz derlemesinde (expo-image-picker / expo-document-picker) bağlanacaktır.`,
    );
  };

  const handleVoiceSearch = () => {
    setAttachMenuOpen(false);
    setArabicKeyboardOpen(false);
    Alert.alert(
      'Sesle Yazma',
      'Konuşarak arama için telefon klavyesindeki mikrofonu kullanabilir veya mobil derlemede yerleşik ses tanıma bağlantısını etkinleştirebilirsiniz.',
    );
  };

  const size = getSizeSpec(settings.fontSize);
  const arFont = getArabicFontSpec(settings.fontFamily);

  const visibleDialects = useMemo<DialectFilter[]>(() => {
    const list: DialectFilter[] = ['Tümü'];
    if (settings.showFasihPill) list.push('Fasih');
    list.push(...settings.downloadedDialects);
    return list;
  }, [settings.showFasihPill, settings.downloadedDialects]);

  const activeDialect: DialectFilter = visibleDialects.includes(dialect)
    ? dialect
    : 'Tümü';

  const indexedEntries = useMemo(
    () => entries.map((entry) => ({ entry, index: buildSearchIndex(entry) })),
    [entries],
  );

  const indexedById = useMemo(() => {
    const map = new Map<string, { entry: WordEntry; index: SearchIndex }>();
    indexedEntries.forEach((item) => map.set(item.entry.id, item));
    return map;
  }, [indexedEntries]);

  const pluralLinks = useMemo(() => buildPluralLinkMaps(entries), [entries]);

  const hasQuery = useMemo(
    () => Boolean(normalizeForSearch(debouncedQuery)),
    [debouncedQuery],
  );

  const filtered = useMemo(() => {
    const q = normalizeForSearch(debouncedQuery);
    if (!q) return [];
    const isArabicQuery = /[\u0621-\u064A]/.test(q);
    type ScoredItem = {
      entry: WordEntry;
      score: number;
      isPastVerb: number;
      isExactAr: number;
      arLen: number;
    };
    const scoredMap = new Map<string, ScoredItem>();

    const isEligible = (entry: WordEntry) => {
      const available =
        entry.dialect === 'Fasih' ||
        settings.downloadedDialects.includes(entry.dialect);
      if (!available) return false;
      if (activeDialect !== 'Tümü' && entry.dialect !== activeDialect) return false;
      return true;
    };

    for (const { entry, index } of indexedEntries) {
      if (!isEligible(entry)) continue;
      const score = scoreEntryMatch(index, q, debouncedQuery);
      if (score > 0) {
        scoredMap.set(entry.id, {
          entry,
          score,
          isPastVerb: index.isPastVerb ? 1 : 0,
          isExactAr: index.arKey === q || index.arNoAl === q ? 1 : 0,
          arLen: index.arKey.length,
        });
      }
    }

    // Arapça aramada tekil/çoğul ayna kopyalarını temizle (aranan kelime daima tek kartta sağda kalsın)
    if (isArabicQuery) {
      const metaMap = new Map<string, { matchedByPlural: boolean; directHit: boolean }>();
      for (const item of scoredMap.values()) {
        const idx = indexedById.get(item.entry.id)?.index;
        const matchedByPlural = Boolean(idx && getMatchedPluralForm(idx, q, debouncedQuery));
        metaMap.set(item.entry.id, {
          matchedByPlural,
          directHit: !matchedByPlural && item.score >= 80,
        });
      }

      for (const item of Array.from(scoredMap.values())) {
        const meta = metaMap.get(item.entry.id);
        if (!meta?.directHit) continue;

        const linkedSingulars = pluralLinks.pluralToSingularIds.get(item.entry.id);
        if (linkedSingulars) {
          linkedSingulars.forEach((sid) => {
            const sMeta = metaMap.get(sid);
            if (sMeta && sMeta.matchedByPlural && !sMeta.directHit) {
              scoredMap.delete(sid);
            }
          });
        }

        const linkedPlurals = pluralLinks.singularToPluralIds.get(item.entry.id);
        if (linkedPlurals) {
          linkedPlurals.forEach((pid) => {
            const pItem = scoredMap.get(pid);
            const pMeta = metaMap.get(pid);
            if (pItem && pMeta && !pMeta.directHit) {
              scoredMap.delete(pid);
            } else if (pItem) {
              const pIdx = indexedById.get(pid)?.index;
              const pExact = Boolean(pIdx && (pIdx.arKey === q || pIdx.arNoAl === q));
              if (!pExact) {
                scoredMap.delete(pid);
              }
            }
          });
        }
      }
    }

    const scored = Array.from(scoredMap.values());

    if (sortBy === 'votes') {
      scored.sort((a, b) => {
        const aTop = a.score >= 80 ? 1 : 0;
        const bTop = b.score >= 80 ? 1 : 0;
        if (bTop !== aTop) return bTop - aTop;
        return totalVotes(b.entry) - totalVotes(a.entry);
      });
    } else if (sortBy === 'new') {
      scored.sort((a, b) => {
        const aTop = a.score >= 80 ? 1 : 0;
        const bTop = b.score >= 80 ? 1 : 0;
        if (bTop !== aTop) return bTop - aTop;
        return b.entry.createdAt.localeCompare(a.entry.createdAt);
      });
    } else {
      scored.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (b.isPastVerb !== a.isPastVerb) return b.isPastVerb - a.isPastVerb;
        if (b.isExactAr !== a.isExactAr) return b.isExactAr - a.isExactAr;
        const av = a.entry.meanings.some((m) => m.verified) ? 1 : 0;
        const bv = b.entry.meanings.some((m) => m.verified) ? 1 : 0;
        if (bv !== av) return bv - av;
        const vd = totalVotes(b.entry) - totalVotes(a.entry);
        if (vd !== 0) return vd;
        return a.arLen - b.arLen;
      });
    }
    return scored.map((item) => item.entry);
  }, [indexedEntries, indexedById, pluralLinks, debouncedQuery, activeDialect, sortBy, settings.downloadedDialects]);

  const undownloadedMatches = useMemo(() => {
    const q = normalizeForSearch(debouncedQuery);
    if (!q) return [];
    const counts = new Map<string, number>();
    indexedEntries.forEach(({ entry, index }) => {
      if (
        entry.dialect === 'Fasih' ||
        settings.downloadedDialects.includes(entry.dialect)
      ) {
        return;
      }
      if (scoreEntryMatch(index, q, debouncedQuery) > 0) {
        counts.set(entry.dialect, (counts.get(entry.dialect) ?? 0) + 1);
      }
    });
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [indexedEntries, debouncedQuery, settings.downloadedDialects]);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        style={{ flex: 1, backgroundColor: palette.bg }}
        contentContainerStyle={[
          styles.listContent,
          { flexGrow: 1, paddingBottom: arabicKeyboardOpen ? 310 : 92 },
        ]}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={20}
        maxToRenderPerBatch={20}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pillRow}
            >
              {visibleDialects.map((item) => {
                const active = item === activeDialect;
                return (
                  <TouchableOpacity
                    key={item}
                    onPress={() => setDialect(item)}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: active ? palette.invertedBg : 'transparent',
                        borderColor: active ? palette.invertedBg : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: active ? palette.invertedText : palette.textSecondary,
                      }}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                onPress={() => {
                  setArabicKeyboardOpen(false);
                  onOpenDialectPacks();
                }}
                accessibilityLabel="Lehçe ekle veya indir"
                style={[
                  styles.addDialectBtn,
                  { borderColor: palette.border },
                ]}
              >
                <Text style={{ fontSize: 16, fontWeight: '500', color: palette.text, lineHeight: 18 }}>
                  +
                </Text>
              </TouchableOpacity>
            </ScrollView>

            {hasQuery && (
              <View
                style={[
                  styles.metaRow,
                  filtered.length > 0 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: palette.border,
                    paddingBottom: 10,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, color: palette.textMuted }} numberOfLines={1}>
                  {filtered.length} kelime
                </Text>
                <View style={styles.sortGroup}>
                  {(
                    [
                      ['top', 'Öne Çıkan'],
                      ['votes', 'En Çok Oy'],
                      ['new', 'Yeni'],
                    ] as [SortOption, string][]
                  ).map(([key, label]) => (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setSortBy(key)}
                      style={[
                        styles.sortBtn,
                        sortBy === key && { backgroundColor: palette.surface },
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: 12,
                          fontWeight: sortBy === key ? '600' : '400',
                          color: sortBy === key ? palette.text : palette.textMuted,
                        }}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>
        }
        ListFooterComponent={
          undownloadedMatches.length > 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  marginTop: 6,
                },
              ]}
            >
              <Text style={{ fontSize: 12, color: palette.textSecondary, textAlign: 'center' }}>
                Diğer lehçe paketlerinde eşleşme bulundu:{' '}
                {undownloadedMatches
                  .map((m) => `${m.name} (${m.count})`)
                  .join(', ')}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setArabicKeyboardOpen(false);
                  onOpenDialectPacks();
                }}
                style={[styles.primaryBtn, { backgroundColor: palette.invertedBg }]}
              >
                <Text style={{ color: palette.invertedText, fontSize: 12, fontWeight: '600' }}>
                  + Lehçe İndir
                </Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        ListEmptyComponent={
          hasQuery ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <Text style={{ color: palette.text, fontWeight: '600', fontSize: 14 }}>
                {undownloadedMatches.length > 0
                  ? 'Aktif sözlükte eşleşme yok'
                  : 'Sonuç bulunamadı'}
              </Text>
              <Text
                style={{
                  color: palette.textMuted,
                  fontSize: 12,
                  textAlign: 'center',
                  marginTop: 6,
                }}
              >
                {undownloadedMatches.length > 0
                  ? 'Aşağıdan ilgili lehçe paketini indirebilirsiniz.'
                  : 'Bu kelimeyi topluluk sözlüğüne ilk siz ekleyebilirsiniz.'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setArabicKeyboardOpen(false);
                  onGoToAdd();
                }}
                style={[styles.primaryBtn, { backgroundColor: palette.invertedBg }]}
              >
                <Text style={{ color: palette.invertedText, fontSize: 12, fontWeight: '600' }}>
                  Yeni Kelime Ekle
                </Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const topMeaning = [...item.meanings].sort(
            (a, b) => Number(b.verified) - Number(a.verified) || b.votes - a.votes,
          )[0];
          const rawTopText = topMeaning?.text ?? 'Anlam bekleniyor';
          const idx = indexedById.get(item.id)?.index;
          const pluralList = idx?.plurals ?? [];
          const linkedPluralIds = pluralLinks.singularToPluralIds.get(item.id) ?? [];
          const linkedSingularIds = pluralLinks.pluralToSingularIds.get(item.id) ?? [];
          const singularLabel = pluralLinks.singularLabelByPluralId.get(item.id) ?? '';

          const q = normalizeForSearch(debouncedQuery);
          const matchedPrep = idx ? getMatchedPreposition(idx, q) : null;
          const matchedPluralRaw = !matchedPrep && idx ? getMatchedPluralForm(idx, q, debouncedQuery) : null;
          const hasPluralCounterpart = !matchedPrep && pluralList.length > 0;
          const hasSingularCounterpart = !matchedPrep && !hasPluralCounterpart && Boolean(singularLabel);
          const hasCounterpart = hasPluralCounterpart || hasSingularCounterpart;

          let rightArabicRaw = matchedPrep ? `${item.arabic} ${matchedPrep.prep}` : item.arabic;
          let rightMeaning = matchedPrep
            ? matchedPrep.meaning
            : hasCounterpart
              ? getFirstMeaning(rawTopText) || rawTopText
              : rawTopText;
          let leftMarker = '';
          let leftArabicRaw = '';
          let leftMeaning = '';
          let leftTargetId = '';

          if (hasPluralCounterpart) {
            const firstLinkedPlural = linkedPluralIds
              .map((pid) => indexedById.get(pid)?.entry)
              .find(Boolean);
            const linkedTop = firstLinkedPlural
              ? [...firstLinkedPlural.meanings].sort(
                  (a, b) => Number(b.verified) - Number(a.verified) || b.votes - a.votes,
                )[0]?.text
              : '';
            const candidate = getFirstMeaning(linkedTop);
            const pluralMeaning =
              candidate &&
              candidate.length <= 20 &&
              !candidate.toLocaleLowerCase('tr').includes('ya da') &&
              /(lar|ler)$/i.test(candidate)
                ? candidate
                : toTurkishPlural(getFirstMeaning(rawTopText));

            if (matchedPluralRaw) {
              // Çoğul arandı: çoğul sağda (işaretsiz), tekil solda [م] işaretiyle
              rightArabicRaw = matchedPluralRaw;
              rightMeaning = pluralMeaning;
              leftMarker = '[م]';
              leftArabicRaw = item.arabic;
              leftMeaning = getFirstMeaning(rawTopText) || rawTopText;
              leftTargetId = item.id;
            } else {
              // Tekil arandı: tekil sağda (işaretsiz), çoğul solda [ج] işaretiyle
              leftMarker = '[ج]';
              leftArabicRaw = pluralList.join(' / ');
              leftMeaning = pluralMeaning;
              leftTargetId = firstLinkedPlural?.id ?? '';
            }
          } else if (hasSingularCounterpart) {
            leftMarker = '[م]';
            leftArabicRaw = singularLabel;
            const firstLinkedSingular = linkedSingularIds
              .map((sid) => indexedById.get(sid)?.entry)
              .find(Boolean);
            const singTop = firstLinkedSingular
              ? [...firstLinkedSingular.meanings].sort(
                  (a, b) => Number(b.verified) - Number(a.verified) || b.votes - a.votes,
                )[0]?.text
              : '';
            leftMeaning = getFirstMeaning(singTop);
            leftTargetId = firstLinkedSingular?.id ?? '';
          }

          const rightArabic = formatArabicDisplay(rightArabicRaw, settings.showHareke);
          const leftArabic = leftArabicRaw
            ? formatArabicDisplay(leftArabicRaw, settings.showHareke)
            : '';
          const leftFontSize =
            leftArabicRaw.length > 12
              ? Math.max(18, size.wordSize - 6)
              : Math.max(20, size.wordSize - 3);
          const plainRight = formatArabicDisplay(rightArabicRaw, false).trim();
          const rightFontSize =
            plainRight.includes(' ') || plainRight.length >= 9
              ? Math.max(22, size.wordSize - 2)
              : size.wordSize;

          return (
            <TouchableOpacity
              onPress={() => {
                setArabicKeyboardOpen(false);
                onSelectWord(item.id);
              }}
              activeOpacity={0.65}
              style={[
                styles.card,
                { borderBottomColor: palette.border },
              ]}
            >
              {hasCounterpart ? (
                <View style={styles.cardTop}>
                  <TouchableOpacity
                    activeOpacity={0.65}
                    onPress={() => {
                      setArabicKeyboardOpen(false);
                      onSelectWord(leftTargetId || item.id);
                    }}
                    style={{ alignItems: 'flex-start', justifyContent: 'space-between', alignSelf: 'stretch', maxWidth: '52%', flexShrink: 1 }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Text
                        style={{
                          fontSize: Math.max(13, Math.round(leftFontSize * 0.62)),
                          color: palette.textMuted,
                          fontFamily: arFont.fontFamily,
                          writingDirection: 'rtl',
                        }}
                      >
                        {leftMarker}
                      </Text>
                      <Text
                        style={{
                          fontSize: leftFontSize,
                          lineHeight: leftFontSize * arFont.lineHeightMultiplier,
                          fontFamily: arFont.fontFamily,
                          fontWeight: arFont.fontWeight,
                          color: palette.text,
                          writingDirection: 'rtl',
                          textAlign: 'left',
                          flexShrink: 1,
                        }}
                      >
                        {leftArabic}
                      </Text>
                    </View>
                    {leftMeaning ? (
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: palette.textSecondary,
                          textAlign: 'left',
                          marginTop: 4,
                        }}
                      >
                        {leftMeaning}
                      </Text>
                    ) : null}
                  </TouchableOpacity>

                  <View style={{ alignItems: 'flex-end', justifyContent: 'space-between', alignSelf: 'stretch', maxWidth: '46%', flexShrink: 1 }}>
                    <Text
                      style={{
                        fontSize: rightFontSize,
                        lineHeight: rightFontSize * arFont.lineHeightMultiplier,
                        fontFamily: arFont.fontFamily,
                        fontWeight: arFont.fontWeight,
                        color: palette.text,
                        writingDirection: 'rtl',
                        textAlign: 'right',
                      }}
                    >
                      {rightArabic}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: palette.text,
                        textAlign: 'right',
                        marginTop: 4,
                      }}
                    >
                      {rightMeaning}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text
                    style={{
                      fontSize: rightFontSize,
                      lineHeight: rightFontSize * arFont.lineHeightMultiplier,
                      fontFamily: arFont.fontFamily,
                      fontWeight: arFont.fontWeight,
                      color: palette.text,
                      writingDirection: 'rtl',
                      textAlign: 'right',
                    }}
                  >
                    {rightArabic}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: palette.text,
                      textAlign: 'right',
                    }}
                  >
                    {rightMeaning}
                  </Text>
                  {!matchedPrep && (idx?.prepositions.length ?? 0) > 0 && (
                    <View style={{ width: '100%', gap: 3, marginTop: 2 }}>
                      {idx!.prepositions.map((p) => {
                        const prepArPx = Math.max(15, Math.min(23, Math.round(size.wordSize * 0.56)));
                        const prepTextPx =
                          settings.fontSize === 'xl'
                            ? 14
                            : settings.fontSize === 'lg'
                              ? 13.5
                              : 13;
                        const maxParts =
                          settings.fontSize === 'xl'
                            ? 1
                            : settings.fontSize === 'lg'
                              ? 2
                              : 3;
                        const parts = (p.meaning || '')
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean);
                        const fittedMeaning =
                          parts.length > 0 ? parts.slice(0, maxParts).join(', ') : p.meaning;
                        return (
                          <View
                            key={p.id}
                            style={{
                              width: '100%',
                              flexDirection: 'row',
                              alignItems: 'baseline',
                              justifyContent: 'flex-end',
                              gap: 8,
                            }}
                          >
                            <Text
                              numberOfLines={1}
                              ellipsizeMode="tail"
                              style={{
                                flexShrink: 1,
                                fontSize: prepTextPx,
                                color: palette.textSecondary,
                                textAlign: 'right',
                              }}
                            >
                              {fittedMeaning}
                            </Text>
                            <View
                              style={{
                                minWidth: 48,
                                flexDirection: 'row',
                                alignItems: 'baseline',
                                justifyContent: 'flex-end',
                                gap: 4,
                              }}
                            >
                              <Text
                                numberOfLines={1}
                                style={{
                                  minWidth: 30,
                                  textAlign: 'right',
                                  fontSize: prepArPx,
                                  lineHeight: prepArPx * 1.25,
                                  fontFamily: arFont.fontFamily,
                                  fontWeight: arFont.fontWeight,
                                  color: palette.text,
                                  writingDirection: 'rtl',
                                }}
                              >
                                {formatArabicDisplay(p.prep, settings.showHareke)}
                              </Text>
                              <Text
                                style={{
                                  fontSize: Math.max(12, Math.round(prepArPx * 0.72)),
                                  fontWeight: '600',
                                  color: palette.textMuted,
                                }}
                              >
                                +
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />

      {/* Dışarı dokunulduğunda ekleme menüsünü kapat */}
      {attachMenuOpen && (
        <Pressable
          style={styles.menuBackdrop}
          onPress={() => setAttachMenuOpen(false)}
        />
      )}

      {/* Sayfanın altında şeffaf arka plan üzerinde yüzen arama kutucuğu ve isteğe bağlı Arapça klavye */}
      <View
        pointerEvents="box-none"
        style={[
          styles.bottomSearchDock,
          arabicKeyboardOpen && { paddingHorizontal: 0, paddingBottom: 0 },
        ]}
      >
        <View
          pointerEvents="box-none"
          style={
            arabicKeyboardOpen
              ? { paddingHorizontal: 12, paddingBottom: 6 }
              : undefined
          }
        >
          {attachMenuOpen && (
            <View
              style={[
                styles.attachMenu,
                {
                  backgroundColor:
                    settings.theme === 'dark'
                      ? 'rgba(34,34,34,0.98)'
                      : 'rgba(255,255,255,0.98)',
                  borderColor: palette.border,
                },
              ]}
            >
              {(
                [
                  ['Kamera', '◉'],
                  ['Fotoğraflar', '◫'],
                  ['Dosyalar', '📎'],
                ] as [string, string][]
              ).map(([label, glyph]) => (
                <TouchableOpacity
                  key={label}
                  onPress={() => handlePickAttachment(label)}
                  style={styles.attachItem}
                >
                  <View
                    style={[
                      styles.attachIconCircle,
                      { backgroundColor: palette.badgeBg },
                    ]}
                  >
                    <Text style={{ fontSize: 15, color: palette.text }}>{glyph}</Text>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: palette.text }}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View
            style={[
              styles.searchPill,
              {
                backgroundColor:
                  settings.theme === 'dark'
                    ? 'rgba(22,22,22,0.92)'
                    : 'rgba(255,255,255,0.94)',
                borderColor: palette.border,
              },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                setArabicKeyboardOpen(false);
                setAttachMenuOpen((v) => !v);
              }}
              style={styles.capsuleIconBtn}
              accessibilityLabel="Kamera, fotoğraf veya dosya ekle"
            >
              <Text style={{ fontSize: 21, lineHeight: 22, color: palette.text, fontWeight: '400' }}>
                {attachMenuOpen ? '×' : '+'}
              </Text>
            </TouchableOpacity>

            <TextInput
              value={query}
              onChangeText={setQuery}
              showSoftInputOnFocus={!arabicKeyboardOpen}
              placeholder="Kelime veya anlam ara..."
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.text }]}
            />

            {query.length > 0 && (
              <TouchableOpacity
                onPress={() => setQuery('')}
                hitSlop={{ top: 14, bottom: 14, left: 12, right: 12 }}
                style={[styles.clearBtn, { backgroundColor: palette.badgeBg }]}
                accessibilityLabel="Aramayı temizle"
              >
                <Text style={{ fontSize: 15, lineHeight: 16, color: palette.text, fontWeight: '600' }}>×</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={handleToggleArabicKeyboard}
              style={[
                styles.capsuleIconBtn,
                arabicKeyboardOpen && { backgroundColor: palette.invertedBg },
              ]}
              accessibilityLabel="Arapça klavye"
              accessibilityState={{ expanded: arabicKeyboardOpen }}
            >
              <View
                style={[
                  styles.kbdIconOuter,
                  {
                    borderColor: arabicKeyboardOpen
                      ? palette.invertedText
                      : palette.text,
                  },
                ]}
              >
                <View style={styles.kbdIconRow}>
                  {[0, 1, 2, 3].map((k) => (
                    <View
                      key={k}
                      style={[
                        styles.kbdIconDot,
                        {
                          backgroundColor: arabicKeyboardOpen
                            ? palette.invertedText
                            : palette.text,
                        },
                      ]}
                    />
                  ))}
                </View>
                <View
                  style={[
                    styles.kbdIconSpace,
                    {
                      backgroundColor: arabicKeyboardOpen
                        ? palette.invertedText
                        : palette.text,
                    },
                  ]}
                />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleVoiceSearch}
              style={styles.capsuleIconBtn}
              accessibilityLabel="Konuşarak ara"
            >
              <Text style={{ fontSize: 16, color: palette.text }}>🎙</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ArabicKeyboard
          visible={arabicKeyboardOpen}
          palette={palette}
          fontFamily={settings.fontFamily}
          onInsert={handleInsertArabic}
          onBackspace={handleBackspaceArabic}
          onClear={() => setQuery('')}
          onClose={() => setArabicKeyboardOpen(false)}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  menuBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  bottomSearchDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingBottom: 28,
    paddingTop: 4,
    backgroundColor: 'transparent',
  },
  kbdIconOuter: {
    width: 19,
    height: 13,
    borderWidth: 1.5,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 2,
  },
  kbdIconRow: {
    flexDirection: 'row',
    gap: 2,
  },
  kbdIconDot: {
    width: 2,
    height: 2,
    borderRadius: 1,
  },
  kbdIconSpace: {
    width: 9,
    height: 1.5,
    borderRadius: 1,
  },
  attachMenu: {
    alignSelf: 'flex-start',
    width: 220,
    borderWidth: 1,
    borderRadius: 24,
    padding: 8,
    gap: 4,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  attachItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 16,
  },
  attachIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    height: 44,
    gap: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  capsuleIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
    paddingHorizontal: 4,
  },
  clearBtn: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listHeader: { gap: 10, paddingTop: 12, paddingBottom: 8 },
  pillRow: { gap: 8, paddingVertical: 2 },
  pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  addDialectBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  sortGroup: { flexDirection: 'row', gap: 2 },
  sortBtn: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: 8 },
  listContent: { paddingHorizontal: 16, paddingBottom: 92 },
  card: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  cardInfo: { flex: 1 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    marginTop: 12,
  },
  primaryBtn: {
    marginTop: 14,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
});
