import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SmartTextInput } from '../components/SmartTextInput';
import {
  CONTEXT_LIST,
  DIALECTS,
  Dialect,
  POS_LIST,
  UsageContext,
  WordEntry,
  WordPos,
} from '../types/dictionary';
import { ThemePalette } from '../theme/tokens';
import { formatRootDisplay } from '../utils/arabic';
import { SULASI_BABS, detectVerbBabFromArabic } from '../utils/verbBab';

interface AddWordScreenProps {
  palette: ThemePalette;
  onCreateWord: (entry: WordEntry) => void;
}

export function AddWordScreen({ palette, onCreateWord }: AddWordScreenProps) {
  const [arabic, setArabic] = useState('');
  const [translit, setTranslit] = useState('');
  const [root, setRoot] = useState('');
  const [dialect, setDialect] = useState<Dialect>('Fasih');
  const [pos, setPos] = useState<WordPos>('İsim');
  const [selectedBab, setSelectedBab] = useState('');
  const [meaning, setMeaning] = useState('');
  const [note, setNote] = useState('');
  const [exArabic, setExArabic] = useState('');
  const [exTurkish, setExTurkish] = useState('');
  const [exContext, setExContext] = useState<UsageContext>('Günlük');

  const detectedBab = pos === 'Fiil' ? detectVerbBabFromArabic(arabic) : null;
  const effectiveBab =
    pos === 'Fiil'
      ? detectedBab?.mode === 'auto'
        ? detectedBab.bab ?? undefined
        : selectedBab || detectedBab?.suggestedBab || undefined
      : undefined;

  const handleSubmit = () => {
    const now = new Date().toISOString().slice(0, 10);
    const id = `w_${Date.now()}`;
    const trimmedArabic = arabic.trim();
    const trimmedTranslit = translit.trim();
    const trimmedMeaning = meaning.trim();
    const trimmedExArabic = exArabic.trim();
    const trimmedExTurkish = exTurkish.trim();
    const formattedRoot = formatRootDisplay(root);

    onCreateWord({
      id,
      arabic: trimmedArabic || '—',
      translit: trimmedTranslit,
      root: formattedRoot || '—',
      dialect,
      pos,
      ...(effectiveBab ? { bab: effectiveBab } : {}),
      createdAt: now,
      meanings: [
        {
          id: `m_${Date.now()}`,
          text: trimmedMeaning || '—',
          note: note.trim() || undefined,
          author: 'Siz (Topluluk)',
          votes: 1,
          userVote: 1,
          verified: false,
          createdAt: 'Bugün',
        },
      ],
      examples:
        trimmedExArabic || trimmedExTurkish
          ? [
              {
                id: `e_${Date.now()}`,
                arabic: trimmedExArabic || '—',
                turkish: trimmedExTurkish || '—',
                context: exContext,
                author: 'Siz (Topluluk)',
                votes: 1,
                userVote: 1,
              },
            ]
          : [],
      comments: [],
    });
    setArabic('');
    setTranslit('');
    setRoot('');
    setSelectedBab('');
    setMeaning('');
    setNote('');
    setExArabic('');
    setExTurkish('');
  };

  const activeManualBab = selectedBab || detectedBab?.suggestedBab || '';

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView
        style={{ flex: 1, backgroundColor: palette.bg }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
        >
          <Text style={[styles.cardTitle, { color: palette.text }]}>Kelime Bilgileri</Text>

          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              {pos === 'Fiil' && detectedBab && (
                <View style={{ gap: 4 }}>
                  <Text style={[styles.label, { color: palette.textSecondary }]}>
                    {detectedBab.mode === 'auto' ? 'Bab (otomatik)' : 'Bab'}
                  </Text>
                  {detectedBab.mode === 'auto' ? (
                    <View
                      style={[
                        styles.input,
                        {
                          backgroundColor: palette.surface,
                          borderColor: palette.border,
                          justifyContent: 'center',
                          alignItems: 'center',
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 14, fontWeight: '700', color: palette.text }}>
                        {detectedBab.bab}
                      </Text>
                    </View>
                  ) : (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                      {SULASI_BABS.map((b) => {
                        const active = activeManualBab === b.value;
                        return (
                          <TouchableOpacity
                            key={b.value}
                            onPress={() => setSelectedBab(active && selectedBab ? '' : b.value)}
                            style={[
                              styles.chip,
                              {
                                paddingHorizontal: 8,
                                paddingVertical: 5,
                                backgroundColor: active ? palette.invertedBg : 'transparent',
                                borderColor: active ? palette.invertedBg : palette.border,
                              },
                            ]}
                          >
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: active ? '600' : '400',
                                color: active ? palette.invertedText : palette.textSecondary,
                              }}
                            >
                              {b.value}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}
            </View>

            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>Kelime Türü</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
                {POS_LIST.map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => setPos(p)}
                    style={[
                      styles.chip,
                      {
                        paddingHorizontal: 9,
                        paddingVertical: 5,
                        backgroundColor: pos === p ? palette.invertedBg : 'transparent',
                        borderColor: pos === p ? palette.invertedBg : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        color: pos === p ? palette.invertedText : palette.textSecondary,
                      }}
                    >
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <Text style={[styles.label, { color: palette.textSecondary }]}>
            Arapça Kelime (harekeli veya harekesiz)
          </Text>
          <SmartTextInput
            keyboardMode="ar"
            value={arabic}
            onChangeText={setArabic}
            placeholder="Örn: مَرْحَبًا"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                color: palette.text,
                textAlign: 'right',
                fontSize: 18,
              },
            ]}
          />

          <Text style={[styles.label, { color: palette.textSecondary }]}>
            Okunuş (Latin)
          </Text>
          <SmartTextInput
            keyboardMode="tr"
            value={translit}
            onChangeText={setTranslit}
            placeholder="Örn: merhaben"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
            ]}
          />

          <Text style={[styles.label, { color: palette.textSecondary }]}>
            Kök (Cezir)
          </Text>
          <SmartTextInput
            keyboardMode="ar"
            value={root}
            onChangeText={(val) => setRoot(formatRootDisplay(val))}
            onBlur={() => setRoot((prev) => formatRootDisplay(prev))}
            autoCorrect={false}
            autoCapitalize="none"
            placeholder="Örn: ر ح ب"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                color: palette.text,
                textAlign: 'right',
              },
            ]}
          />

          <Text style={[styles.label, { color: palette.textSecondary }]}>Lehçe / Kapsam</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {DIALECTS.map((d) => (
              <TouchableOpacity
                key={d}
                onPress={() => setDialect(d)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: dialect === d ? palette.invertedBg : 'transparent',
                    borderColor: dialect === d ? palette.invertedBg : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: dialect === d ? palette.invertedText : palette.textSecondary,
                  }}
                >
                  {d}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.label, { color: palette.textSecondary }]}>Türkçe Anlam</Text>
          <SmartTextInput
            keyboardMode="tr"
            value={meaning}
            onChangeText={setMeaning}
            placeholder="Örn: Merhaba, hoş geldiniz"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
            ]}
          />

          <Text style={[styles.label, { color: palette.textSecondary }]}>
            Kullanım Notu (isteğe bağlı)
          </Text>
          <SmartTextInput
            keyboardMode="tr"
            value={note}
            onChangeText={setNote}
            placeholder="Çoğul hali, bölge farkı vb."
            placeholderTextColor={palette.textMuted}
            multiline
            style={[
              styles.input,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                color: palette.text,
                minHeight: 64,
              },
            ]}
          />

          <View style={[styles.dividerSection, { borderTopColor: palette.border }]}>
            <Text style={[styles.subSectionTitle, { color: palette.text }]}>
              İlk Örnek Cümle (isteğe bağlı)
            </Text>
            <SmartTextInput
              keyboardMode="ar"
              value={exArabic}
              onChangeText={setExArabic}
              placeholder="Arapça örnek cümle..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  color: palette.text,
                  textAlign: 'right',
                },
              ]}
            />
            <SmartTextInput
              keyboardMode="tr"
              value={exTurkish}
              onChangeText={setExTurkish}
              placeholder="Türkçe çevirisi..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
              ]}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {CONTEXT_LIST.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setExContext(c)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: exContext === c ? palette.invertedBg : 'transparent',
                      borderColor: exContext === c ? palette.invertedBg : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: exContext === c ? palette.invertedText : palette.textSecondary,
                    }}
                  >
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.fixedFooter,
          { backgroundColor: palette.bg, borderTopColor: palette.border },
        ]}
      >
        <TouchableOpacity
          onPress={handleSubmit}
          style={[styles.submitBtn, { backgroundColor: palette.invertedBg }]}
        >
          <Text style={{ color: palette.invertedText, fontSize: 14, fontWeight: '700' }}>
            Sözlüğe Ekle
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 24 },
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  subSectionTitle: { fontSize: 13, fontWeight: '700', marginBottom: 2 },
  dividerSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 8,
    paddingTop: 12,
    gap: 8,
  },
  label: { fontSize: 12, fontWeight: '500', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  fixedFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
  },
  submitBtn: { borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
});
