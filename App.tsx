import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  AppSettings,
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
import { AddWordScreen } from './src/screens/AddWordScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { DialectPacksModal } from './src/components/DialectPacksModal';

type Tab = 'search' | 'add' | 'settings';

export default function App() {
  const [entries, setEntries] = useState<WordEntry[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [tab, setTab] = useState<Tab>('search');
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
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
  const availableEntriesCount = entries.filter(
    (e) =>
      e.dialect === 'Fasih' || settings.downloadedDialects.includes(e.dialect),
  ).length;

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

  const handleAddComment = (wordId: string, text: string) => {
    commitEntries(
      entries.map((entry) => {
        if (entry.id !== wordId) return entry;
        return {
          ...entry,
          comments: [
            ...entry.comments,
            {
              id: `c_${Date.now()}`,
              author: 'Siz (Topluluk)',
              text,
              createdAt: 'Az önce',
            },
          ],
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

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.bg }]}>
      <StatusBar style={settings.theme === 'dark' ? 'light' : 'dark'} />

      {/* Üst Başlık */}
      <View
        style={[
          styles.header,
          { backgroundColor: palette.bg, borderBottomColor: palette.border },
        ]}
      >
        <View style={styles.headerLeft}>
          {selectedEntry && (
            <TouchableOpacity
              onPress={() => setSelectedWordId(null)}
              style={[styles.iconBtn, { borderColor: palette.border }]}
            >
              <Text style={{ color: palette.text, fontSize: 16 }}>‹</Text>
            </TouchableOpacity>
          )}
          <View>
            <Text style={{ fontSize: 18, fontWeight: '700', color: palette.text }}>
              {selectedEntry
                ? selectedEntry.translit
                : tab === 'search'
                  ? 'Kâmûs'
                  : tab === 'add'
                    ? 'Katkı Yap'
                    : 'Ayarlar'}
            </Text>
            <Text style={{ fontSize: 11, color: palette.textMuted }}>
              {selectedEntry
                ? `${selectedEntry.dialect} · ${selectedEntry.pos}`
                : tab === 'search'
                  ? settings.downloadedDialects.length > 0
                    ? `${availableEntriesCount} kayıt · Fasih + ${settings.downloadedDialects.length} lehçe`
                    : `${availableEntriesCount} kayıt · Fasih (Temel)`
                  : tab === 'add'
                    ? 'Yeni kelime ekle'
                    : 'Görünüm ve yazı tipi'}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => updateSettings({ showHareke: !settings.showHareke })}
            style={[styles.harekeBtn, { borderColor: palette.border }]}
          >
            <Text style={{ fontSize: 11, fontWeight: '600', color: palette.text }}>
              {settings.showHareke ? 'Hareke: Açık' : 'Hareke: Kapalı'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() =>
              updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            style={[styles.iconBtn, { borderColor: palette.border }]}
          >
            <Text style={{ color: palette.text, fontSize: 14 }}>
              {settings.theme === 'dark' ? '☀' : '☾'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Aktif Ekran */}
      <View style={{ flex: 1 }}>
        {selectedEntry ? (
          <WordDetailScreen
            entry={selectedEntry}
            settings={settings}
            palette={palette}
            onToggleHareke={() => updateSettings({ showHareke: !settings.showHareke })}
            onVoteMeaning={handleVoteMeaning}
            onToggleVerifyMeaning={handleToggleVerify}
            onAddMeaning={handleAddMeaning}
            onVoteExample={handleVoteExample}
            onAddExample={handleAddExample}
            onAddComment={handleAddComment}
          />
        ) : tab === 'search' ? (
          <SearchScreen
            entries={entries}
            settings={settings}
            palette={palette}
            onSelectWord={setSelectedWordId}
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

      {/* Alt Gezinme Çubuğu */}
      <View
        style={[
          styles.tabBar,
          { backgroundColor: palette.bg, borderTopColor: palette.border },
        ]}
      >
        {(
          [
            ['search', 'Sözlük'],
            ['add', 'Katkı Yap'],
            ['settings', 'Ayarlar'],
          ] as [Tab, string][]
        ).map(([key, label]) => {
          const active = !selectedEntry && tab === key;
          return (
            <TouchableOpacity
              key={key}
              onPress={() => {
                setSelectedWordId(null);
                setTab(key);
              }}
              style={[
                styles.tabBtn,
                active && { backgroundColor: palette.surface },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: active ? '700' : '500',
                  color: active ? palette.text : palette.textMuted,
                }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  harekeBtn: {
    height: 32,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
});
