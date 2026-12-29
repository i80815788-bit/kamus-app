import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SmartTextInput } from '../components/SmartTextInput';
import {
  AppSettings,
  CommentTarget,
  CONTEXT_LIST,
  UsageContext,
  WordEntry,
} from '../types/dictionary';
import { ThemePalette, getArabicFontSpec, getSizeSpec } from '../theme/tokens';
import { findRootVerbEntry, formatArabicDisplay, formatRootDisplay } from '../utils/arabic';
import { getVerbBabLabel, resolveEntryBab } from '../utils/verbBab';
import { conjugateTurkishVerb } from '../utils/verbConjugation';
import {
  WORD_SUBTYPES,
  findRelatedEntries,
  findSameRootEntries,
  inferWordSubType,
  shouldShowWordTypeMeta,
} from '../utils/wordSubType';
import { countAllComments, countCommentsForTarget } from './CommentsScreen';

function VerifiedSealIcon({ color, size = 17 }: { color: string; size?: number }) {
  return (
    <View
      style={{ width: size + 2, height: size + 2, alignItems: 'center', justifyContent: 'center' }}
      accessibilityLabel="Doğrulandı"
    >
      <Text
        style={{
          color,
          fontSize: size,
          fontWeight: '700',
          lineHeight: size + 2,
        }}
      >
        ✓
      </Text>
    </View>
  );
}

function CommentBubbleIcon({ color, size = 16 }: { color: string; size?: number }) {
  const tail = Math.max(4, Math.round(size * 0.28));
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <View
        style={{
          width: size - 1,
          height: size - 2,
          borderRadius: Math.round((size - 2) / 2),
          borderWidth: 1.5,
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: 1,
          left: 1,
          width: tail,
          height: tail,
          borderLeftWidth: 1.5,
          borderBottomWidth: 1.5,
          borderColor: color,
          backgroundColor: 'transparent',
          transform: [{ rotate: '-18deg' }],
        }}
      />
    </View>
  );
}

interface WordDetailScreenProps {
  entry: WordEntry;
  allEntries?: WordEntry[];
  settings: AppSettings;
  palette: ThemePalette;
  onOpenEntry?: (wordId: string) => void;
  onToggleHareke: () => void;
  onVoteMeaning?: (wordId: string, meaningId: string, dir: -1 | 1) => void;
  onToggleVerifyMeaning: (wordId: string, meaningId: string) => void;
  onAddMeaning: (wordId: string, text: string, note: string) => void;
  onEditMeaning: (wordId: string, meaningId: string, text: string, note: string) => void;
  onDeleteMeaning: (wordId: string, meaningId: string) => void;
  onEditVerbForms: (
    wordId: string,
    mazi: string,
    muzari: string,
    masdar: string,
    emir: string,
    trOverrides?: {
      maziTr?: string;
      muzariTr?: string;
      masdarTr?: string;
      emirTr?: string;
    },
  ) => void;
  onEditSubType?: (wordId: string, subType?: string) => void;
  onAddPreposition?: (wordId: string, prep: string, meaning: string) => void;
  onEditPreposition?: (wordId: string, prepId: string, prep: string, meaning: string) => void;
  onDeletePreposition?: (wordId: string, prepId: string) => void;
  onVoteExample: (wordId: string, exampleId: string) => void;
  onAddExample: (
    wordId: string,
    arabic: string,
    turkish: string,
    context: UsageContext,
  ) => void;
  onAddComment?: (wordId: string, text: string) => void;
  onOpenComments: (target?: CommentTarget | null) => void;
}

const isSourceMetaNote = (text?: string) =>
  /Vikisözlük|Kaikki\.org|CC BY-SA/i.test(text ?? '');

const stripRedundantMuzariNote = (text: string, hasMuzariForm: boolean) => {
  if (!text || !hasMuzariForm) return text;
  return text
    .replace(/\bMuz[aâ]r[iî](?:si)?\s*:\s*[^.!?]+[.!?]?\s*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
};

const isSourceAuthor = (author?: string) =>
  /^Vikisözlük|Kaikki\.org|CC BY-SA/i.test(author ?? '');

export function WordDetailScreen({
  entry,
  allEntries,
  settings,
  palette,
  onOpenEntry,
  onToggleHareke,
  onToggleVerifyMeaning,
  onAddMeaning,
  onEditMeaning,
  onDeleteMeaning,
  onEditVerbForms,
  onEditSubType,
  onAddPreposition,
  onEditPreposition,
  onDeletePreposition,
  onVoteExample,
  onAddExample,
  onOpenComments,
}: WordDetailScreenProps) {
  const [selectedTarget, setSelectedTarget] = useState<CommentTarget | null>(null);
  const [editingSubType, setEditingSubType] = useState(false);
  const [showAllSameRoot, setShowAllSameRoot] = useState(false);
  const [showAllRelated, setShowAllRelated] = useState(false);
  const [showMeaningForm, setShowMeaningForm] = useState(false);
  const [meaningText, setMeaningText] = useState('');
  const [meaningNote, setMeaningNote] = useState('');

  const activeTarget = selectedTarget && selectedTarget.key.startsWith(`${entry.id}|`)
    ? selectedTarget
    : null;
  const toggleTarget = (rawKey: string, next: Omit<CommentTarget, 'key'>) => {
    const key = `${entry.id}|${rawKey}`;
    setSelectedTarget((prev) => (prev?.key === key ? null : { key, ...next }));
  };

  const [editingMeaningId, setEditingMeaningId] = useState<string | null>(null);
  const [editMeaningText, setEditMeaningText] = useState('');
  const [editMeaningNote, setEditMeaningNote] = useState('');

  const [editingVerbForms, setEditingVerbForms] = useState(false);
  const [vfMazi, setVfMazi] = useState('');
  const [vfMuzari, setVfMuzari] = useState('');
  const [vfMasdar, setVfMasdar] = useState('');
  const [vfEmir, setVfEmir] = useState('');
  const [vfMaziTr, setVfMaziTr] = useState('');
  const [vfMuzariTr, setVfMuzariTr] = useState('');
  const [vfMasdarTr, setVfMasdarTr] = useState('');
  const [vfEmirTr, setVfEmirTr] = useState('');

  const [showExampleForm, setShowExampleForm] = useState(false);
  const [exArabic, setExArabic] = useState('');
  const [exTurkish, setExTurkish] = useState('');
  const [exContext, setExContext] = useState<UsageContext>('Günlük');

  const [showPrepForm, setShowPrepForm] = useState(false);
  const [newPrepAr, setNewPrepAr] = useState('');
  const [newPrepMeaning, setNewPrepMeaning] = useState('');
  const [editingPrepId, setEditingPrepId] = useState<string | null>(null);
  const [editPrepAr, setEditPrepAr] = useState('');
  const [editPrepMeaning, setEditPrepMeaning] = useState('');

  const size = getSizeSpec(settings.fontSize);
  const arFont = getArabicFontSpec(settings.fontFamily);
  const sortedMeanings = [...entry.meanings].sort(
    (a, b) => Number(b.verified) - Number(a.verified) || b.votes - a.votes,
  );
  const sortedExamples = [...entry.examples].sort((a, b) => b.votes - a.votes);
  const hasVerified = entry.meanings.some((m) => m.verified);
  const totalVotesCount = entry.meanings.reduce((acc, m) => acc + m.votes, 0);
  const rootVerbEntry = useMemo(
    () => (allEntries ? findRootVerbEntry(entry, allEntries, getVerbBabLabel) : null),
    [entry, allEntries],
  );
  const babInfo = useMemo(
    () => resolveEntryBab(entry, allEntries ?? [entry]),
    [entry, allEntries],
  );

  const isVerb = entry.pos === 'Fiil' && Boolean(entry.verbForms);
  const trVerb = isVerb ? conjugateTurkishVerb(sortedMeanings[0]?.text ?? '') : null;

  const verbRows = isVerb
    ? [
        { label: 'Mazi', ar: entry.arabic, tr: entry.verbForms?.maziTr || trVerb?.mazi || '' },
        { label: 'Muzari', ar: entry.verbForms?.muzari ?? '', tr: entry.verbForms?.muzariTr || trVerb?.muzari || '' },
        { label: 'Masdar', ar: entry.verbForms?.masdar ?? '', tr: entry.verbForms?.masdarTr || trVerb?.masdar || '' },
        { label: 'Emir', ar: entry.verbForms?.emir ?? '', tr: entry.verbForms?.emirTr || trVerb?.emir || '' },
      ].filter((r) => Boolean(r.ar))
    : [];

  const showTypeMeta = shouldShowWordTypeMeta(entry);
  const isNonVerbWord = showTypeMeta && (entry.pos === 'İsim' || entry.pos === 'Harf');
  const subTypeInfo = useMemo(
    () => (isNonVerbWord ? inferWordSubType(entry, babInfo) : null),
    [entry, babInfo, isNonVerbWord],
  );
  const topSubTypeLabel =
    subTypeInfo && subTypeInfo.label && subTypeInfo.label !== entry.pos
      ? subTypeInfo.label
      : '';
  const sameRootEntries = useMemo(
    () => (allEntries ? findSameRootEntries(entry, allEntries) : []),
    [entry, allEntries],
  );
  const visibleSameRoot = showAllSameRoot ? sameRootEntries : sameRootEntries.slice(0, 6);
  const relatedEntries = useMemo(
    () => (allEntries ? findRelatedEntries(entry, allEntries) : []),
    [entry, allEntries],
  );
  const visibleRelated = showAllRelated ? relatedEntries : relatedEntries.slice(0, 6);
  const isDarkPalette = palette.bg.toLowerCase() === '#0a0a0a';
  const fbSep = (
    <View
      style={{
        height: 3,
        marginHorizontal: -16,
        backgroundColor: isDarkPalette ? '#3A3A3A' : '#B2B2B2',
      }}
    />
  );

  return (
    <>
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={[styles.content, { gap: 0 }]}
    >
      {/* Kutusuz Açık Kelime & Fiil Kalıpları Bölümü */}
      <View style={{ paddingBottom: 16 }}>
        <View
          style={{
            paddingBottom: 12,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: palette.border,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flex: 1 }}
            contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <Text style={{ fontSize: 12, color: palette.textSecondary }}>{entry.dialect}</Text>
            {(() => {
              const formattedRoot = formatRootDisplay(entry.root);
              if (!formattedRoot) return null;
              return (
                <>
                  <Text style={{ fontSize: 12, color: palette.textMuted }}>·</Text>
                  {rootVerbEntry && onOpenEntry ? (
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedTarget(null);
                        setEditingSubType(false);
                        setShowAllSameRoot(false);
                        setShowAllRelated(false);
                        onOpenEntry(rootVerbEntry.id);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${formattedRoot} kök fiiline git`}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
                    >
                      <Text
                        style={{
                          fontSize: 12.5,
                          fontWeight: '600',
                          color: palette.text,
                          textDecorationLine: 'underline',
                        }}
                      >
                        {formattedRoot}
                      </Text>
                      <Text style={{ fontSize: 12, color: palette.textMuted }}>›</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={{ fontSize: 12.5, color: palette.textSecondary }}>
                      {formattedRoot}
                    </Text>
                  )}
                </>
              );
            })()}
            {showTypeMeta && (
              <>
                <Text style={{ fontSize: 12, color: palette.textMuted }}>·</Text>
                {isNonVerbWord && !topSubTypeLabel && onEditSubType ? (
                  <TouchableOpacity
                    onPress={() => setEditingSubType((v) => !v)}
                    accessibilityLabel="Kelime türünü düzenle"
                  >
                    <Text style={{ fontSize: 12, color: palette.textSecondary }}>{entry.pos}</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={{ fontSize: 12, color: palette.textSecondary }}>{entry.pos}</Text>
                )}
                {isNonVerbWord && !!topSubTypeLabel && (
                  <>
                    <Text style={{ fontSize: 12, color: palette.textMuted }}>·</Text>
                    {onEditSubType ? (
                      <TouchableOpacity
                        onPress={() => setEditingSubType((v) => !v)}
                        accessibilityLabel="Kelime türünü düzenle"
                      >
                        <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
                          {topSubTypeLabel}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
                        {topSubTypeLabel}
                      </Text>
                    )}
                  </>
                )}
                {entry.pos === 'Fiil' && !!babInfo && (
                  <>
                    <Text style={{ fontSize: 12, color: palette.textMuted }}>·</Text>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
                      {babInfo.bab}
                    </Text>
                  </>
                )}
              </>
            )}
            {hasVerified && (
              <View style={{ justifyContent: 'center', paddingLeft: 2 }}>
                <VerifiedSealIcon color={palette.text} size={15} />
              </View>
            )}
          </ScrollView>

          {verbRows.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                if (!editingVerbForms) {
                  setVfMazi(entry.arabic);
                  setVfMuzari(entry.verbForms?.muzari ?? '');
                  setVfMasdar(entry.verbForms?.masdar ?? '');
                  setVfEmir(entry.verbForms?.emir ?? '');
                  setVfMaziTr(entry.verbForms?.maziTr || trVerb?.mazi || '');
                  setVfMuzariTr(entry.verbForms?.muzariTr || trVerb?.muzari || '');
                  setVfMasdarTr(entry.verbForms?.masdarTr || trVerb?.masdar || '');
                  setVfEmirTr(entry.verbForms?.emirTr || trVerb?.emir || '');
                }
                setEditingVerbForms((v) => !v);
              }}
              accessibilityLabel="Fiil kalıplarını ve anlamlarını düzenle"
              style={{
                width: 30,
                height: 30,
                borderRadius: 999,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: editingVerbForms ? palette.invertedBg : 'transparent',
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  color: editingVerbForms ? palette.invertedText : palette.textMuted,
                }}
              >
                ✎
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {isNonVerbWord && editingSubType && onEditSubType && (
          <View
            style={{
              paddingVertical: 10,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: palette.border,
              gap: 10,
            }}
          >
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {['', ...WORD_SUBTYPES].map((st) => {
                const active = (entry.subType ?? '') === st;
                return (
                  <TouchableOpacity
                    key={st || 'auto'}
                    onPress={() => {
                      onEditSubType(entry.id, st || undefined);
                      setEditingSubType(false);
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 999,
                      borderWidth: 1,
                      backgroundColor: active ? palette.invertedBg : 'transparent',
                      borderColor: active ? palette.invertedBg : palette.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: active ? '600' : '500',
                        color: active ? palette.invertedText : palette.textSecondary,
                      }}
                    >
                      {st || 'Otomatik algıla'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity onPress={() => setEditingSubType(false)}>
              <Text style={{ fontSize: 12, color: palette.textMuted, textDecorationLine: 'underline' }}>
                İptal
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {verbRows.length > 0 ? (
          editingVerbForms ? (
            <View style={{ padding: 14, gap: 10 }}>
              {[
                ['Mazi', vfMaziTr, setVfMaziTr, vfMazi, setVfMazi],
                ['Muzari', vfMuzariTr, setVfMuzariTr, vfMuzari, setVfMuzari],
                ['Masdar', vfMasdarTr, setVfMasdarTr, vfMasdar, setVfMasdar],
                ['Emir', vfEmirTr, setVfEmirTr, vfEmir, setVfEmir],
              ].map(([lbl, trVal, trSetter, arVal, arSetter]) => (
                <View key={lbl as string} style={{ gap: 4 }}>
                  <Text style={{ fontSize: 11, color: palette.textMuted }}>{lbl as string}</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <SmartTextInput
                      keyboardMode="tr"
                      value={trVal as string}
                      onChangeText={trSetter as (v: string) => void}
                      placeholder="Türkçe anlam"
                      placeholderTextColor={palette.textMuted}
                      style={[
                        styles.input,
                        {
                          flex: 1,
                          borderColor: palette.border,
                          backgroundColor: palette.bg,
                          color: palette.text,
                        },
                      ]}
                    />
                    <SmartTextInput
                      keyboardMode="ar"
                      value={arVal as string}
                      onChangeText={arSetter as (v: string) => void}
                      placeholder="Arapça"
                      placeholderTextColor={palette.textMuted}
                      style={[
                        styles.input,
                        {
                          flex: 1,
                          borderColor: palette.border,
                          backgroundColor: palette.bg,
                          color: palette.text,
                          textAlign: 'right',
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                <TouchableOpacity
                  onPress={() => {
                    onEditVerbForms(
                      entry.id,
                      vfMazi.trim(),
                      vfMuzari.trim(),
                      vfMasdar.trim(),
                      vfEmir.trim(),
                      {
                        maziTr: vfMaziTr.trim() || undefined,
                        muzariTr: vfMuzariTr.trim() || undefined,
                        masdarTr: vfMasdarTr.trim() || undefined,
                        emirTr: vfEmirTr.trim() || undefined,
                      },
                    );
                    setEditingVerbForms(false);
                  }}
                  style={[styles.primaryBtn, { flex: 1, backgroundColor: palette.invertedBg }]}
                >
                  <Text style={{ color: palette.invertedText, fontSize: 12, fontWeight: '600' }}>
                    Kaydet
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setEditingVerbForms(false)}
                  style={[
                    styles.verifyPill,
                    { justifyContent: 'center', paddingHorizontal: 14, borderColor: palette.border },
                  ]}
                >
                  <Text style={{ fontSize: 12, color: palette.text }}>İptal</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View>
              {verbRows.map((row, idx) => {
                const rawKey = `form:${row.label.toLocaleLowerCase('tr')}`;
                const isSelected = activeTarget?.key === `${entry.id}|${rawKey}`;
                return (
                  <TouchableOpacity
                    key={row.label}
                    activeOpacity={0.75}
                    onPress={() =>
                      toggleTarget(rawKey, {
                        type: 'form',
                        label: row.label,
                        text: row.ar,
                        tr: row.tr || '',
                      })
                    }
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingHorizontal: 6,
                      marginHorizontal: -6,
                      paddingVertical: 6,
                      borderTopWidth: idx === 0 ? 0 : StyleSheet.hairlineWidth,
                      borderTopColor: palette.border,
                      backgroundColor: isSelected ? palette.badgeBg : 'transparent',
                      borderLeftWidth: isSelected ? 2.5 : 0,
                      borderLeftColor: isSelected ? palette.text : 'transparent',
                    }}
                  >
                    <View style={{ gap: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '500', color: palette.text }}>
                        {row.tr || row.label}
                      </Text>
                      <Text style={{ fontSize: 11, color: palette.textMuted }}>
                        {row.label}
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: Math.max(22, size.wordSize - 2),
                        fontFamily: arFont.fontFamily,
                        fontWeight: arFont.fontWeight,
                        color: palette.text,
                        writingDirection: 'rtl',
                      }}
                    >
                      {formatArabicDisplay(row.ar, settings.showHareke)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              {!!entry.translit && (
                <Text
                  style={{
                    fontSize: 12,
                    color: palette.textMuted,
                    paddingBottom: 6,
                  }}
                >
                  /{entry.translit}/
                </Text>
              )}
            </View>
          )
        ) : (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() =>
              toggleTarget(`word:${entry.id}`, {
                type: 'word',
                label: 'Kelime',
                text: entry.arabic,
              })
            }
            style={{
              paddingHorizontal: 6,
              marginHorizontal: -6,
              paddingVertical: 14,
              alignItems: 'center',
              gap: 4,
              backgroundColor:
                activeTarget?.key === `${entry.id}|word:${entry.id}`
                  ? palette.badgeBg
                  : 'transparent',
              borderLeftWidth:
                activeTarget?.key === `${entry.id}|word:${entry.id}` ? 2.5 : 0,
              borderLeftColor: palette.text,
            }}
          >
            <Text
              style={{
                fontSize: Math.min(size.wordSize + 6, 36),
                lineHeight: Math.min(size.wordSize + 6, 36) * 1.32,
                fontFamily: arFont.fontFamily,
                fontWeight: arFont.fontWeight,
                color: palette.text,
                textAlign: 'center',
                writingDirection: 'rtl',
              }}
            >
              {formatArabicDisplay(entry.arabic, settings.showHareke)}
            </Text>
            {!!entry.translit && (
              <Text style={{ fontSize: 12, color: palette.textMuted, fontWeight: '500' }}>
                /{entry.translit}/
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      {fbSep}

      {/* Topluluk Anlamları (kutusuz) */}
      <View style={[styles.section, { paddingVertical: 10 }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            Anlamlar ({entry.meanings.length})
          </Text>
          <TouchableOpacity onPress={() => setShowMeaningForm((v) => !v)}>
            <Text style={{ fontSize: 12, fontWeight: '500', color: palette.textSecondary, textDecorationLine: 'underline' }}>
              {showMeaningForm ? 'Vazgeç' : '+ Anlam Öner'}
            </Text>
          </TouchableOpacity>
        </View>

        {showMeaningForm && (
          <View
            style={{
              paddingVertical: 12,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: palette.border,
              gap: 8,
            }}
          >
            <SmartTextInput
              keyboardMode="tr"
              value={meaningText}
              onChangeText={setMeaningText}
              placeholder="Türkçe anlamı yazın..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { borderColor: palette.border, backgroundColor: palette.bg, color: palette.text },
              ]}
            />
            <SmartTextInput
              keyboardMode="tr"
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

        <View>
        {sortedMeanings.map((m, mIdx) => {
          const isEditing = editingMeaningId === m.id;
          const cleanNote =
            m.note && !isSourceMetaNote(m.note)
              ? stripRedundantMuzariNote(m.note, isVerb && Boolean(entry.verbForms?.muzari))
              : '';
          const showAuthor = m.author && !isSourceAuthor(m.author);
          const isSelected = activeTarget?.key === `${entry.id}|meaning:${m.id}`;
          return (
            <TouchableOpacity
              key={m.id}
              activeOpacity={isEditing ? 1 : 0.78}
              disabled={isEditing}
              onPress={() =>
                toggleTarget(`meaning:${m.id}`, {
                  type: 'meaning',
                  label: 'Anlam',
                  text: m.text,
                })
              }
              style={{
                paddingVertical: 8,
                paddingHorizontal: 6,
                marginHorizontal: -6,
                gap: 2,
                borderTopWidth: mIdx === 0 ? 0 : StyleSheet.hairlineWidth,
                borderTopColor: palette.border,
                backgroundColor: isSelected ? palette.badgeBg : 'transparent',
                borderLeftWidth: isSelected ? 2.5 : 0,
                borderLeftColor: palette.text,
              }}
            >
              {isEditing ? (
                <>
                  <SmartTextInput
                    keyboardMode="tr"
                    value={editMeaningText}
                    onChangeText={setEditMeaningText}
                    placeholder="Türkçe anlam..."
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.input,
                      { borderColor: palette.border, backgroundColor: palette.bg, color: palette.text },
                    ]}
                  />
                  <SmartTextInput
                    keyboardMode="tr"
                    value={editMeaningNote}
                    onChangeText={setEditMeaningNote}
                    placeholder="Not / açıklama (boş bırakılabilir)..."
                    placeholderTextColor={palette.textMuted}
                    multiline
                    style={[
                      styles.input,
                      { borderColor: palette.border, backgroundColor: palette.bg, color: palette.text, minHeight: 54 },
                    ]}
                  />
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => {
                        if (!editMeaningText.trim()) return;
                        onEditMeaning(entry.id, m.id, editMeaningText.trim(), editMeaningNote.trim());
                        setEditingMeaningId(null);
                      }}
                      style={[styles.primaryBtn, { flex: 1, backgroundColor: palette.invertedBg }]}
                    >
                      <Text style={{ color: palette.invertedText, fontSize: 12, fontWeight: '600' }}>
                        Kaydet
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setEditingMeaningId(null)}
                      style={[styles.verifyPill, { justifyContent: 'center', paddingHorizontal: 14, borderColor: palette.border }]}
                    >
                      <Text style={{ fontSize: 12, color: palette.text }}>İptal</Text>
                    </TouchableOpacity>
                    {entry.meanings.length > 1 && (
                      <TouchableOpacity
                        onPress={() => {
                          onDeleteMeaning(entry.id, m.id);
                          setEditingMeaningId(null);
                        }}
                        style={[styles.verifyPill, { justifyContent: 'center', paddingHorizontal: 12, borderColor: palette.border }]}
                      >
                        <Text style={{ fontSize: 12, color: palette.textMuted }}>Sil</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.meaningHead}>
                    <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: palette.text }}>
                      {m.text}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <TouchableOpacity
                        onPress={() => {
                          setEditingMeaningId(m.id);
                          setEditMeaningText(m.text);
                          setEditMeaningNote(cleanNote);
                        }}
                        accessibilityLabel="Anlamı düzenle"
                        style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Text style={{ fontSize: 13, color: palette.textMuted }}>✎</Text>
                      </TouchableOpacity>
                      {m.verified ? (
                        <TouchableOpacity
                          onPress={() => onToggleVerifyMeaning(entry.id, m.id)}
                          accessibilityRole="button"
                          accessibilityLabel="Doğrulandı"
                          style={{
                            width: 28,
                            height: 28,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <VerifiedSealIcon color={palette.text} size={17} />
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => onToggleVerifyMeaning(entry.id, m.id)}
                          accessibilityRole="button"
                          accessibilityLabel="Doğrula"
                          style={{
                            width: 28,
                            height: 28,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 17,
                              fontWeight: '700',
                              color: palette.text,
                              lineHeight: 19,
                            }}
                          >
                            ?
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                  {!!cleanNote && (
                    <Text style={{ fontSize: 12, color: palette.textSecondary, lineHeight: 18 }}>
                      {cleanNote}
                    </Text>
                  )}
                </>
              )}
            </TouchableOpacity>
          );
        })}
        </View>
      </View>

      {/* Harf-i Cer ile Kullanım (yalnızca fiillerde, kutusuz) */}
      {entry.pos === 'Fiil' && (
        <>
        {fbSep}
        <View style={[styles.section, { paddingVertical: 10 }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: palette.text }]}>
              {(entry.prepositions?.length ?? 0) > 0
                ? `Harf-i Cer ile Kullanım (${entry.prepositions!.length})`
                : 'Harf-i Cer'}
            </Text>
            <TouchableOpacity onPress={() => setShowPrepForm((v) => !v)}>
              <Text style={{ fontSize: 12, fontWeight: '500', color: palette.textSecondary, textDecorationLine: 'underline' }}>
                {showPrepForm ? 'Vazgeç' : '+ Ekle'}
              </Text>
            </TouchableOpacity>
          </View>

          {showPrepForm && (
            <View
              style={{
                paddingVertical: 12,
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: palette.border,
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <SmartTextInput
                  keyboardMode="tr"
                  value={newPrepMeaning}
                  onChangeText={setNewPrepMeaning}
                  placeholder="Türkçe anlam..."
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { flex: 2, borderColor: palette.border, backgroundColor: palette.bg, color: palette.text },
                  ]}
                />
                <SmartTextInput
                  keyboardMode="ar"
                  value={newPrepAr}
                  onChangeText={setNewPrepAr}
                  placeholder="فِي / عَنْ"
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { flex: 1, borderColor: palette.border, backgroundColor: palette.bg, color: palette.text, textAlign: 'right' },
                  ]}
                />
              </View>
              <TouchableOpacity
                onPress={() => {
                  if (!newPrepAr.trim() || !newPrepMeaning.trim()) return;
                  onAddPreposition?.(entry.id, newPrepAr.trim(), newPrepMeaning.trim());
                  setNewPrepAr('');
                  setNewPrepMeaning('');
                  setShowPrepForm(false);
                }}
                style={[styles.primaryBtn, { backgroundColor: palette.invertedBg }]}
              >
                <Text style={{ color: palette.invertedText, fontSize: 12, fontWeight: '600' }}>
                  Kaydet
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {(entry.prepositions?.length ?? 0) > 0 && (
            <View>
              {entry.prepositions!.map((p, idx) => {
                const isEditing = editingPrepId === p.id;
                return (
                  <View
                    key={p.id}
                    style={{
                      paddingVertical: 6,
                      borderTopWidth: idx === 0 ? 0 : StyleSheet.hairlineWidth,
                      borderTopColor: palette.border,
                    }}
                  >
                    {isEditing ? (
                      <View style={{ gap: 8 }}>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <SmartTextInput
                            keyboardMode="tr"
                            value={editPrepMeaning}
                            onChangeText={setEditPrepMeaning}
                            placeholder="Türkçe anlam..."
                            placeholderTextColor={palette.textMuted}
                            style={[
                              styles.input,
                              { flex: 2, borderColor: palette.border, backgroundColor: palette.bg, color: palette.text },
                            ]}
                          />
                          <SmartTextInput
                            keyboardMode="ar"
                            value={editPrepAr}
                            onChangeText={setEditPrepAr}
                            placeholder="فِي / عَنْ"
                            placeholderTextColor={palette.textMuted}
                            style={[
                              styles.input,
                              { flex: 1, borderColor: palette.border, backgroundColor: palette.bg, color: palette.text, textAlign: 'right' },
                            ]}
                          />
                        </View>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <TouchableOpacity
                            onPress={() => {
                              if (!editPrepAr.trim() || !editPrepMeaning.trim()) return;
                              onEditPreposition?.(entry.id, p.id, editPrepAr.trim(), editPrepMeaning.trim());
                              setEditingPrepId(null);
                            }}
                            style={[styles.primaryBtn, { flex: 1, backgroundColor: palette.invertedBg }]}
                          >
                            <Text style={{ color: palette.invertedText, fontSize: 12, fontWeight: '600' }}>
                              Kaydet
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => setEditingPrepId(null)}
                            style={[styles.verifyPill, { justifyContent: 'center', paddingHorizontal: 14, borderColor: palette.border }]}
                          >
                            <Text style={{ fontSize: 12, color: palette.text }}>İptal</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => {
                              onDeletePreposition?.(entry.id, p.id);
                              setEditingPrepId(null);
                            }}
                            style={[styles.verifyPill, { justifyContent: 'center', paddingHorizontal: 12, borderColor: palette.border }]}
                          >
                            <Text style={{ fontSize: 12, color: palette.textMuted }}>Sil</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (() => {
                      const rawKey = `prep:${p.id}`;
                      const isSelected = activeTarget?.key === `${entry.id}|${rawKey}`;
                      return (
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() =>
                            toggleTarget(rawKey, {
                              type: 'prep',
                              label: 'Harf-i Cer',
                              text: p.prep,
                              tr: p.meaning,
                            })
                          }
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                            paddingVertical: 4,
                            paddingHorizontal: 6,
                            marginHorizontal: -6,
                            borderRadius: 10,
                            backgroundColor: isSelected ? palette.badgeBg : 'transparent',
                            borderLeftWidth: isSelected ? 2.5 : 0,
                            borderLeftColor: palette.text,
                          }}
                        >
                          <Text style={{ flex: 1, fontSize: 14, fontWeight: '500', color: palette.text, lineHeight: 20 }}>
                            {p.meaning}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Text
                              style={{
                                fontSize: Math.max(20, size.wordSize - 4),
                                fontFamily: arFont.fontFamily,
                                fontWeight: arFont.fontWeight,
                                color: palette.text,
                                writingDirection: 'rtl',
                              }}
                            >
                              {formatArabicDisplay(p.prep, settings.showHareke)}
                            </Text>
                            <TouchableOpacity
                              onPress={() => {
                                setEditPrepAr(p.prep);
                                setEditPrepMeaning(p.meaning);
                                setEditingPrepId(p.id);
                              }}
                              accessibilityLabel="Harf-i cer kullanımını düzenle"
                              style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}
                            >
                              <Text style={{ fontSize: 13, color: palette.textMuted }}>✎</Text>
                            </TouchableOpacity>
                          </View>
                        </TouchableOpacity>
                      );
                    })()}
                  </View>
                );
              })}
            </View>
          )}
        </View>
        </>
      )}

      {fbSep}

      {/* Örnek Cümleler (kutusuz) */}
      <View style={[styles.section, { paddingVertical: 10 }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            Örnek Cümleler ({entry.examples.length})
          </Text>
          <TouchableOpacity onPress={() => setShowExampleForm((v) => !v)}>
            <Text style={{ fontSize: 12, fontWeight: '500', color: palette.textSecondary, textDecorationLine: 'underline' }}>
              {showExampleForm ? 'Vazgeç' : '+ Örnek Ekle'}
            </Text>
          </TouchableOpacity>
        </View>

        {showExampleForm && (
          <View
            style={{
              paddingVertical: 12,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: palette.border,
              gap: 8,
            }}
          >
            <SmartTextInput
              keyboardMode="ar"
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
            <SmartTextInput
              keyboardMode="tr"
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

        <View>
        {sortedExamples.map((ex, exIdx) => {
          const rawKey = `example:${ex.id}`;
          const isSelected = activeTarget?.key === `${entry.id}|${rawKey}`;
          return (
            <TouchableOpacity
              key={ex.id}
              activeOpacity={0.78}
              onPress={() =>
                toggleTarget(rawKey, {
                  type: 'example',
                  label: 'Örnek Cümle',
                  text: ex.arabic,
                  tr: ex.turkish,
                })
              }
              style={{
                paddingVertical: 8,
                paddingHorizontal: 6,
                marginHorizontal: -6,
                gap: 2,
                borderTopWidth: exIdx === 0 ? 0 : StyleSheet.hairlineWidth,
                borderTopColor: palette.border,
                backgroundColor: isSelected ? palette.badgeBg : 'transparent',
                borderLeftWidth: isSelected ? 2.5 : 0,
                borderLeftColor: palette.text,
              }}
            >
              <View style={styles.sectionHeader}>
                <Text style={{ fontSize: 12, color: palette.textMuted }}>{ex.context}</Text>
                <TouchableOpacity
                  onPress={() => onVoteExample(entry.id, ex.id)}
                  style={{ paddingVertical: 2, paddingHorizontal: 4 }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: ex.userVote === 1 ? '700' : '500',
                      color: ex.userVote === 1 ? palette.text : palette.textMuted,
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
            </TouchableOpacity>
          );
        })}
        </View>
      </View>

      {relatedEntries.length > 0 && (
        <>
          {fbSep}
          <View style={[styles.section, { paddingVertical: 10 }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>
                İlişkili Olduğu Kelimeler ({relatedEntries.length})
              </Text>
            </View>
            <View>
              {visibleRelated.map((rel, relIdx) => {
                const relTop = [...rel.meanings].sort(
                  (a, b) => Number(b.verified) - Number(a.verified) || b.votes - a.votes,
                )[0]?.text ?? '—';
                const relFirst = relTop.split(',')[0].trim() || relTop;
                return (
                  <TouchableOpacity
                    key={rel.id}
                    activeOpacity={0.75}
                    onPress={() => {
                      setSelectedTarget(null);
                      setEditingSubType(false);
                      setShowAllSameRoot(false);
                      setShowAllRelated(false);
                      onOpenEntry?.(rel.id);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      paddingVertical: 6,
                      borderTopWidth: relIdx === 0 ? 0 : StyleSheet.hairlineWidth,
                      borderTopColor: palette.border,
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{ flex: 1, fontSize: 14, color: palette.textSecondary }}
                    >
                      {relFirst}
                    </Text>
                    <Text
                      style={{
                        fontSize: Math.max(19, size.wordSize - 6),
                        fontFamily: arFont.fontFamily,
                        fontWeight: arFont.fontWeight,
                        color: palette.text,
                        writingDirection: 'rtl',
                      }}
                    >
                      {formatArabicDisplay(rel.arabic, settings.showHareke)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {relatedEntries.length > 6 && (
              <TouchableOpacity
                onPress={() => setShowAllRelated((v) => !v)}
                style={{ paddingTop: 4 }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '500',
                    color: palette.textSecondary,
                    textDecorationLine: 'underline',
                  }}
                >
                  {showAllRelated
                    ? 'Daha az göster'
                    : `Tümünü gör (${relatedEntries.length})`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      )}

      {sameRootEntries.length > 0 && (
        <>
          {fbSep}
          <View style={[styles.section, { paddingVertical: 10 }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>
                Aynı Kökten Kelimeler ({sameRootEntries.length})
              </Text>
              {!!formatRootDisplay(entry.root) && (
                <Text style={{ fontSize: 12.5, color: palette.textMuted }}>
                  {formatRootDisplay(entry.root)}
                </Text>
              )}
            </View>
            <View>
              {visibleSameRoot.map((sr, srIdx) => {
                const srTop = [...sr.meanings].sort(
                  (a, b) => Number(b.verified) - Number(a.verified) || b.votes - a.votes,
                )[0]?.text ?? '—';
                const srFirst = srTop.split(',')[0].trim() || srTop;
                return (
                  <TouchableOpacity
                    key={sr.id}
                    activeOpacity={0.75}
                    onPress={() => {
                      setSelectedTarget(null);
                      setEditingSubType(false);
                      setShowAllSameRoot(false);
                      setShowAllRelated(false);
                      onOpenEntry?.(sr.id);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      paddingVertical: 6,
                      borderTopWidth: srIdx === 0 ? 0 : StyleSheet.hairlineWidth,
                      borderTopColor: palette.border,
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{ flex: 1, fontSize: 14, color: palette.textSecondary }}
                    >
                      {srFirst}
                    </Text>
                    <Text
                      style={{
                        fontSize: Math.max(19, size.wordSize - 6),
                        fontFamily: arFont.fontFamily,
                        fontWeight: arFont.fontWeight,
                        color: palette.text,
                        writingDirection: 'rtl',
                      }}
                    >
                      {formatArabicDisplay(sr.arabic, settings.showHareke)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {sameRootEntries.length > 6 && (
              <TouchableOpacity
                onPress={() => setShowAllSameRoot((v) => !v)}
                style={{ paddingTop: 4 }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '500',
                    color: palette.textSecondary,
                    textDecorationLine: 'underline',
                  }}
                >
                  {showAllSameRoot
                    ? 'Daha az göster'
                    : `Tümünü gör (${sameRootEntries.length})`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      )}

    </ScrollView>

    {activeTarget && (() => {
      const targetIsAr = /[\u0600-\u06FF]/.test(activeTarget.text);
      const displayTarget = targetIsAr
        ? formatArabicDisplay(activeTarget.text, settings.showHareke)
        : activeTarget.text;
      const targetCount = countCommentsForTarget(entry, activeTarget.key);
      return (
        <View
          style={{
            backgroundColor: palette.surface,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: palette.border,
            paddingHorizontal: 14,
            paddingVertical: 10,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ fontSize: 11, color: palette.textMuted }}>
              {activeTarget.label}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontSize: targetIsAr ? 16 : 13.5,
                fontFamily: targetIsAr ? arFont.fontFamily : undefined,
                fontWeight: targetIsAr ? arFont.fontWeight : '600',
                color: palette.text,
                marginTop: 1,
              }}
            >
              {displayTarget}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              const t = activeTarget;
              setSelectedTarget(null);
              onOpenComments(t);
            }}
            style={{
              backgroundColor: palette.invertedBg,
              paddingHorizontal: 13,
              paddingVertical: 8,
              borderRadius: 999,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: palette.invertedText }}>
              {targetCount > 0 ? `Yorum yap (${targetCount})` : 'Yorum yap'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              Alert.alert('Kopyalandı', displayTarget);
              setSelectedTarget(null);
            }}
            style={{
              borderWidth: 1,
              borderColor: palette.border,
              paddingHorizontal: 11,
              paddingVertical: 8,
              borderRadius: 999,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '500', color: palette.text }}>
              Kopyala
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.65}
            onPress={() => setSelectedTarget(null)}
            accessibilityLabel="Kapat"
            style={{ paddingHorizontal: 4, paddingVertical: 4 }}
          >
            <Text style={{ fontSize: 18, color: palette.textMuted, lineHeight: 20 }}>×</Text>
          </TouchableOpacity>
        </View>
      );
    })()}
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 20, paddingBottom: 36 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  outlineBadge: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  iconCircleBtn: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { gap: 4 },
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
    padding: 14,
    gap: 6,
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
