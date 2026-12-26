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

      {/* Gündüz / Gece Modu */}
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
      </View>

      {/* Uygulama İçi Arapça Klavye */}
      <View
        style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
      >
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: palette.text }]}>
              Uygulama İçi Arapça Klavye
            </Text>
            <Text style={{ fontSize: 12, color: palette.textMuted }}>
              {settings.useBuiltInArabicKeyboard
                ? 'Tüm yazı alanlarında ortak TR / ع çubuğu aktif'
                : 'Kapalı · Yalnızca telefon klavyesi kullanılır'}
            </Text>
          </View>
          <Switch
            value={settings.useBuiltInArabicKeyboard}
            onValueChange={(v) =>
              onUpdateSettings({ useBuiltInArabicKeyboard: v })
            }
          />
        </View>
      </View>

      {/* Tek Birleşik Yazı Önizleme, Boyut ve Karakter Kartı */}
      {(() => {
        const sizeIdx = Math.max(
          0,
          FONT_SIZES.findIndex((s) => s.id === settings.fontSize),
        );
        const canShrink = sizeIdx > 0;
        const canGrow = sizeIdx < FONT_SIZES.length - 1;
        return (
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.card,
                borderColor: palette.border,
                padding: 0,
                overflow: 'hidden',
              },
            ]}
          >
            <View style={{ paddingHorizontal: 18, paddingTop: 22, paddingBottom: 16, alignItems: 'center', gap: 14 }}>
              <Text
                style={{
                  fontSize: size.wordSize,
                  lineHeight: size.wordSize * arFont.lineHeightMultiplier,
                  fontFamily: arFont.fontFamily,
                  fontWeight: arFont.fontWeight,
                  color: palette.text,
                  textAlign: 'center',
                  writingDirection: 'rtl',
                }}
              >
                {formatArabicDisplay('كِتَابٌ وَقَلَمٌ', settings.showHareke)}
              </Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <TouchableOpacity
                  disabled={!canShrink}
                  onPress={() => onUpdateSettings({ fontSize: FONT_SIZES[sizeIdx - 1].id })}
                  accessibilityLabel="Yazı boyutunu küçült"
                  style={[
                    styles.stepBtn,
                    { borderColor: palette.border, opacity: canShrink ? 1 : 0.3 },
                  ]}
                >
                  <Text style={{ fontSize: 18, fontWeight: '600', color: palette.text, lineHeight: 20 }}>
                    −
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={!canGrow}
                  onPress={() => onUpdateSettings({ fontSize: FONT_SIZES[sizeIdx + 1].id })}
                  accessibilityLabel="Yazı boyutunu büyüt"
                  style={[
                    styles.stepBtn,
                    { borderColor: palette.border, opacity: canGrow ? 1 : 0.3 },
                  ]}
                >
                  <Text style={{ fontSize: 18, fontWeight: '600', color: palette.text, lineHeight: 20 }}>
                    +
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View
              style={{
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: palette.border,
                padding: 12,
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              {ARABIC_FONTS.map((f) => {
                const active = settings.fontFamily === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    onPress={() => onUpdateSettings({ fontFamily: f.id })}
                    style={[
                      styles.fontNameBtn,
                      {
                        backgroundColor: active ? palette.invertedBg : 'transparent',
                        borderColor: active ? palette.invertedBg : palette.border,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: active ? palette.invertedText : palette.text,
                      }}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );
      })()}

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
            Sözlük Paketleri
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
        <Text style={{ fontSize: 11, color: palette.textMuted, textAlign: 'center', marginTop: 2 }}>
          Veri kaynağı: Vikisözlük / Kaikki.org (CC BY-SA 4.0, EN–TR köprü)
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 36 },
  card: { borderWidth: 1, borderRadius: 18, padding: 14 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  rowTitle: { fontSize: 14, fontWeight: '600' },
  divider: { height: 1, marginVertical: 8 },
  stepBtn: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fontNameBtn: {
    width: '48%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
