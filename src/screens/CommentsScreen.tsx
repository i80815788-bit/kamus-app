import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SmartTextInput } from '../components/SmartTextInput';
import {
  AppSettings,
  CommentReply,
  CommentTarget,
  DiscussionComment,
  WordEntry,
} from '../types/dictionary';
import { ThemePalette, getArabicFontSpec } from '../theme/tokens';
import { formatArabicDisplay } from '../utils/arabic';

type AnyCommentNode = DiscussionComment | CommentReply;

interface CommentsScreenProps {
  entry: WordEntry;
  settings: AppSettings;
  palette: ThemePalette;
  /** Yalnızca yetkililerin beğeni butonuna basabilmesi için. */
  isAuthority?: boolean;
  contextTarget?: CommentTarget | null;
  onClearContextTarget?: () => void;
  onAddComment: (
    wordId: string,
    text: string,
    parentCommentId?: string,
    target?: CommentTarget | null,
  ) => void;
  onToggleHypeComment: (wordId: string, commentId: string) => void;
  onToggleLikeComment: (wordId: string, commentId: string) => void;
}

export function countCommentDescendants(node: AnyCommentNode): number {
  const reps = node.replies ?? [];
  return reps.reduce((sum, r) => sum + 1 + countCommentDescendants(r), 0);
}

export function countAllComments(entry: WordEntry): number {
  return entry.comments.reduce((sum, c) => sum + 1 + countCommentDescendants(c), 0);
}

export function countCommentsForTarget(entry: WordEntry, targetKey: string): number {
  return entry.comments.reduce((sum, c) => {
    if (c.target?.key === targetKey) {
      return sum + 1 + countCommentDescendants(c);
    }
    return sum;
  }, 0);
}

export function findCommentById(
  nodes: AnyCommentNode[],
  targetId: string,
): AnyCommentNode | null {
  for (const n of nodes) {
    if (n.id === targetId) return n;
    if (n.replies && n.replies.length > 0) {
      const hit = findCommentById(n.replies, targetId);
      if (hit) return hit;
    }
  }
  return null;
}

function avatarInitial(author: string): string {
  const ch = (author || '?').trim().charAt(0).toLocaleUpperCase('tr');
  return ch || '?';
}

export function CommentsScreen({
  entry,
  settings,
  palette,
  isAuthority = false,
  contextTarget = null,
  onClearContextTarget,
  onAddComment,
  onToggleHypeComment,
  onToggleLikeComment,
}: CommentsScreenProps) {
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: string; author: string } | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const arFont = getArabicFontSpec(settings.fontFamily);

  const topMeaning = [...entry.meanings].sort(
    (a, b) => Number(b.verified) - Number(a.verified) || b.votes - a.votes,
  )[0]?.text;

  const total = countAllComments(entry);

  const handleSubmit = () => {
    const text = draft.trim();
    if (!text) return;
    if (replyTo) {
      setExpanded((prev) => ({ ...prev, [replyTo.id]: true }));
      onAddComment(entry.id, text, replyTo.id);
    } else {
      onAddComment(entry.id, text, undefined, contextTarget);
    }
    setDraft('');
    setReplyTo(null);
  };

  const handleLikePress = (commentId: string) => {
    if (!isAuthority) {
      Alert.alert('Yetkili İşlemi', 'Beğeni butonuna yalnızca yetkililer basabilir.');
      return;
    }
    onToggleLikeComment(entry.id, commentId);
  };

  const renderNode = (node: AnyCommentNode, depth: number): React.ReactNode => {
    const avSize = depth === 0 ? 32 : 24;
    const replies = node.replies ?? [];
    const descCount = countCommentDescendants(node);
    const isExpanded =
      expanded[node.id] !== undefined ? expanded[node.id] : replies.length <= 1;
    const hypes = node.hypes ?? 0;
    const likes = node.likes ?? 0;
    const indentCap = Math.min(depth, 2);
    const nodeTarget = depth === 0 && 'target' in node ? node.target : undefined;
    const targetIsArabic = Boolean(nodeTarget && /[\u0600-\u06FF]/.test(nodeTarget.text));

    return (
      <View key={node.id} style={{ marginTop: depth === 0 ? 0 : 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          {/* Avatar ve Dikey Ağaç Çizgisi */}
          <View style={{ width: avSize, alignItems: 'center' }}>
            <View
              style={{
                width: avSize,
                height: avSize,
                borderRadius: 999,
                backgroundColor: palette.badgeBg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: depth === 0 ? 12 : 10,
                  fontWeight: '700',
                  color: palette.text,
                }}
              >
                {avatarInitial(node.author)}
              </Text>
            </View>
          </View>

          {/* Kutusuz Açık Yorum İçeriği (YouTube Tarzı) */}
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text
                numberOfLines={1}
                style={{ fontSize: 12, fontWeight: '600', color: palette.textMuted }}
              >
                {node.author}
              </Text>
              <Text style={{ fontSize: 11, color: palette.textMuted }}>·</Text>
              <Text style={{ fontSize: 11, color: palette.textMuted }}>{node.createdAt}</Text>
            </View>

            {nodeTarget && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                <Text style={{ fontSize: 11, color: palette.textMuted }}>↳ {nodeTarget.label} ·</Text>
                <Text
                  style={{
                    fontSize: targetIsArabic ? 12.5 : 11,
                    fontFamily: targetIsArabic ? arFont.fontFamily : undefined,
                    fontWeight: targetIsArabic ? arFont.fontWeight : '600',
                    color: palette.textSecondary,
                  }}
                >
                  {targetIsArabic
                    ? formatArabicDisplay(nodeTarget.text, settings.showHareke)
                    : nodeTarget.text}
                </Text>
              </View>
            )}

            <Text style={{ fontSize: 13.5, lineHeight: 19, color: palette.text }}>
              {node.text}
            </Text>

            {/* İkon Sırası: Hype · Beğen (sadece yetkili) · Cevap ver */}
            <View style={styles.actionsRow}>
              <TouchableOpacity
                onPress={() => onToggleHypeComment(entry.id, node.id)}
                accessibilityRole="button"
                accessibilityLabel="Hype"
                style={styles.iconActionBtn}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: node.hypedByMe ? '800' : '500',
                    color: node.hypedByMe ? palette.text : palette.textMuted,
                  }}
                >
                  {node.hypedByMe ? '▲' : '△'}
                </Text>
                {hypes > 0 && (
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: node.hypedByMe ? '700' : '500',
                      color: node.hypedByMe ? palette.text : palette.textMuted,
                    }}
                  >
                    {hypes}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleLikePress(node.id)}
                accessibilityRole="button"
                accessibilityLabel="Beğen"
                style={[styles.iconActionBtn, !isAuthority && { opacity: 0.65 }]}
              >
                <View style={{ width: 14, height: 14, justifyContent: 'flex-end', flexDirection: 'row', alignItems: 'flex-end', gap: 1 }}>
                  <View
                    style={{
                      width: 3.5,
                      height: 8,
                      borderWidth: 1.3,
                      borderColor: node.likedByMe ? palette.text : palette.textMuted,
                      backgroundColor: node.likedByMe ? palette.text : 'transparent',
                      borderRadius: 1,
                    }}
                  />
                  <View
                    style={{
                      width: 7.5,
                      height: 9.5,
                      borderWidth: 1.3,
                      borderColor: node.likedByMe ? palette.text : palette.textMuted,
                      backgroundColor: node.likedByMe ? palette.text : 'transparent',
                      borderTopLeftRadius: 3,
                      borderTopRightRadius: 2,
                      borderBottomRightRadius: 2,
                      borderBottomLeftRadius: 1,
                    }}
                  />
                </View>
                {likes > 0 && (
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: node.likedByMe ? '700' : '500',
                      color: node.likedByMe ? palette.text : palette.textMuted,
                    }}
                  >
                    {likes}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setReplyTo({ id: node.id, author: node.author })}
                accessibilityRole="button"
                accessibilityLabel="Yanıtla"
                style={styles.iconActionBtn}
              >
                <View style={{ width: 14, height: 14, justifyContent: 'center', alignItems: 'center' }}>
                  <View
                    style={{
                      width: 13,
                      height: 11.5,
                      borderRadius: 5.5,
                      borderWidth: 1.4,
                      borderColor: palette.textMuted,
                    }}
                  />
                  <View
                    style={{
                      position: 'absolute',
                      bottom: 1,
                      left: 1,
                      width: 4,
                      height: 4,
                      borderLeftWidth: 1.4,
                      borderBottomWidth: 1.4,
                      borderColor: palette.textMuted,
                      transform: [{ rotate: '-18deg' }],
                    }}
                  />
                </View>
                {descCount > 0 && (
                  <Text style={{ fontSize: 12, fontWeight: '500', color: palette.textMuted }}>
                    {descCount}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Kıvrımlı Yanıt Ağacı */}
        {replies.length > 0 && (
          <View
            style={{
              marginLeft: indentCap < 2 ? Math.round(avSize / 2) : 6,
              paddingLeft: 14,
              borderLeftWidth: 1,
              borderLeftColor: palette.border,
              marginTop: 6,
              gap: 10,
            }}
          >
            {isExpanded ? (
              <>
                {replies.map((child) => renderNode(child, depth + 1))}
                {replies.length > 1 && (
                  <TouchableOpacity
                    onPress={() => setExpanded((prev) => ({ ...prev, [node.id]: false }))}
                    style={{ paddingVertical: 2 }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
                      Yanıtları gizle ∧
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            ) : (
              <TouchableOpacity
                onPress={() => setExpanded((prev) => ({ ...prev, [node.id]: true }))}
                style={{ paddingVertical: 2 }}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
                  {descCount} yanıtı gör ∨
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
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
        {/* Bağlam Kartı */}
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

        {/* YouTube Tarzı Açık Yorum Akışı */}
        {(() => {
          if (entry.comments.length === 0) {
            return (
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
            );
          }
          const matching = contextTarget
            ? entry.comments.filter((c) => c.target?.key === contextTarget.key)
            : [];
          const others = contextTarget
            ? entry.comments.filter((c) => c.target?.key !== contextTarget.key)
            : entry.comments;
          if (contextTarget && matching.length > 0 && others.length > 0) {
            return (
              <View style={{ gap: 18 }}>
                <View style={{ gap: 14 }}>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: palette.textMuted }}>
                    Bu bölümle ilgili ({matching.length})
                  </Text>
                  {matching.map((c) => renderNode(c, 0))}
                </View>
                <View
                  style={{
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: palette.border,
                    paddingTop: 14,
                    gap: 14,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '600', color: palette.textMuted }}>
                    Diğer yorumlar ({others.length})
                  </Text>
                  {others.map((c) => renderNode(c, 0))}
                </View>
              </View>
            );
          }
          return (
            <View style={{ gap: 18 }}>
              {[...matching, ...others].map((c) => renderNode(c, 0))}
            </View>
          );
        })()}
      </ScrollView>

      {/* Alta Sabit Yorum Yazma Çubuğu */}
      <View
        style={[
          styles.composerWrap,
          { backgroundColor: palette.bg, borderTopColor: palette.border },
        ]}
      >
        {contextTarget && !replyTo && (
          <View
            style={[
              styles.replyBanner,
              { backgroundColor: palette.surface, borderBottomColor: palette.border },
            ]}
          >
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text
                style={{
                  fontSize: 12,
                  fontFamily: arFont.fontFamily,
                  fontWeight: arFont.fontWeight,
                  color: palette.text,
                }}
              >
                {formatArabicDisplay(entry.arabic, settings.showHareke)}
              </Text>
              <Text style={{ fontSize: 11, color: palette.textMuted }}>·</Text>
              <Text style={{ fontSize: 11.5, color: palette.textSecondary }}>
                {contextTarget.label}:
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  flexShrink: 1,
                  fontSize: /[\u0600-\u06FF]/.test(contextTarget.text) ? 12.5 : 11.5,
                  fontFamily: /[\u0600-\u06FF]/.test(contextTarget.text)
                    ? arFont.fontFamily
                    : undefined,
                  fontWeight: '600',
                  color: palette.text,
                }}
              >
                {/[\u0600-\u06FF]/.test(contextTarget.text)
                  ? formatArabicDisplay(contextTarget.text, settings.showHareke)
                  : contextTarget.text}
              </Text>
            </View>
            {onClearContextTarget && (
              <TouchableOpacity
                onPress={onClearContextTarget}
                accessibilityLabel="Konuyu kaldır"
                style={{ paddingHorizontal: 6, paddingVertical: 2 }}
              >
                <Text style={{ fontSize: 16, color: palette.textMuted }}>×</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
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
          <SmartTextInput
            keyboardMode="tr"
            value={draft}
            onChangeText={setDraft}
            placeholder={
              replyTo
                ? 'Yanıt yazın...'
                : contextTarget
                  ? 'Bu bölüm hakkında yorum yazın...'
                  : 'Yorum yazın...'
            }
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
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 2 },
  iconActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 3 },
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
