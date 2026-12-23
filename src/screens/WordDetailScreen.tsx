import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AppSettings,
  CONTEXT_LIST,
  UsageContext,
  WordEntry,
} from '../types/dictionary';
import { ThemePalette, getArabicFontSpec, getSizeSpec } from '../theme/tokens';
import { formatArabicDisplay } from '../utils/arabic';

interface WordDetailScreenProps {
  entry: WordEntry;
  settings: AppSettings;
  palette: ThemePalette;
  onToggleHareke: () => void;
  onVoteMeaning: (wordId: string, meaningId: string, dir: -1 | 1) => void;
  onToggleVerifyMeaning: (wordId: string, meaningId: string) => void;
  onAddMeaning: (wordId: string, text: string, note: string) => void;
  onVoteExample: (wordId: string, exampleId: string) => void;
  onAddExample: (
    wordId: string,
    arabic: string,
    turkish: string,
    context: UsageContext,
  ) => void;
  onAddComment: (wordId: string, text: string) => void;
}

export function WordDetailScreen({
  entry,
  settings,
  palette,
  onToggleHareke,
  onVoteMeaning,
  onToggleVerifyMeaning,
  onAddMeaning,
  onVoteExample,
  onAddExample,
  onAddComment,
}: WordDetailScreenProps) {
  const [showMeaningForm, setShowMeaningForm] = useState(false);
  const [meaningText, setMeaningText] = useState('');
  const [meaningNote, setMeaningNote] = useState('');

  const [showExampleForm, setShowExampleForm] = useState(false);
  const [exArabic, setExArabic] = useState('');
  const [exTurkish, setExTurkish] = useState('');
  const [exContext, setExContext] = useState<UsageContext>('Günlük');

  const [commentText, setCommentText] = useState('');

  const size = getSizeSpec(settings.fontSize);
  const arFont = getArabicFontSpec(settings.fontFamily);
  const sortedMeanings = [...entry.meanings].sort(
    (a, b) => Number(b.verified) - Number(a.verified) || b.votes - a.votes,
  );
  const sortedExamples = [...entry.examples].sort((a, b) => b.votes - a.votes);
  const hasVerified = entry.meanings.some((m) => m.verified);
  const totalVotesCount = entry.meanings.reduce((acc, m) => acc + m.votes, 0);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.content}
    >
      {/* Ana Kelime Kartı */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={styles.tagRow}>
          <View style={[styles.badge, { backgroundColor: palette.badgeBg }]}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: palette.badgeText }}>
              {entry.dialect}
            </Text>
          </View>
          <View style={[styles.outlineBadge, { borderColor: palette.border }]}>
            <Text style={{ fontSize: 12, color: palette.textSecondary }}>{entry.pos}</Text>
          </View>
          {entry.root !== '—' && (
            <View style={[styles.outlineBadge, { borderColor: palette.border }]}>
              <Text style={{ fontSize: 12, color: palette.textSecondary }}>
                Kök: {entry.root}
              </Text>
            </View>
          )}
          {hasVerified && (
            <View style={[styles.badge, { backgroundColor: palette.invertedBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: palette.invertedText }}>
                ✓ Doğrulandı
              </Text>
            </View>
          )}
        </View>

        <Text
          style={{
            fontSize: size.detailSize,
            lineHeight: size.detailSize * arFont.lineHeightMultiplier,
            fontFamily: arFont.fontFamily,
            fontWeight: arFont.fontWeight,
            color: palette.text,
            textAlign: 'center',
            writingDirection: 'rtl',
            marginVertical: 8,
          }}
        >
          {formatArabicDisplay(entry.arabic, settings.showHareke)}
        </Text>

        <Text style={{ fontSize: 15, color: palette.textSecondary, fontWeight: '500' }}>
          /{entry.translit}/
        </Text>

        <TouchableOpacity
          onPress={onToggleHareke}
          style={[styles.ghostBtn, { borderColor: palette.border, marginTop: 14 }]}
        >
          <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
            {settings.showHareke ? 'Harekeyi Gizle' : 'Harekeyi Göster'}
          </Text>
        </TouchableOpacity>

        <View
          style={{
            alignSelf: 'stretch',
            marginTop: 16,
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: palette.border,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text style={{ fontSize: 12, color: palette.textMuted }}>
            {entry.meanings.length} anlam · {entry.examples.length} örnek ·{' '}
            {entry.comments.length} yorum
          </Text>
          <Text style={{ fontSize: 12, fontWeight: '700', color: palette.text }}>
            {totalVotesCount} oy
          </Text>
        </View>
      </View>

      {/* Topluluk Anlamları */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            Anlamlar ({entry.meanings.length})
          </Text>
          <TouchableOpacity onPress={() => setShowMeaningForm((v) => !v)}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
              {showMeaningForm ? 'Vazgeç' : '+ Anlam Öner'}
            </Text>
          </TouchableOpacity>
        </View>

        {showMeaningForm && (
          <View
            style={[
              styles.formBox,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <TextInput
              value={meaningText}
              onChangeText={setMeaningText}
              placeholder="Türkçe anlamı yazın..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { borderColor: palette.border, backgroundColor: palette.bg, color: palette.text },
              ]}
            />
            <TextInput
              value={meaningNote}
              onChangeText={setMeaningNote}
              placeholder="Kullanım notu (isteğe bağlı)..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { borderColor: palette.border, backgroundColor: palette.bg, color: palette.text },
              ]}
            />
            <TouchableOpacity
              onPress={() => {
                if (!meaningText.trim()) return;
                onAddMeaning(entry.id, meaningText.trim(), meaningNote.trim());
                setMeaningText('');
                setMeaningNote('');
                setShowMeaningForm(false);
              }}
              style={[styles.primaryBtn, { backgroundColor: palette.invertedBg }]}
            >
              <Text style={{ color: palette.invertedText, fontSize: 12, fontWeight: '600' }}>
                Anlamı Gönder
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {sortedMeanings.map((m) => (
          <View
            key={m.id}
            style={[
              styles.meaningCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.voteColumn}>
              <TouchableOpacity
                onPress={() => onVoteMeaning(entry.id, m.id, 1)}
                style={[
                  styles.voteBtn,
                  {
                    backgroundColor: m.userVote === 1 ? palette.invertedBg : 'transparent',
                    borderColor: m.userVote === 1 ? palette.invertedBg : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: m.userVote === 1 ? palette.invertedText : palette.text,
                    fontSize: 12,
                  }}
                >
                  ▲
                </Text>
              </TouchableOpacity>
              <Text style={{ fontSize: 12, fontWeight: '700', color: palette.text }}>
                {m.votes}
              </Text>
              <TouchableOpacity
                onPress={() => onVoteMeaning(entry.id, m.id, -1)}
                style={[
                  styles.voteBtn,
                  {
                    backgroundColor: m.userVote === -1 ? palette.invertedBg : 'transparent',
                    borderColor: m.userVote === -1 ? palette.invertedBg : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: m.userVote === -1 ? palette.invertedText : palette.text,
                    fontSize: 12,
                  }}
                >
                  ▼
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ flex: 1, gap: 6 }}>
              <View style={styles.meaningHead}>
                <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: palette.text }}>
                  {m.text}
                </Text>
                <TouchableOpacity
                  onPress={() => onToggleVerifyMeaning(entry.id, m.id)}
                  style={[
                    styles.verifyPill,
                    {
                      backgroundColor: m.verified ? palette.invertedBg : 'transparent',
                      borderColor: m.verified ? palette.invertedBg : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      color: m.verified ? palette.invertedText : palette.textSecondary,
                    }}
                  >
                    {m.verified ? '✓ Doğrulandı' : 'Doğrula'}
                  </Text>
                </TouchableOpacity>
              </View>
              {!!m.note && (
                <Text style={{ fontSize: 12, color: palette.textSecondary, lineHeight: 18 }}>
                  {m.note}
                </Text>
              )}
              <Text style={{ fontSize: 11, color: palette.textMuted }}>
                {m.author} · {m.createdAt}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Örnek Cümleler */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            Örnek Cümleler ({entry.examples.length})
          </Text>
          <TouchableOpacity onPress={() => setShowExampleForm((v) => !v)}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
              {showExampleForm ? 'Vazgeç' : '+ Örnek Ekle'}
            </Text>
          </TouchableOpacity>
        </View>

        {showExampleForm && (
          <View
            style={[
              styles.formBox,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <TextInput
              value={exArabic}
              onChangeText={setExArabic}
              placeholder="Arapça örnek cümle..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  borderColor: palette.border,
                  backgroundColor: palette.bg,
                  color: palette.text,
                  textAlign: 'right',
                },
              ]}
            />
            <TextInput
              value={exTurkish}
              onChangeText={setExTurkish}
              placeholder="Türkçe çevirisi..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { borderColor: palette.border, backgroundColor: palette.bg, color: palette.text },
              ]}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {CONTEXT_LIST.map((ctx) => (
                <TouchableOpacity
                  key={ctx}
                  onPress={() => setExContext(ctx)}
                  style={[
                    styles.verifyPill,
                    {
                      backgroundColor: exContext === ctx ? palette.invertedBg : 'transparent',
                      borderColor: exContext === ctx ? palette.invertedBg : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      color: exContext === ctx ? palette.invertedText : palette.textSecondary,
                    }}
                  >
                    {ctx}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              onPress={() => {
                if (!exArabic.trim() || !exTurkish.trim()) return;
                onAddExample(entry.id, exArabic.trim(), exTurkish.trim(), exContext);
                setExArabic('');
                setExTurkish('');
                setShowExampleForm(false);
              }}
              style={[styles.primaryBtn, { backgroundColor: palette.invertedBg }]}
            >
              <Text style={{ color: palette.invertedText, fontSize: 12, fontWeight: '600' }}>
                Örneği Kaydet
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {sortedExamples.map((ex) => (
          <View
            key={ex.id}
            style={[
              styles.exampleCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.sectionHeader}>
              <View style={[styles.badge, { backgroundColor: palette.badgeBg }]}>
                <Text style={{ fontSize: 11, color: palette.badgeText }}>{ex.context}</Text>
              </View>
              <TouchableOpacity
                onPress={() => onVoteExample(entry.id, ex.id)}
                style={[
                  styles.verifyPill,
                  {
                    backgroundColor: ex.userVote === 1 ? palette.invertedBg : 'transparent',
                    borderColor: ex.userVote === 1 ? palette.invertedBg : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '600',
                    color: ex.userVote === 1 ? palette.invertedText : palette.text,
                  }}
                >
                  ▲ {ex.votes}
                </Text>
              </TouchableOpacity>
            </View>
            <Text
              style={{
                fontSize: size.exampleSize,
                lineHeight: size.exampleSize * arFont.lineHeightMultiplier,
                fontFamily: arFont.fontFamily,
                fontWeight: arFont.fontWeight,
                color: palette.text,
                textAlign: 'right',
                writingDirection: 'rtl',
              }}
            >
              {formatArabicDisplay(ex.arabic, settings.showHareke)}
            </Text>
            <Text style={{ fontSize: 13, color: palette.textSecondary }}>{ex.turkish}</Text>
            <Text style={{ fontSize: 11, color: palette.textMuted }}>{ex.author}</Text>
          </View>
        ))}
      </View>

      {/* Yorum ve Tartışma */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          Yorum ve Tartışma ({entry.comments.length})
        </Text>
        <View
          style={[
            styles.commentsCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          {entry.comments.length === 0 ? (
            <Text style={{ fontSize: 12, color: palette.textMuted, paddingVertical: 8 }}>
              Henüz tartışma başlatılmamış.
            </Text>
          ) : (
            entry.comments.map((c, idx) => (
              <View
                key={c.id}
                style={[
                  styles.commentRow,
                  idx < entry.comments.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: palette.border,
                  },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
                    {c.author}
                  </Text>
                  <Text style={{ fontSize: 11, color: palette.textMuted }}>{c.createdAt}</Text>
                </View>
                <Text style={{ fontSize: 12, color: palette.textSecondary, marginTop: 4 }}>
                  {c.text}
                </Text>
              </View>
            ))
          )}
        </View>
        <View style={styles.commentComposer}>
          <TextInput
            value={commentText}
            onChangeText={setCommentText}
            placeholder="Köken veya kullanım notu yazın..."
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              {
                flex: 1,
                borderColor: palette.border,
                backgroundColor: palette.surface,
                color: palette.text,
              },
            ]}
          />
          <TouchableOpacity
            onPress={() => {
              if (!commentText.trim()) return;
              onAddComment(entry.id, commentText.trim());
              setCommentText('');
            }}
            style={[styles.sendBtn, { backgroundColor: palette.invertedBg }]}
          >
            <Text style={{ color: palette.invertedText, fontSize: 12, fontWeight: '600' }}>
              Gönder
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 20, paddingBottom: 36 },
  heroCard: { borderWidth: 1, borderRadius: 20, padding: 20, alignItems: 'center' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  outlineBadge: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ghostBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  section: { gap: 10 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  formBox: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  primaryBtn: { paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  meaningCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  voteColumn: { alignItems: 'center', gap: 3 },
  voteBtn: {
    width: 28,
    height: 28,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meaningHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  verifyPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  exampleCard: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  commentsCard: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4 },
  commentRow: { paddingVertical: 10 },
  commentComposer: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  sendBtn: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 12 },
});
