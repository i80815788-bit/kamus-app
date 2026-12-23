import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppSettings, WordEntry } from '../types/dictionary';
import {
  ARABIC_FONTS,
  FONT_SIZES,
  ThemePalette,
  getArabicFontSpec,
  getSizeSpec,
} from '../theme/tokens';
import { formatArabicDisplay } from '../utils/arabic';

interface SettingsScreenProps {
  entries: WordEntry[];
  settings: AppSettings;
  palette: ThemePalette;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenDialectPacks: () => void;
  onResetData: () => void;
}

export function SettingsScreen({
  entries,
  settings,
  palette,
  onUpdateSettings,
  onOpenDialectPacks,
  onResetData,
}: SettingsScreenProps) {
  const size = getSizeSpec(settings.fontSize);
  const arFont = getArabicFontSpec(settings.fontFamily);
  const availableEntries = entries.filter(
    (e) =>
      e.dialect === 'Fasih' || settings.downloadedDialects.includes(e.dialect),
  );
  const totalMeanings = availableEntries.reduce(
    (sum, e) => sum + e.meanings.length,
    0,
  );
  const totalExamples = availableEntries.reduce(
    (sum, e) => sum + e.examples.length,
    0,
  );
  const activePacksLabel = [
    'Fasih (Temel)',
    ...settings.downloadedDialects,
  ].join(', ');
  const myWordsCount = entries.filter((e) =>
    e.meanings.some((m) => m.author === 'Siz (Topluluk)'),
  ).length;
  const myCommentsCount = entries.reduce(
    (sum, e) => sum + e.comments.filter((c) => c.author === 'Siz (Topluluk)').length,
    0,
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.content}
    >
      {/* Profil Özet Kartı */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.card,
            borderColor: palette.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          },
        ]}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 999,
            backgroundColor: palette.invertedBg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: palette.invertedText, fontWeight: '700', fontSize: 16 }}>
            T
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowTitle, { color: palette.text }]}>Topluluk Üyesi</Text>
          <Text style={{ fontSize: 12, color: palette.textMuted }}>
            {myWordsCount} kelime katkısı · {myCommentsCount} yorum
          </Text>
        </View>
      </View>

      <Text
        style={{
          fontSize: 11,
          fontWeight: '700',
          color: palette.textMuted,
          letterSpacing: 0.8,
          textTransform: 'uppercase',
          marginTop: 4,
        }}
      >
        Ayarlar
      </Text>

      {/* Gündüz / Gece Modu & Hareke */}
      <View
        style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
      >
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: palette.text }]}>
              Gece Modu (Koyu Tema)
            </Text>
            <Text style={{ fontSize: 12, color: palette.textMuted }}>
              {settings.theme === 'dark' ? 'Gece modu aktif' : 'Gündüz modu aktif'}
            </Text>
          </View>
          <Switch
            value={settings.theme === 'dark'}
            onValueChange={(v) => onUpdateSettings({ theme: v ? 'dark' : 'light' })}
          />
        </View>
        <View style={[styles.divider, { backgroundColor: palette.border }]} />
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: palette.text }]}>Hareke Gösterimi</Text>
            <Text style={{ fontSize: 12, color: palette.textMuted }}>
              Kapalıyken tüm kelimeler harekesiz görünür
            </Text>
          </View>
          <Switch
            value={settings.showHareke}
            onValueChange={(v) => onUpdateSettings({ showHareke: v })}
          />
        </View>
      </View>

      {/* Canlı Önizleme */}
      <View
        style={[
          styles.previewCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={{ fontSize: 12, color: palette.textMuted }}>Canlı Yazı Önizlemesi</Text>
        <Text
          style={{
            fontSize: size.wordSize,
            lineHeight: size.wordSize * arFont.lineHeightMultiplier,
            fontFamily: arFont.fontFamily,
            fontWeight: arFont.fontWeight,
            color: palette.text,
            textAlign: 'center',
            writingDirection: 'rtl',
            marginVertical: 6,
          }}
        >
          {formatArabicDisplay('اَلْكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ', settings.showHareke)}
        </Text>
        <Text style={{ fontSize: 12, color: palette.textSecondary }}>
          Güzel söz sadakadır.
        </Text>
      </View>

      {/* Lehçe Paketleri */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.card,
            borderColor: palette.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowTitle, { color: palette.text }]}>
            Lehçe Paketleri
          </Text>
          <Text style={{ fontSize: 12, color: palette.textMuted }} numberOfLines={1}>
            Aktif: {activePacksLabel}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onOpenDialectPacks}
          style={{
            borderWidth: 1,
            borderColor: palette.border,
            borderRadius: 999,
            paddingHorizontal: 14,
            paddingVertical: 7,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
            Yönet
          </Text>
        </TouchableOpacity>
      </View>

      {/* Yazı Boyutu */}
      <View
        style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border, gap: 10 }]}
      >
        <Text style={[styles.rowTitle, { color: palette.text }]}>Arapça Yazı Boyutu</Text>
        <View style={styles.sizeGrid}>
          {FONT_SIZES.map((s) => {
            const active = settings.fontSize === s.id;
            return (
              <TouchableOpacity
                key={s.id}
                onPress={() => onUpdateSettings({ fontSize: s.id })}
                style={[
                  styles.sizeBtn,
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
                  {s.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Yazı Karakteri */}
      <View
        style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border, gap: 8 }]}
      >
        <Text style={[styles.rowTitle, { color: palette.text }]}>Arapça Yazı Karakteri</Text>
        {ARABIC_FONTS.map((f) => {
          const active = settings.fontFamily === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              onPress={() => onUpdateSettings({ fontFamily: f.id })}
              style={[
                styles.fontOption,
                {
                  backgroundColor: active ? palette.invertedBg : 'transparent',
                  borderColor: active ? palette.invertedBg : palette.border,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: active ? palette.invertedText : palette.text,
                  }}
                >
                  {f.label}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: active ? palette.invertedText : palette.textMuted,
                    opacity: active ? 0.8 : 1,
                  }}
                >
                  {f.description}
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 18,
                  fontFamily: f.fontFamily,
                  fontWeight: f.fontWeight,
                  color: active ? palette.invertedText : palette.text,
                  writingDirection: 'rtl',
                }}
              >
                {formatArabicDisplay('كِتَابٌ', settings.showHareke)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Çevrimdışı Depo */}
      <View
        style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border, gap: 12 }]}
      >
        <Text style={[styles.rowTitle, { color: palette.text }]}>
          Çevrimdışı Sözlük Deposu
        </Text>
        <View style={styles.statsRow}>
          <View style={[styles.statBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: palette.text }}>
              {availableEntries.length}
            </Text>
            <Text style={{ fontSize: 11, color: palette.textMuted }}>Kelime</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: palette.text }}>
              {totalMeanings}
            </Text>
            <Text style={{ fontSize: 11, color: palette.textMuted }}>Anlam</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: palette.text }}>
              {totalExamples}
            </Text>
            <Text style={{ fontSize: 11, color: palette.textMuted }}>Örnek</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={onResetData}
          style={[styles.resetBtn, { borderColor: palette.border }]}
        >
          <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
            Varsayılan Veriye Sıfırla
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 36 },
  previewCard: { borderWidth: 1, borderRadius: 18, padding: 20, alignItems: 'center' },
  card: { borderWidth: 1, borderRadius: 18, padding: 14 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  rowTitle: { fontSize: 14, fontWeight: '600' },
  divider: { height: 1, marginVertical: 8 },
  sizeGrid: { flexDirection: 'row', gap: 8 },
  sizeBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: 'center',
  },
  fontOption: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statsRow: { flexDirection: 'row', gap: 8 },
  statBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  resetBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
});
