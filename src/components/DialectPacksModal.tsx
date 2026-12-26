import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AppSettings,
  DIALECT_META,
  Dialect,
  WordEntry,
} from '../types/dictionary';
import { ThemePalette } from '../theme/tokens';

interface DialectPacksModalProps {
  visible: boolean;
  entries: WordEntry[];
  settings: AppSettings;
  palette: ThemePalette;
  onClose: () => void;
  onToggleOptionalDialect: (dialect: Exclude<Dialect, 'Fasih'>) => void;
  onToggleFasihPill: () => void;
}

export function DialectPacksModal({
  visible,
  entries,
  settings,
  palette,
  onClose,
  onToggleOptionalDialect,
  onToggleFasihPill,
}: DialectPacksModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            { backgroundColor: palette.bg, borderColor: palette.border },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: palette.text }]}>
                Sözlük Paketleri
              </Text>
              <Text style={{ fontSize: 12, color: palette.textMuted, marginTop: 2 }}>
                Yalnızca ihtiyacınız olan lehçeleri indirip üst çubuğa ekleyin.
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { borderColor: palette.border }]}
              accessibilityLabel="Kapat"
            >
              <Text style={{ color: palette.text, fontSize: 16 }}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {DIALECT_META.map((meta) => {
              const count = entries.filter((e) => e.dialect === meta.id).length;
              if (meta.core) {
                const pinned = settings.showFasihPill;
                return (
                  <View
                    key={meta.id}
                    style={[
                      styles.row,
                      { backgroundColor: palette.surface, borderColor: palette.border },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={styles.rowTitleWrap}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: palette.text }}>
                          {meta.id}
                        </Text>
                        <View style={[styles.badge, { backgroundColor: palette.badgeBg }]}>
                          <Text style={{ fontSize: 11, color: palette.badgeText }}>
                            Temel
                          </Text>
                        </View>
                      </View>
                      <Text style={{ fontSize: 11, color: palette.textMuted, marginTop: 2 }}>
                        {meta.description} · {count} kelime
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={onToggleFasihPill}
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor: pinned ? palette.invertedBg : 'transparent',
                          borderColor: pinned ? palette.invertedBg : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: pinned ? palette.invertedText : palette.text,
                        }}
                      >
                        {pinned ? 'Gizle' : 'Sekmede Göster'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              }

              const optionalId = meta.id as Exclude<Dialect, 'Fasih'>;
              const installed = settings.downloadedDialects.includes(optionalId);

              return (
                <View
                  key={meta.id}
                  style={[
                    styles.row,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.rowTitleWrap}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: palette.text }}>
                        {meta.id}
                      </Text>
                      {installed && (
                        <Text style={{ fontSize: 11, fontWeight: '600', color: palette.text }}>
                          ✓ İndirildi
                        </Text>
                      )}
                    </View>
                    <Text style={{ fontSize: 11, color: palette.textMuted, marginTop: 2 }}>
                      {meta.description} · {count} kelime
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => onToggleOptionalDialect(optionalId)}
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: installed ? 'transparent' : palette.invertedBg,
                        borderColor: installed ? palette.border : palette.invertedBg,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: installed ? palette.text : palette.invertedText,
                      }}
                    >
                      {installed ? 'Kaldır' : 'İndir'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </ScrollView>

          <TouchableOpacity
            onPress={onClose}
            style={[styles.doneBtn, { backgroundColor: palette.invertedBg }]}
          >
            <Text style={{ color: palette.invertedText, fontSize: 13, fontWeight: '700' }}>
              Tamam
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 28,
    maxHeight: '85%',
    gap: 14,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { fontSize: 16, fontWeight: '700' },
  closeBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { gap: 8 },
  row: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  actionBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  doneBtn: {
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 2,
  },
});
