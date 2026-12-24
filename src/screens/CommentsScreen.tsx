import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppSettings, DiscussionComment, WordEntry } from '../types/dictionary';
import { ThemePalette, getArabicFontSpec } from '../theme/tokens';
import { formatArabicDisplay } from '../utils/arabic';

interface CommentsScreenProps {
  entry: WordEntry;
  settings: AppSettings;
  palette: ThemePalette;
  onAddComment: (wordId: string, text: string, parentCommentId?: string) => void;
  onToggleLikeComment: (wordId: string, commentId: string, replyId?: string) => void;
}

export function countAllComments(entry: WordEntry): number {
  return entry.comments.reduce(
    (sum, c) => sum + 1 + (c.replies ? c.replies.length : 0),
    0,
  );
}

function avatarInitial(author: string): string {
  const ch = (author || '?').trim().charAt(0).toLocaleUpperCase('tr');
  return ch || '?';
}

export function CommentsScreen({
  entry,
  settings,
  palette,
  onAddComment,
  onToggleLikeComment,
}: CommentsScreenProps) {
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: string; author: string } | null>(null);
  const arFont = getArabicFontSpec(settings.fontFamily);

  const topMeaning = [...entry.meanings].sort(
    (a, b) => Number(b.verified) - Number(a.verified) || b.votes - a.votes,
  )[0]?.text;

  const total = countAllComments(entry);

  const handleSubmit = () => {
    const text = draft.trim();
    if (!text) return;
    onAddComment(entry.id, text, replyTo?.id);
    setDraft('');
    setReplyTo(null);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: palette.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: palette.bg }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Bağlam Kartı: Hangi kelimenin yorumları */}
        <View
          style={[
            styles.contextCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text
              numberOfLines={1}
              style={{ fontSize: 13, fontWeight: '600', color: palette.text }}
            >
              {topMeaning || '—'}
            </Text>
            <Text style={{ fontSize: 11, color: palette.textMuted, marginTop: 2 }}>
              {total} yorum
            </Text>
          </View>
          <Text
            style={{
              fontFamily: arFont.fontFamily,
              fontWeight: arFont.fontWeight,
              fontSize: 22,
              color: palette.text,
            }}
          >
            {formatArabicDisplay(entry.arabic, settings.showHareke)}
          </Text>
        </View>

        {/* Facebook Tarzı Tartışma Akışı */}
        {entry.comments.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: palette.text }}>
              Henüz yorum yok
            </Text>
            <Text
              style={{
                fontSize: 12,
                color: palette.textMuted,
                marginTop: 4,
                textAlign: 'center',
              }}
            >
              Köken, telaffuz veya kullanım hakkında ilk yorumu siz yazın.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            {entry.comments.map((c: DiscussionComment) => {
              const replies = c.replies ?? [];
              const likeCount = c.likes ?? 0;
              return (
                <View key={c.id} style={styles.commentRow}>
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: palette.badgeBg },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: palette.text }}>
                      {avatarInitial(c.author)}
                    </Text>
                  </View>

                  <View style={{ flex: 1, gap: 4 }}>
                    <View
                      style={[
                        styles.bubble,
                        { backgroundColor: palette.surface },
                      ]}
                    >
                      <View style={styles.bubbleHead}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: palette.text }}>
                          {c.author}
                        </Text>
                        <Text style={{ fontSize: 11, color: palette.textMuted }}>
                          {c.createdAt}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontSize: 13,
                          lineHeight: 19,
                          color: palette.text,
                          marginTop: 2,
                        }}
                      >
                        {c.text}
                      </Text>
                    </View>

                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        onPress={() => onToggleLikeComment(entry.id, c.id)}
                        style={styles.actionBtn}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: c.likedByMe ? '700' : '500',
                            color: c.likedByMe ? '#1D9BF0' : palette.textMuted,
                          }}
                        >
                          Beğen{likeCount > 0 ? ` · ${likeCount}` : ''}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => setReplyTo({ id: c.id, author: c.author })}
                        style={styles.actionBtn}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '500', color: palette.textMuted }}>
                          Yanıtla
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {replies.length > 0 && (
                      <View
                        style={[
                          styles.repliesWrap,
                          { borderLeftColor: palette.border },
                        ]}
                      >
                        {replies.map((r) => {
                          const rLikes = r.likes ?? 0;
                          return (
                            <View key={r.id} style={styles.replyRow}>
                              <View
                                style={[
                                  styles.replyAvatar,
                                  { backgroundColor: palette.badgeBg },
                                ]}
                              >
                                <Text
                                  style={{
                                    fontSize: 11,
                                    fontWeight: '700',
                                    color: palette.text,
                                  }}
                                >
                                  {avatarInitial(r.author)}
                                </Text>
                              </View>
                              <View style={{ flex: 1, gap: 3 }}>
                                <View
                                  style={[
                                    styles.bubble,
                                    { backgroundColor: palette.surface },
                                  ]}
                                >
                                  <View style={styles.bubbleHead}>
                                    <Text
                                      style={{
                                        fontSize: 12,
                                        fontWeight: '700',
                                        color: palette.text,
                                      }}
                                    >
                                      {r.author}
                                    </Text>
                                    <Text style={{ fontSize: 11, color: palette.textMuted }}>
                                      {r.createdAt}
                                    </Text>
                                  </View>
                                  <Text
                                    style={{
                                      fontSize: 13,
                                      lineHeight: 19,
                                      color: palette.text,
                                      marginTop: 2,
                                    }}
                                  >
                                    {r.text}
                                  </Text>
                                </View>
                                <TouchableOpacity
                                  onPress={() => onToggleLikeComment(entry.id, c.id, r.id)}
                                  style={styles.actionBtn}
                                >
                                  <Text
                                    style={{
                                      fontSize: 12,
                                      fontWeight: r.likedByMe ? '700' : '500',
                                      color: r.likedByMe ? '#1D9BF0' : palette.textMuted,
                                    }}
                                  >
                                    Beğen{rLikes > 0 ? ` · ${rLikes}` : ''}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Alta Sabit Yorum Yazma Çubuğu */}
      <View
        style={[
          styles.composerWrap,
          { backgroundColor: palette.bg, borderTopColor: palette.border },
        ]}
      >
        {replyTo && (
          <View
            style={[
              styles.replyBanner,
              { backgroundColor: palette.surface, borderBottomColor: palette.border },
            ]}
          >
            <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: palette.textSecondary }}>
              {replyTo.author} kişisine yanıt veriliyor
            </Text>
            <TouchableOpacity
              onPress={() => setReplyTo(null)}
              accessibilityLabel="Yanıtı iptal et"
              style={{ paddingHorizontal: 6, paddingVertical: 2 }}
            >
              <Text style={{ fontSize: 16, color: palette.textMuted }}>×</Text>
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.composerRow}>
          <View style={[styles.avatar, { backgroundColor: palette.invertedBg }]}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: palette.invertedText }}>
              S
            </Text>
          </View>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={replyTo ? 'Yanıt yazın...' : 'Yorum yazın...'}
            placeholderTextColor={palette.textMuted}
            onSubmitEditing={handleSubmit}
            style={[
              styles.input,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
          />
          <TouchableOpacity
            onPress={handleSubmit}
            accessibilityLabel="Gönder"
            style={[styles.sendBtn, { backgroundColor: palette.invertedBg }]}
          >
            <Text style={{ color: palette.invertedText, fontSize: 14, fontWeight: '700' }}>
              ↑
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, paddingBottom: 24 },
  contextCard: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emptyBox: { paddingVertical: 48, alignItems: 'center', paddingHorizontal: 24 },
  commentRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyAvatar: {
    width: 26,
    height: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  bubbleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 6 },
  actionBtn: { paddingVertical: 2 },
  repliesWrap: {
    marginTop: 6,
    paddingLeft: 10,
    borderLeftWidth: 1,
    gap: 10,
  },
  replyRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  composerWrap: { borderTopWidth: 1 },
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
