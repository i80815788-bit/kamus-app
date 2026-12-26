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
  targetHeight?: number | null;
  onInsert: (text: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onClose: () => void;
}

const STANDARD_PANEL_HEIGHT = 243;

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
  targetHeight,
  onInsert,
  onBackspace,
  onClear,
  onClose,
}: ArabicKeyboardProps) {
  const [holdingAltKey, setHoldingAltKey] = useState<string | null>(null);
  const longPressFiredRef = useRef<string | null>(null);

  if (!visible) return null;
  const arFont = getArabicFontSpec(fontFamily);

  const hasMatchedHeight = typeof targetHeight === 'number' && targetHeight > 0;
  const extraHeight = hasMatchedHeight ? Math.max(0, targetHeight - STANDARD_PANEL_HEIGHT) : 0;
  const dynamicPadBottom = hasMatchedHeight
    ? 10 + Math.min(18, Math.round(extraHeight * 0.22))
    : 10;
  const availableRowsHeight = hasMatchedHeight
    ? Math.max(160, targetHeight - 4 - dynamicPadBottom - 8 - 1)
    : 220;
  // Row weights: strip(38) + row1(48) + row2(48) + row3(48) + bottom(38) = 220
  const estimatedLetterKeyHeight = hasMatchedHeight
    ? Math.round((availableRowsHeight * 48) / 220)
    : 48;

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
                bottom: estimatedLetterKeyHeight + 4,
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
            hasMatchedHeight ? { height: '100%' } : null,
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
                  color: palette.textSecondary,
                  fontFamily: arFont.fontFamily,
                  fontWeight: '700',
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

  const renderHarekeGlyph = (ch: string) => {
    const isLower = ch === 'ِ' || ch === 'ٍ';
    const bar = (
      <View
        style={{
          width: 18,
          height: 2,
          borderRadius: 1,
          backgroundColor: palette.text,
          opacity: 0.35,
        }}
      />
    );
    let mark: React.ReactNode;
    if (ch === 'َ' || ch === 'ِ') {
      mark = (
        <View
          style={{
            width: 11,
            height: 2.5,
            borderRadius: 1.5,
            backgroundColor: palette.text,
            transform: [{ rotate: '-28deg' }],
          }}
        />
      );
    } else if (ch === 'ً' || ch === 'ٍ') {
      mark = (
        <View style={{ gap: 2.5, alignItems: 'center' }}>
          {[0, 1].map((i) => (
            <View
              key={i}
              style={{
                width: 11,
                height: 2.2,
                borderRadius: 1.5,
                backgroundColor: palette.text,
                transform: [{ rotate: '-28deg' }],
              }}
            />
          ))}
        </View>
      );
    } else if (ch === 'ْ') {
      mark = (
        <View
          style={{
            width: 9,
            height: 9,
            borderRadius: 5,
            borderWidth: 2.2,
            borderColor: palette.text,
          }}
        />
      );
    } else if (ch === 'ّ') {
      mark = (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <View
            style={{
              width: 6.5,
              height: 7.5,
              borderLeftWidth: 2.2,
              borderRightWidth: 2.2,
              borderBottomWidth: 2.2,
              borderColor: palette.text,
              borderBottomLeftRadius: 4,
              borderBottomRightRadius: 4,
            }}
          />
          <View
            style={{
              width: 6.5,
              height: 7.5,
              marginLeft: -2.2,
              borderLeftWidth: 2.2,
              borderRightWidth: 2.2,
              borderBottomWidth: 2.2,
              borderColor: palette.text,
              borderBottomLeftRadius: 4,
              borderBottomRightRadius: 4,
            }}
          />
        </View>
      );
    } else {
      // Damme / Dammeteyn
      mark = (
        <Text
          style={{
            fontSize: ch === 'ٌ' ? 24 : 26,
            fontWeight: '700',
            lineHeight: 22,
            color: palette.text,
            includeFontPadding: false,
            marginBottom: -12,
            marginTop: -6,
          }}
        >
          {ch}
        </Text>
      );
    }

    return (
      <View
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          gap: isLower ? 4 : 3,
        }}
      >
        {isLower ? (
          <>
            {bar}
            {mark}
          </>
        ) : (
          <>
            {mark}
            {bar}
          </>
        )}
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        hasMatchedHeight
          ? {
              height: targetHeight,
              paddingBottom: dynamicPadBottom,
            }
          : null,
        {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
        },
      ]}
    >
      {/* Sabit Hareke Satırı (düz çizgi üstünde/altında belirgin harekeler) */}
      <View style={[styles.topStrip, hasMatchedHeight ? { flex: 38 } : null]}>
        {TOP_STRIP_HAREKE.map((ch, idx) => (
          <TouchableOpacity
            key={`d_${idx}`}
            onPress={() => onInsert(ch)}
            activeOpacity={0.55}
            accessibilityLabel="Hareke"
            style={[
              styles.chipKey,
              hasMatchedHeight ? { height: '100%' } : null,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            {renderHarekeGlyph(ch)}
          </TouchableOpacity>
        ))}
      </View>

      {/* Satır 1 (11 tuş) */}
      <View style={[styles.row, hasMatchedHeight ? { flex: 48 } : null]}>
        {ROW_1.map((ch, idx) => renderKey(ch, idx))}
      </View>

      {/* Satır 2 (11 tuş) */}
      <View style={[styles.row, hasMatchedHeight ? { flex: 48 } : null]}>
        {ROW_2.map((ch, idx) => renderKey(ch, idx))}
      </View>

      {/* Satır 3 (8 harf + Sil) */}
      <View style={[styles.row, hasMatchedHeight ? { flex: 48 } : null]}>
        {ROW_3.map((ch, idx) => renderKey(ch, idx, true))}
        <TouchableOpacity
          onPress={onBackspace}
          onLongPress={onClear}
          activeOpacity={0.55}
          accessibilityLabel="Sil"
          style={[
            styles.key,
            styles.backspaceKey,
            hasMatchedHeight ? { height: '100%' } : null,
            { backgroundColor: palette.badgeBg, borderColor: palette.border },
          ]}
        >
          <Text style={{ fontSize: 17, fontWeight: '600', color: palette.text }}>⌫</Text>
        </TouchableOpacity>
      </View>

      {/* Alt İşlem Satırı */}
      <View style={[styles.bottomRow, hasMatchedHeight ? { flex: 38 } : null]}>
        <TouchableOpacity
          onPress={onClose}
          activeOpacity={0.6}
          accessibilityLabel="Klavyeyi gizle"
          style={[
            styles.actionKey,
            hasMatchedHeight ? { height: '100%' } : null,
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
            hasMatchedHeight ? { height: '100%' } : null,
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
            hasMatchedHeight ? { height: '100%' } : null,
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
            hasMatchedHeight ? { height: '100%' } : null,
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
    height: 38,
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
    height: 48,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyHasAlt: {
    paddingTop: 13,
  },
  secondaryHint: {
    position: 'absolute',
    top: 2,
    right: 3,
    fontSize: 12.5,
    lineHeight: 13,
    fontWeight: '700',
  },
  altPopup: {
    position: 'absolute',
    bottom: 52,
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
