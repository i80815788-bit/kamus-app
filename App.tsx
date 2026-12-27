import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  AppSettings,
  CommentTarget,
  Dialect,
  UsageContext,
  WordEntry,
} from './src/types/dictionary';
import { PALETTES } from './src/theme/tokens';
import {
  DEFAULT_SETTINGS,
  loadOfflineEntries,
  loadSettings,
  resetOfflineEntries,
  saveOfflineEntries,
  saveSettings,
} from './src/storage/offlineStore';
import { SearchScreen } from './src/screens/SearchScreen';
import { WordDetailScreen } from './src/screens/WordDetailScreen';
import { CommentsScreen, countAllComments } from './src/screens/CommentsScreen';
import { AddWordScreen } from './src/screens/AddWordScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { DialectPacksModal } from './src/components/DialectPacksModal';
import {
  ArabicKeyboardProvider,
  useGlobalArabicKeyboard,
} from './src/context/ArabicKeyboardContext';

function RouteKeyboardDismiss({ routeKey }: { routeKey: string }) {
  const { dismiss } = useGlobalArabicKeyboard();
  useEffect(() => {
    dismiss();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);
  return null;
}

type Tab = 'search' | 'add' | 'settings';

export default function App() {
  useFonts({
    Tajawal: require('./assets/fonts/Tajawal-Regular.ttf'),
    'Tajawal-Bold': require('./assets/fonts/Tajawal-Bold.ttf'),
    NotoSansArabic: require('./assets/fonts/NotoSansArabic-Regular.ttf'),
    'NotoSansArabic-Bold': require('./assets/fonts/NotoSansArabic-Bold.ttf'),
  });
  const [entries, setEntries] = useState<WordEntry[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [tab, setTab] = useState<Tab>('search');
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [detailHistory, setDetailHistory] = useState<string[]>([]);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentTarget, setCommentTarget] = useState<CommentTarget | null>(null);
  const [dialectModalVisible, setDialectModalVisible] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([loadOfflineEntries(), loadSettings()]).then(
      ([loadedEntries, loadedSettings]) => {
        setEntries(loadedEntries);
        setSettings(loadedSettings);
        setReady(true);
      },
    );
  }, []);

  const palette = PALETTES[settings.theme];
  const selectedEntry = entries.find((e) => e.id === selectedWordId) ?? null;

  const handleOpenEntry = (targetId: string) => {
    if (!targetId || targetId === selectedWordId) return;
    if (selectedWordId) {
      setDetailHistory((prev) => [...prev, selectedWordId]);
    }
    setCommentsOpen(false);
    setSelectedWordId(targetId);
  };

  const commitEntries = (next: WordEntry[]) => {
    setEntries(next);
    saveOfflineEntries(next).catch(() => {});
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next).catch(() => {});
      return next;
    });
  };

  const handleToggleOptionalDialect = (dialect: Exclude<Dialect, 'Fasih'>) => {
    const exists = settings.downloadedDialects.includes(dialect);
    const next = exists
      ? settings.downloadedDialects.filter((d) => d !== dialect)
      : [...settings.downloadedDialects, dialect];
    updateSettings({ downloadedDialects: next });
  };

  const handleToggleFasihPill = () => {
    updateSettings({ showFasihPill: !settings.showFasihPill });
  };

  const handleVoteMeaning = (wordId: string, meaningId: string, dir: -1 | 1) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          meanings: entry.meanings.map((m) => {
            if (m.id !== meaningId) return m;
            if (m.userVote === dir) {
              return { ...m, votes: m.votes - dir, userVote: 0 };
            }
            return { ...m, votes: m.votes + dir - m.userVote, userVote: dir };
          }),
        };
      }),
    );
  };

  const handleToggleVerify = (wordId: string, meaningId: string) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          meanings: entry.meanings.map((m) =>
            m.id === meaningId ? { ...m, verified: !m.verified } : m,
          ),
        };
      }),
    );
  };

  const handleAddMeaning = (wordId: string, text: string, note: string) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          meanings: [
            ...entry.meanings,
            {
              id: `m_${Date.now()}`,
              text,
              note: note || undefined,
              author: 'Siz (Topluluk)',
              votes: 1,
              userVote: 1,
              verified: false,
              createdAt: 'Bugün',
            },
          ],
        };
      }),
    );
  };

  const handleEditMeaning = (
    wordId: string,
    meaningId: string,
    text: string,
    note: string,
  ) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          meanings: entry.meanings.map((m) =>
            m.id === meaningId ? { ...m, text, note: note || undefined } : m,
          ),
        };
      }),
    );
  };

  const handleDeleteMeaning = (wordId: string, meaningId: string) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId || entry.meanings.length <= 1) return entry;
        return {
          ...entry,
          meanings: entry.meanings.filter((m) => m.id !== meaningId),
        };
      }),
    );
  };

  const handleEditVerbForms = (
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
  ) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          arabic: mazi || entry.arabic,
          verbForms: {
            muzari: muzari || undefined,
            masdar: masdar || undefined,
            emir: emir || undefined,
            maziTr: trOverrides?.maziTr || undefined,
            muzariTr: trOverrides?.muzariTr || undefined,
            masdarTr: trOverrides?.masdarTr || undefined,
            emirTr: trOverrides?.emirTr || undefined,
          },
        };
      }),
    );
  };

  const handleEditSubType = (wordId: string, subType?: string) => {
    commitEntries(
      entries.map((entry) =>
        entry.id === wordId
          ? { ...entry, subType: subType?.trim() || undefined }
          : entry,
      ),
    );
  };

  const handleAddPreposition = (wordId: string, prep: string, meaning: string) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          prepositions: [
            ...(entry.prepositions ?? []),
            { id: `prep_${Date.now()}`, prep, meaning },
          ],
        };
      }),
    );
  };

  const handleEditPreposition = (
    wordId: string,
    prepId: string,
    prep: string,
    meaning: string,
  ) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          prepositions: (entry.prepositions ?? []).map((p) =>
            p.id === prepId ? { ...p, prep, meaning } : p,
          ),
        };
      }),
    );
  };

  const handleDeletePreposition = (wordId: string, prepId: string) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          prepositions: (entry.prepositions ?? []).filter((p) => p.id !== prepId),
        };
      }),
    );
  };

  const handleVoteExample = (wordId: string, exampleId: string) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          examples: entry.examples.map((ex) => {
            if (ex.id !== exampleId) return ex;
            const nextVote = ex.userVote === 1 ? 0 : 1;
            return {
              ...ex,
              userVote: nextVote,
              votes: ex.votes + (nextVote === 1 ? 1 : -1),
            };
          }),
        };
      }),
    );
  };

  const handleAddExample = (
    wordId: string,
    arabic: string,
    turkish: string,
    context: UsageContext,
  ) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          examples: [
            ...entry.examples,
            {
              id: `e_${Date.now()}`,
              arabic,
              turkish,
              context,
              author: 'Siz (Topluluk)',
              votes: 1,
              userVote: 1,
            },
          ],
        };
      }),
    );
  };

  const isAuthority = false; // Yetkililer doğrulama sistemi eklendiğinde sunucudan gelecek.

  const updateCommentNode = (
    nodes: WordEntry['comments'],
    targetId: string,
    updater: (node: WordEntry['comments'][number]) => WordEntry['comments'][number],
  ): WordEntry['comments'] =>
    nodes.map((n) => {
      if (n.id === targetId) return updater(n);
      if (n.replies && n.replies.length > 0) {
        return { ...n, replies: updateCommentNode(n.replies, targetId, updater) };
      }
      return n;
    });

  const handleAddComment = (
    wordId: string,
    text: string,
    parentCommentId?: string,
    target?: CommentTarget | null,
  ) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        if (parentCommentId) {
          return {
            ...entry,
            comments: updateCommentNode(entry.comments, parentCommentId, (parent) => ({
              ...parent,
              replies: [
                ...(parent.replies ?? []),
                {
                  id: `r_${Date.now()}`,
                  author: 'Siz (Topluluk)',
                  text,
                  createdAt: 'Az önce',
                  hypes: 0,
                  hypedByMe: false,
                  likes: 0,
                  likedByMe: false,
                  replies: [],
                },
              ],
            })),
          };
        }
        return {
          ...entry,
          comments: [
            ...entry.comments,
            {
              id: `c_${Date.now()}`,
              author: 'Siz (Topluluk)',
              text,
              createdAt: 'Az önce',
              ...(target ? { target } : {}),
              hypes: 0,
              hypedByMe: false,
              likes: 0,
              likedByMe: false,
              replies: [],
            },
          ],
        };
      }),
    );
  };

  const handleToggleHypeComment = (wordId: string, commentId: string) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          comments: updateCommentNode(entry.comments, commentId, (node) => {
            const nextHyped = !node.hypedByMe;
            return {
              ...node,
              hypedByMe: nextHyped,
              hypes: Math.max(0, (node.hypes ?? 0) + (nextHyped ? 1 : -1)),
            };
          }),
        };
      }),
    );
  };

  const handleToggleLikeComment = (wordId: string, commentId: string) => {
    if (!isAuthority) return;
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          comments: updateCommentNode(entry.comments, commentId, (node) => {
            const nextLiked = !node.likedByMe;
            return {
              ...node,
              likedByMe: nextLiked,
              likes: Math.max(0, (node.likes ?? 0) + (nextLiked ? 1 : -1)),
            };
          }),
        };
      }),
    );
  };

  const handleCreateWord = (newEntry: WordEntry) => {
    commitEntries([newEntry, ...entries]);
    if (
      newEntry.dialect !== 'Fasih' &&
      !settings.downloadedDialects.includes(newEntry.dialect)
    ) {
      updateSettings({
        downloadedDialects: [...settings.downloadedDialects, newEntry.dialect],
      });
    }
    setSelectedWordId(newEntry.id);
    setTab('search');
  };

  const handleResetData = async () => {
    const fresh = await resetOfflineEntries();
    setEntries(fresh);
    updateSettings({ downloadedDialects: [], showFasihPill: false });
  };

  if (!ready) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: palette.bg, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: palette.text, fontSize: 18, fontWeight: '700' }}>Kâmûs</Text>
      </SafeAreaView>
    );
  }

  const routeKey = `${tab}:${selectedWordId ?? ''}:${commentsOpen ? 'c' : ''}`;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.bg }]}>
      <StatusBar style={settings.theme === 'dark' ? 'light' : 'dark'} />
      <ArabicKeyboardProvider
        enabled={settings.useBuiltInArabicKeyboard}
        palette={palette}
        fontFamily={settings.fontFamily}
      >
      <RouteKeyboardDismiss routeKey={routeKey} />

      {/* Sadeleştirilmiş Tek Satırlı Üst Başlık */}
      <View
        style={[
          styles.header,
          { backgroundColor: palette.bg, borderBottomColor: palette.border },
        ]}
      >
        <View style={styles.headerLeft}>
          {(selectedEntry || tab !== 'search') && (
            <TouchableOpacity
              onPress={() => {
                if (selectedEntry && commentsOpen) {
                  setCommentsOpen(false);
                } else if (selectedEntry) {
                  if (detailHistory.length > 0) {
                    const prevId = detailHistory[detailHistory.length - 1];
                    setDetailHistory((prev) => prev.slice(0, -1));
                    setSelectedWordId(prevId);
                  } else {
                    setSelectedWordId(null);
                  }
                } else {
                  setTab('search');
                }
              }}
              style={[styles.iconBtn, { borderColor: palette.border }]}
              hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
              accessibilityLabel="Geri dön"
            >
              <Text style={{ color: palette.text, fontSize: 16 }}>‹</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => {
              setDetailHistory([]);
              setCommentsOpen(false);
              setSelectedWordId(null);
              setTab('search');
            }}
          >
            <Text style={{ fontSize: 18, fontWeight: '700', color: palette.text }}>
              {selectedEntry && commentsOpen
                ? `Yorumlar (${countAllComments(selectedEntry)})`
                : selectedEntry
                  ? ''
                  : tab === 'add'
                    ? 'Katkı Yap'
                    : tab === 'settings'
                      ? 'Profil'
                      : 'Kâmûs'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => updateSettings({ showHareke: !settings.showHareke })}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: settings.showHareke
                    ? palette.invertedBg
                    : 'transparent',
                  borderColor: settings.showHareke
                    ? palette.invertedBg
                    : palette.border,
                },
              ]}
              accessibilityLabel="Hareke aç/kapat"
            >
              <Text
                style={{
                  color: settings.showHareke
                    ? palette.invertedText
                    : palette.text,
                  fontSize: 15,
                  fontWeight: '700',
                  lineHeight: 19,
                }}
              >
                {settings.showHareke ? 'حَ' : 'ح'}
              </Text>
            </TouchableOpacity>
          {!(!selectedEntry && tab === 'add') && !(selectedEntry && commentsOpen) && (
            <TouchableOpacity
              onPress={() => {
                setDetailHistory([]);
                setCommentsOpen(false);
                setSelectedWordId(null);
                setTab(tab === 'add' ? 'search' : 'add');
              }}
              style={[
                styles.addBtn,
                {
                  backgroundColor: 'transparent',
                  borderColor: palette.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: palette.text,
                }}
              >
                + Katkı Yap
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => {
              setDetailHistory([]);
              setCommentsOpen(false);
              setSelectedWordId(null);
              setTab(tab === 'settings' ? 'search' : 'settings');
            }}
            style={[
              styles.iconBtn,
              {
                backgroundColor:
                  !selectedEntry && tab === 'settings'
                    ? palette.invertedBg
                    : 'transparent',
                borderColor:
                  !selectedEntry && tab === 'settings'
                    ? palette.invertedBg
                    : palette.border,
              },
            ]}
            accessibilityLabel="Profil ve Ayarlar"
          >
            <Text
              style={{
                color:
                  !selectedEntry && tab === 'settings'
                    ? palette.invertedText
                    : palette.text,
                fontSize: 14,
              }}
            >
              ●
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Aktif Ekran */}
      <View style={{ flex: 1 }}>
        {selectedEntry && commentsOpen ? (
          <CommentsScreen
            entry={selectedEntry}
            settings={settings}
            palette={palette}
            isAuthority={isAuthority}
            contextTarget={commentTarget}
            onClearContextTarget={() => setCommentTarget(null)}
            onAddComment={handleAddComment}
            onToggleHypeComment={handleToggleHypeComment}
            onToggleLikeComment={handleToggleLikeComment}
          />
        ) : selectedEntry ? (
          <WordDetailScreen
            entry={selectedEntry}
            allEntries={entries}
            settings={settings}
            palette={palette}
            onOpenEntry={(id) => {
              setCommentTarget(null);
              handleOpenEntry(id);
            }}
            onToggleHareke={() => updateSettings({ showHareke: !settings.showHareke })}
            onVoteMeaning={handleVoteMeaning}
            onToggleVerifyMeaning={handleToggleVerify}
            onAddMeaning={handleAddMeaning}
            onEditMeaning={handleEditMeaning}
            onDeleteMeaning={handleDeleteMeaning}
            onEditVerbForms={handleEditVerbForms}
            onEditSubType={handleEditSubType}
            onAddPreposition={handleAddPreposition}
            onEditPreposition={handleEditPreposition}
            onDeletePreposition={handleDeletePreposition}
            onVoteExample={handleVoteExample}
            onAddExample={handleAddExample}
            onOpenComments={(target) => {
              setCommentTarget(target ?? null);
              setCommentsOpen(true);
            }}
          />
        ) : tab === 'search' ? (
          <SearchScreen
            entries={entries}
            settings={settings}
            palette={palette}
            onSelectWord={(id) => {
              setDetailHistory([]);
              setCommentTarget(null);
              setCommentsOpen(false);
              setSelectedWordId(id);
            }}
            onGoToAdd={() => setTab('add')}
            onOpenDialectPacks={() => setDialectModalVisible(true)}
          />
        ) : tab === 'add' ? (
          <AddWordScreen palette={palette} onCreateWord={handleCreateWord} />
        ) : (
          <SettingsScreen
            entries={entries}
            settings={settings}
            palette={palette}
            onUpdateSettings={updateSettings}
            onOpenDialectPacks={() => setDialectModalVisible(true)}
            onResetData={handleResetData}
          />
        )}
      </View>

      <DialectPacksModal
        visible={dialectModalVisible}
        entries={entries}
        settings={settings}
        palette={palette}
        onClose={() => setDialectModalVisible(false)}
        onToggleOptionalDialect={handleToggleOptionalDialect}
        onToggleFasihPill={handleToggleFasihPill}
      />
      </ArabicKeyboardProvider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    height: 32,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
});
