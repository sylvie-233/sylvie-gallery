import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MessageCircle, Trash2 } from 'lucide-react-native';
import type { CommentDto } from '@sylvie/types';
import { formatDateTime } from '@sylvie/utils';

import { UserAvatar } from '@/components/ui/avatar';
import { RoleBadge } from '@/components/ui/badges';
import { Button } from '@/components/ui/button';
import { useDeleteComment, useSubmitComment } from '@/hooks/mutations';
import { useAuth } from '@/hooks/use-auth';
import { confirm } from '@/stores/confirm';
import { toast } from '@/stores/toast';
import { colors, radius } from '@/theme';

interface ReplyTarget {
  targetId: number;
  parentId: number;
  replyToUserId: number;
  replyToName: string;
}

interface AlbumCommentsProps {
  albumId: number;
  comments: CommentDto[];
  commentTotal: number;
}

/** 评论区：发布 / 回复 / 删除（先审后发，本人可见审核中状态）。 */
export function AlbumComments({ albumId, comments, commentTotal }: AlbumCommentsProps) {
  const router = useRouter();
  const { user, requireAuth } = useAuth();
  const submitComment = useSubmitComment();
  const deleteComment = useDeleteComment();

  const [commentText, setCommentText] = useState('');
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);
  const [replyText, setReplyText] = useState('');

  const handleSubmitComment = async () => {
    if (!requireAuth()) {
      return;
    }
    const content = commentText.trim();
    if (!content) {
      toast('请输入评论内容', 'error');
      return;
    }
    try {
      await submitComment.mutateAsync({ albumId, content });
      setCommentText('');
    } catch {
      // 错误提示已在 mutation hook 中统一 Toast。
    }
  };

  const openReply = (comment: CommentDto) => {
    if (!requireAuth()) {
      return;
    }
    setReplyText('');
    setReplyTarget({
      targetId: comment.id,
      parentId: comment.parentId ?? comment.id,
      replyToUserId: comment.user.id,
      replyToName: comment.user.nickname,
    });
  };

  const handleSubmitReply = async () => {
    if (!replyTarget) {
      return;
    }
    const content = replyText.trim();
    if (!content) {
      toast('请输入回复内容', 'error');
      return;
    }
    try {
      await submitComment.mutateAsync({
        albumId,
        content,
        parentId: replyTarget.parentId,
        replyToUserId: replyTarget.replyToUserId,
      });
      setReplyText('');
      setReplyTarget(null);
    } catch {
      // 错误提示已在 mutation hook 中统一 Toast。
    }
  };

  const handleDelete = async (comment: CommentDto) => {
    const ok = await confirm({
      title: '删除这条评论？',
      text: '删除后不可恢复，其下的回复也会一并删除。',
      okText: '删除',
    });
    if (!ok) {
      return;
    }
    try {
      await deleteComment.mutateAsync({ commentId: comment.id, albumId });
    } catch {
      // 错误提示已在 mutation hook 中统一 Toast。
    }
  };

  const renderComment = (comment: CommentDto, level: 0 | 1) => {
    const activeReply = replyTarget?.targetId === comment.id;
    const statusLabel =
      comment.status === 'pending' ? '审核中' : comment.status === 'rejected' ? '未通过' : null;
    return (
      <View key={comment.id} style={styles.commentRow}>
        <UserAvatar
          user={{
            nickname: comment.user.nickname,
            avatarType: comment.user.avatarType,
            avatarIndex: comment.user.avatarIndex,
            avatarUrl: comment.user.avatarUrl,
          }}
          size={level === 0 ? 32 : 26}
        />
        <View style={styles.commentBody}>
          <View style={styles.commentHeader}>
            <Text style={styles.commentName} numberOfLines={1}>
              {comment.user.nickname}
            </Text>
            <RoleBadge role={comment.user.role} compact />
            <Text style={styles.commentTime}>{formatDateTime(comment.createdAt)}</Text>
          </View>
          <Text style={styles.commentContent}>{comment.content}</Text>
          <View style={styles.commentMetaRow}>
            {statusLabel ? (
              <View
                style={[
                  styles.statusBadge,
                  comment.status === 'pending' ? styles.statusPending : styles.statusRejected,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: comment.status === 'pending' ? colors.brand2 : colors.text3 },
                  ]}
                >
                  {statusLabel}
                </Text>
              </View>
            ) : null}
            <Pressable
              onPress={() => openReply(comment)}
              hitSlop={8}
              accessibilityRole="button"
              style={({ pressed }) => [pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.actionText}>回复</Text>
            </Pressable>
            {comment.isMine ? (
              <Pressable
                onPress={() => {
                  void handleDelete(comment);
                }}
                hitSlop={8}
                accessibilityRole="button"
                style={({ pressed }) => [styles.deleteRow, pressed && { opacity: 0.7 }]}
              >
                <Trash2 size={12} color={colors.danger} strokeWidth={2} />
                <Text style={styles.deleteText}>删除</Text>
              </Pressable>
            ) : null}
          </View>

          {activeReply ? (
            <View style={styles.replyForm}>
              <TextInput
                value={replyText}
                onChangeText={setReplyText}
                placeholder={`回复 @${replyTarget?.replyToName ?? ''}`}
                placeholderTextColor={colors.text3}
                selectionColor={colors.brand}
                multiline
                autoFocus
                maxLength={500}
                style={styles.replyInput}
                textAlignVertical="top"
              />
              <View style={styles.replyFooter}>
                <Text style={styles.counter}>{replyText.length}/500</Text>
                <View style={styles.replyActions}>
                  <Button
                    label="取消"
                    variant="ghost"
                    size="sm"
                    onPress={() => {
                      setReplyTarget(null);
                      setReplyText('');
                    }}
                  />
                  <Button
                    label={submitComment.isPending ? '提交中…' : '发送'}
                    size="sm"
                    loading={submitComment.isPending}
                    disabled={submitComment.isPending}
                    onPress={() => {
                      void handleSubmitReply();
                    }}
                  />
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <View style={styles.sectionTitleRow}>
          <Text style={styles.sectionTitle}>评论</Text>
          <Text style={styles.sectionCount}>{commentTotal} 条</Text>
        </View>
        <Text style={styles.sectionNote}>先审后发 · 通过后展示</Text>
      </View>

      {/* 发布框 */}
      <View style={styles.editorRow}>
        {user ? (
          <UserAvatar user={user} size={34} />
        ) : (
          <Pressable
            onPress={() => router.push('/login')}
            accessibilityRole="button"
            accessibilityLabel="登录后发表评论"
            style={styles.guestAvatar}
          >
            <Text style={styles.guestAvatarText}>希</Text>
          </Pressable>
        )}
        {user ? (
          <View style={styles.editor}>
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder="友善发言，评论与回复经管理员审核后展示"
              placeholderTextColor={colors.text3}
              selectionColor={colors.brand}
              multiline
              maxLength={500}
              style={styles.editorInput}
              textAlignVertical="top"
            />
            <View style={styles.editorFooter}>
              <Text style={styles.counter}>{commentText.length}/500</Text>
              <Button
                label={submitComment.isPending ? '提交中…' : '发表评论'}
                size="sm"
                loading={submitComment.isPending && !replyTarget}
                disabled={submitComment.isPending}
                onPress={() => {
                  void handleSubmitComment();
                }}
              />
            </View>
          </View>
        ) : (
          <Pressable
            onPress={() => router.push('/login')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.guestEditor, pressed && { opacity: 0.8 }]}
          >
            <Text style={styles.guestEditorText}>登录后发表评论</Text>
          </Pressable>
        )}
      </View>

      {/* 评论列表 */}
      {comments.length === 0 ? (
        <View style={styles.emptyComments}>
          <MessageCircle size={20} color={colors.text3} strokeWidth={1.8} />
          <Text style={styles.emptyCommentsText}>还没有评论，来抢沙发吧</Text>
        </View>
      ) : (
        <View style={styles.commentList}>
          {comments.map((comment) => (
            <View key={comment.id} style={styles.thread}>
              {renderComment(comment, 0)}
              {comment.replies.length > 0 ? (
                <View style={styles.replies}>
                  {comment.replies.map((reply) => renderComment(reply, 1))}
                </View>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 26,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  sectionTitle: {
    color: colors.text1,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionCount: {
    color: colors.text3,
    fontSize: 12,
  },
  sectionNote: {
    color: colors.text3,
    fontSize: 11,
  },
  editorRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  guestAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestAvatarText: {
    color: colors.text2,
    fontSize: 14,
    fontWeight: '800',
  },
  editor: {
    flex: 1,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  editorInput: {
    minHeight: 66,
    color: colors.text1,
    fontSize: 13.5,
    lineHeight: 21,
    paddingVertical: 0,
  },
  editorFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  counter: {
    color: colors.text3,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  guestEditor: {
    flex: 1,
    height: 44,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  guestEditorText: {
    color: colors.text3,
    fontSize: 13.5,
  },
  emptyComments: {
    marginTop: 16,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    paddingVertical: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyCommentsText: {
    color: colors.text3,
    fontSize: 12.5,
  },
  commentList: {
    marginTop: 18,
    gap: 18,
  },
  thread: {
    gap: 12,
  },
  replies: {
    marginLeft: 16,
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: colors.border,
    gap: 12,
  },
  commentRow: {
    flexDirection: 'row',
    gap: 9,
  },
  commentBody: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  commentName: {
    color: colors.text1,
    fontSize: 13,
    fontWeight: '700',
    maxWidth: '50%',
  },
  commentTime: {
    color: colors.text3,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  commentContent: {
    color: colors.textComment,
    fontSize: 13,
    lineHeight: 21,
  },
  commentMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  statusBadge: {
    borderRadius: 5,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  statusPending: {
    borderColor: 'rgba(255,45,85,0.45)',
    backgroundColor: colors.brandDim,
  },
  statusRejected: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface2,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  actionText: {
    color: colors.text3,
    fontSize: 12,
  },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  deleteText: {
    color: colors.danger,
    fontSize: 12,
  },
  replyForm: {
    marginTop: 8,
    borderRadius: radius.cardSmall,
    borderWidth: 1,
    borderColor: 'rgba(255,45,85,0.35)',
    backgroundColor: colors.surface1,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
  },
  replyInput: {
    minHeight: 54,
    color: colors.text1,
    fontSize: 13,
    lineHeight: 20,
    paddingVertical: 0,
  },
  replyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  replyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
