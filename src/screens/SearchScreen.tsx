import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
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
import {
  AppSettings,
  DialectFilter,
  WordEntry,
} from '../types/dictionary';
import { ThemePalette, getArabicFontSpec, getSizeSpec } from '../theme/tokens';
import { formatArabicDisplay, normalizeForSearch } from '../utils/arabic';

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

export function SearchScreen({
  entries,
  settings,
  palette,
  onSelectWord,
  onGoToAdd,
  onOpenDialectPacks,
}: SearchScreenProps) {
  const [query, setQuery] = useState('');
  const [dialect, setDialect] = useState<DialectFilter>('Tümü');
  const [sortBy, setSortBy] = useState<SortOption>('top');
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);

  const handlePickAttachment = (label: string) => {
    setAttachMenuOpen(false);
    Alert.alert(
      label,
      `${label} ile arama/kelime tarama özelliği cihaz derlemesinde (expo-image-picker / expo-document-picker) bağlanacaktır.`,
    );
  };

  const handleVoiceSearch = () => {
    setAttachMenuOpen(false);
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

  const filtered = useMemo(() => {
    const q = normalizeForSearch(query);
    const list = entries.filter((entry) => {
      const available =
        entry.dialect === 'Fasih' ||
        settings.downloadedDialects.includes(entry.dialect);
      if (!available) return false;
      if (activeDialect !== 'Tümü' && entry.dialect !== activeDialect) return false;
      if (!q) return true;
      const haystack = [
        entry.arabic,
        entry.translit,
        entry.root,
        entry.dialect,
        entry.pos,
        ...entry.meanings.map((m) => `${m.text} ${m.note ?? ''}`),
        ...entry.examples.map((ex) => `${ex.arabic} ${ex.turkish}`),
      ]
        .map(normalizeForSearch)
        .join(' ');
      return haystack.includes(q);
    });

    if (sortBy === 'votes') {
      return [...list].sort((a, b) => totalVotes(b) - totalVotes(a));
    }
    if (sortBy === 'new') {
      return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return [...list].sort((a, b) => {
      const av = a.meanings.some((m) => m.verified) ? 1 : 0;
      const bv = b.meanings.some((m) => m.verified) ? 1 : 0;
      if (bv !== av) return bv - av;
      return totalVotes(b) - totalVotes(a);
    });
  }, [entries, query, activeDialect, sortBy, settings.downloadedDialects]);

  const undownloadedMatches = useMemo(() => {
    const q = normalizeForSearch(query);
    if (!q) return [];
    const counts = new Map<string, number>();
    entries.forEach((entry) => {
      if (
        entry.dialect === 'Fasih' ||
        settings.downloadedDialects.includes(entry.dialect)
      ) {
        return;
      }
      const haystack = [
        entry.arabic,
        entry.translit,
        entry.root,
        entry.dialect,
        entry.pos,
        ...entry.meanings.map((m) => `${m.text} ${m.note ?? ''}`),
        ...entry.examples.map((ex) => `${ex.arabic} ${ex.turkish}`),
      ]
        .map(normalizeForSearch)
        .join(' ');
      if (haystack.includes(q)) {
        counts.set(entry.dialect, (counts.get(entry.dialect) ?? 0) + 1);
      }
    });
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [entries, query, settings.downloadedDialects]);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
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
                onPress={onOpenDialectPacks}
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
                onPress={onOpenDialectPacks}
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
              onPress={onGoToAdd}
              style={[styles.primaryBtn, { backgroundColor: palette.invertedBg }]}
            >
              <Text style={{ color: palette.invertedText, fontSize: 12, fontWeight: '600' }}>
                Yeni Kelime Ekle
              </Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => {
          const topMeaning = [...item.meanings].sort(
            (a, b) => Number(b.verified) - Number(a.verified) || b.votes - a.votes,
          )[0];
          const verified = item.meanings.some((m) => m.verified);
          const plainAr = formatArabicDisplay(item.arabic, false).trim();
          const isLongPhrase = plainAr.includes(' ') || plainAr.length >= 9;
          return (
            <TouchableOpacity
              onPress={() => onSelectWord(item.id)}
              activeOpacity={0.65}
              style={[
                styles.card,
                { borderBottomColor: palette.border },
              ]}
            >
              {isLongPhrase ? (
                <View style={{ gap: 6 }}>
                  <View style={styles.tagRow}>
                    <View style={[styles.badge, { backgroundColor: palette.badgeBg }]}>
                      <Text style={{ fontSize: 11, fontWeight: '600', color: palette.badgeText }}>
                        {item.dialect}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, color: palette.textMuted }}>
                      {item.pos}
                    </Text>
                    {verified && (
                      <Text style={{ fontSize: 11, fontWeight: '600', color: palette.text }}>
                        ✓ Doğrulandı
                      </Text>
                    )}
                  </View>
                  <Text
                    style={{
                      fontSize: Math.max(22, size.wordSize - 2),
                      lineHeight: Math.max(22, size.wordSize - 2) * arFont.lineHeightMultiplier,
                      fontFamily: arFont.fontFamily,
                      fontWeight: arFont.fontWeight,
                      color: palette.text,
                      writingDirection: 'rtl',
                      textAlign: 'right',
                    }}
                  >
                    {formatArabicDisplay(item.arabic, settings.showHareke)}
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: palette.text }}>
                    {topMeaning?.text ?? 'Anlam bekleniyor'}
                  </Text>
                  <Text style={{ fontSize: 12, color: palette.textMuted }}>
                    {item.translit}
                    {item.root && item.root !== '—' ? ` · Kök: ${item.root}` : ''}
                  </Text>
                </View>
              ) : (
                <View style={styles.cardTop}>
                  <View style={styles.cardInfo}>
                    <View style={styles.tagRow}>
                      <View style={[styles.badge, { backgroundColor: palette.badgeBg }]}>
                        <Text style={{ fontSize: 11, fontWeight: '600', color: palette.badgeText }}>
                          {item.dialect}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11, color: palette.textMuted }}>
                        {item.pos}
                      </Text>
                      {verified && (
                        <Text style={{ fontSize: 11, fontWeight: '600', color: palette.text }}>
                          ✓ Doğrulandı
                        </Text>
                      )}
                    </View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: palette.text,
                        marginTop: 6,
                      }}
                    >
                      {topMeaning?.text ?? 'Anlam bekleniyor'}
                    </Text>
                    <Text style={{ fontSize: 12, color: palette.textMuted, marginTop: 3 }}>
                      {item.translit}
                      {item.root && item.root !== '—' ? ` · Kök: ${item.root}` : ''}
                    </Text>
                  </View>

                  <Text
                    style={{
                      fontSize: size.wordSize,
                      lineHeight: size.wordSize * arFont.lineHeightMultiplier,
                      fontFamily: arFont.fontFamily,
                      fontWeight: arFont.fontWeight,
                      color: palette.text,
                      writingDirection: 'rtl',
                      textAlign: 'right',
                      paddingLeft: 12,
                      maxWidth: '46%',
                    }}
                  >
                    {formatArabicDisplay(item.arabic, settings.showHareke)}
                  </Text>
                </View>
              )}

              <View style={[styles.cardFooter, { borderTopColor: palette.border }]}>
                <Text style={{ fontSize: 11, color: palette.textMuted }}>
                  {item.meanings.length} anlam · {item.examples.length} örnek ·{' '}
                  {item.comments.length} yorum
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '600', color: palette.text }}>
                  {totalVotes(item)} oy
                </Text>
              </View>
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

      {/* Sayfanın altında şeffaf arka plan üzerinde yüzen arama kutucuğu */}
      <View pointerEvents="box-none" style={styles.bottomSearchDock}>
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
            onPress={() => setAttachMenuOpen((v) => !v)}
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
            placeholder="Kelime veya anlam ara..."
            placeholderTextColor={palette.textMuted}
            style={[styles.searchInput, { color: palette.text }]}
          />

          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => setQuery('')}
              style={[styles.clearBtn, { backgroundColor: palette.badgeBg }]}
              accessibilityLabel="Aramayı temizle"
            >
              <Text style={{ fontSize: 13, color: palette.text, fontWeight: '600' }}>×</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={handleVoiceSearch}
            style={styles.capsuleIconBtn}
            accessibilityLabel="Konuşarak ara"
          >
            <Text style={{ fontSize: 16, color: palette.text }}>🎙</Text>
          </TouchableOpacity>
        </View>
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
    width: 24,
    height: 24,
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
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardInfo: { flex: 1 },
  tagRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  cardFooter: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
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
