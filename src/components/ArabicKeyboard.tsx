import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ThemePalette, getArabicFontSpec } from '../theme/tokens';
import { ArabicFontPreset } from '../types/dictionary';

interface ArabicKeyboardProps {
  visible: boolean;
  palette: ThemePalette;
  fontFamily: ArabicFontPreset;
  onInsert: (text: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onClose: () => void;
}

const TOP_STRIP_HAMZA = ['أ', 'إ', 'آ', 'ء', 'ؤ', 'ئ'];
const TOP_STRIP_HAREKE = ['َ', 'ِ', 'ُ', 'ْ', 'ّ', 'ً', 'ٍ', 'ٌ'];

const ROW_1 = ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج'];
const ROW_2 = ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'];
const ROW_3 = ['ذ', 'د', 'ظ', 'ز', 'ر', 'و', 'ة', 'ى'];

export function ArabicKeyboard({
  visible,
  palette,
  fontFamily,
  onInsert,
  onBackspace,
  onClear,
  onClose,
}: ArabicKeyboardProps) {
  if (!visible) return null;
  const arFont = getArabicFontSpec(fontFamily);

  const renderKey = (ch: string, idx: number, wide = false) => (
    <TouchableOpacity
      key={`${ch}_${idx}`}
      onPress={() => onInsert(ch)}
      activeOpacity={0.55}
      accessibilityLabel={ch}
      style={[
        styles.key,
        wide && { flex: 1.25 },
        {
          backgroundColor: palette.card,
          borderColor: palette.border,
        },
      ]}
    >
      <Text
        style={{
          fontSize: 19,
          fontFamily: arFont.fontFamily,
          fontWeight: arFont.fontWeight,
          color: palette.text,
          includeFontPadding: false,
        }}
      >
        {ch}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
        },
      ]}
    >
      {/* Hemze ve Hareke Hızlı Şeridi */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.topStrip}
        keyboardShouldPersistTaps="always"
      >
        {TOP_STRIP_HAMZA.map((ch, idx) => (
          <TouchableOpacity
            key={`h_${ch}_${idx}`}
            onPress={() => onInsert(ch)}
            activeOpacity={0.55}
            style={[
              styles.chipKey,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Text
              style={{
                fontSize: 16,
                fontFamily: arFont.fontFamily,
                color: palette.text,
              }}
            >
              {ch}
            </Text>
          </TouchableOpacity>
        ))}
        <View
          style={{
            width: 1,
            height: 20,
            backgroundColor: palette.border,
            marginHorizontal: 2,
          }}
        />
        {TOP_STRIP_HAREKE.map((ch, idx) => (
          <TouchableOpacity
            key={`d_${idx}`}
            onPress={() => onInsert(ch)}
            activeOpacity={0.55}
            style={[
              styles.chipKey,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Text
              style={{
                fontSize: 18,
                fontFamily: arFont.fontFamily,
                color: palette.text,
              }}
            >
              {'◌' + ch}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Satır 1 (11 tuş) */}
      <View style={styles.row}>{ROW_1.map((ch, idx) => renderKey(ch, idx))}</View>

      {/* Satır 2 (11 tuş) */}
      <View style={styles.row}>{ROW_2.map((ch, idx) => renderKey(ch, idx))}</View>

      {/* Satır 3 (8 harf + Sil) */}
      <View style={styles.row}>
        {ROW_3.map((ch, idx) => renderKey(ch, idx, true))}
        <TouchableOpacity
          onPress={onBackspace}
          onLongPress={onClear}
          activeOpacity={0.55}
          accessibilityLabel="Sil"
          style={[
            styles.key,
            styles.backspaceKey,
            { backgroundColor: palette.badgeBg, borderColor: palette.border },
          ]}
        >
          <Text style={{ fontSize: 17, fontWeight: '600', color: palette.text }}>⌫</Text>
        </TouchableOpacity>
      </View>

      {/* Alt İşlem Satırı */}
      <View style={styles.bottomRow}>
        <TouchableOpacity
          onPress={onClose}
          activeOpacity={0.6}
          accessibilityLabel="Klavyeyi gizle"
          style={[
            styles.actionKey,
            { flex: 0.9, backgroundColor: palette.badgeBg, borderColor: palette.border },
          ]}
        >
          <Text style={{ fontSize: 15, color: palette.text }}>▾</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onInsert(' ')}
          activeOpacity={0.6}
          accessibilityLabel="Boşluk"
          style={[
            styles.actionKey,
            { flex: 3.4, backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={{ fontSize: 12, color: palette.textMuted, fontWeight: '500' }}>
            Boşluk
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onClear}
          activeOpacity={0.6}
          accessibilityLabel="Temizle"
          style={[
            styles.actionKey,
            { flex: 1.3, backgroundColor: palette.badgeBg, borderColor: palette.border },
          ]}
        >
          <Text style={{ fontSize: 12, color: palette.text, fontWeight: '500' }}>
            Temizle
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onClose}
          activeOpacity={0.75}
          accessibilityLabel="Tamam"
          style={[
            styles.actionKey,
            { flex: 1.2, backgroundColor: palette.invertedBg, borderColor: palette.invertedBg },
          ]}
        >
          <Text style={{ fontSize: 12, color: palette.invertedText, fontWeight: '600' }}>
            Tamam
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 2,
    paddingTop: 4,
    paddingBottom: 10,
    gap: 2,
  },
  topStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 0,
    paddingBottom: 1,
  },
  chipKey: {
    minWidth: 34,
    height: 32,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 1.5,
  },
  key: {
    flex: 1,
    height: 44,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backspaceKey: {
    flex: 1.75,
  },
  bottomRow: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 0,
  },
  actionKey: {
    height: 38,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
