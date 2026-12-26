import React, { useRef, useState } from 'react';
import {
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

const TOP_STRIP_HAREKE = ['َ', 'ِ', 'ُ', 'ْ', 'ّ', 'ً', 'ٍ', 'ٌ'];

const SECONDARY_MAP: Record<string, string> = {
  'ب': 'أ',
  'ث': 'ئ',
  'ي': 'آ',
  'ق': 'ؤ',
  'ظ': 'ء',
  'ف': 'إ',
};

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
  const [holdingAltKey, setHoldingAltKey] = useState<string | null>(null);
  const longPressFiredRef = useRef<string | null>(null);

  if (!visible) return null;
  const arFont = getArabicFontSpec(fontFamily);

  const renderKey = (ch: string, idx: number, wide = false) => {
    const alt = SECONDARY_MAP[ch];
    const isHoldingAlt = holdingAltKey === ch && Boolean(alt);

    return (
      <View key={`${ch}_${idx}`} style={[styles.keyWrap, wide && { flex: 1.25 }]}>
        {isHoldingAlt && alt && (
          <View
            pointerEvents="none"
            style={[
              styles.altPopup,
              {
                backgroundColor: palette.invertedBg,
                borderColor: palette.borderStrong,
              },
            ]}
          >
            <Text
              style={{
                fontSize: 22,
                fontFamily: arFont.fontFamily,
                fontWeight: arFont.fontWeight,
                color: palette.invertedText,
                includeFontPadding: false,
              }}
            >
              {alt}
            </Text>
          </View>
        )}
        <TouchableOpacity
          delayLongPress={240}
          onPress={() => {
            if (longPressFiredRef.current === ch) {
              longPressFiredRef.current = null;
              return;
            }
            onInsert(ch);
          }}
          onLongPress={
            alt
              ? () => {
                  longPressFiredRef.current = ch;
                  setHoldingAltKey(ch);
                }
              : undefined
          }
          onPressOut={
            alt
              ? () => {
                  if (longPressFiredRef.current === ch) {
                    setHoldingAltKey(null);
                    onInsert(alt);
                    setTimeout(() => {
                      if (longPressFiredRef.current === ch) {
                        longPressFiredRef.current = null;
                      }
                    }, 50);
                  }
                }
              : undefined
          }
          activeOpacity={0.55}
          accessibilityLabel={alt ? `${ch}, uzun bas: ${alt}` : ch}
          style={[
            styles.key,
            alt ? styles.keyHasAlt : null,
            {
              backgroundColor: isHoldingAlt ? palette.badgeBg : palette.card,
              borderColor: palette.border,
            },
          ]}
        >
          {alt && (
            <Text
              pointerEvents="none"
              style={[
                styles.secondaryHint,
                {
                  color: palette.textMuted,
                  fontFamily: arFont.fontFamily,
                },
              ]}
            >
              {alt}
            </Text>
          )}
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
      </View>
    );
  };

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
      {/* Sabit Hareke Satırı (kaydırmasız, tam genişlik) */}
      <View style={styles.topStrip}>
        {TOP_STRIP_HAREKE.map((ch, idx) => (
          <TouchableOpacity
            key={`d_${idx}`}
            onPress={() => onInsert(ch)}
            activeOpacity={0.55}
            accessibilityLabel="Hareke"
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
                includeFontPadding: false,
              }}
            >
              {'◌' + ch}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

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
    alignItems: 'stretch',
    gap: 1.5,
    paddingHorizontal: 0,
    paddingBottom: 1,
  },
  chipKey: {
    flex: 1,
    height: 34,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: 1.5,
  },
  keyWrap: {
    flex: 1,
    position: 'relative',
  },
  key: {
    flex: 1,
    height: 44,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyHasAlt: {
    paddingTop: 9,
  },
  secondaryHint: {
    position: 'absolute',
    top: 1,
    right: 3,
    fontSize: 9.5,
    lineHeight: 11,
  },
  altPopup: {
    position: 'absolute',
    bottom: 48,
    alignSelf: 'center',
    minWidth: 42,
    height: 46,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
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
