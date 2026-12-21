import { useState } from 'react';
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Bell } from 'lucide-react-native';
import type { AnnouncementDto, FriendLinkDto } from '@sylvie/types';
import { formatDate } from '@sylvie/utils';

import { AlbumCard } from '@/components/album-card';
import { AnnouncementModal } from '@/components/announcement-modal';
import { AuthorCard } from '@/components/author-card';
import {
  AlbumGridSkeleton,
  ErrorPanel,
  Skeleton,
} from '@/components/ui/feedback';
import { SectionHead } from '@/components/ui/screen';
import { useBootstrap } from '@/hooks/queries';
import { toast } from '@/stores/toast';
import { colors, radius, spacing } from '@/theme';
import { errorMessage } from '@/utils/format';
import { useGridMetrics } from '@/utils/layout';

function HomeSkeleton() {
  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.skeletonHead}>
        <Skeleton width={96} height={20} />
        <Skeleton width={168} height={13} />
      </View>
      <AlbumGridSkeleton count={6} />
      <View style={[styles.skeletonHead, { marginTop: 32 }]}>
        <Skeleton width={96} height={20} />
      </View>
      <View style={styles.authorSkeletonRow}>
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} width={110} height={110} radius={12} />
        ))}
      </View>
      <View style={[styles.skeletonHead, { marginTop: 32 }]}>
        <Skeleton width={64} height={20} />
      </View>
      <Skeleton height={168} radius={14} />
    </ScrollView>
  );
}

function HomeFooter({
  friendLinks,
  copyright,
  icp,
}: {
  friendLinks: FriendLinkDto[];
  copyright: string;
  icp: string;
}) {
  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      toast('无法打开该链接', 'error');
    }
  };
  return (
    <View style={styles.footer}>
      {friendLinks.length > 0 ? (
        <View style={styles.friendRow}>
          <Text style={styles.friendLabel}>友情链接</Text>
          {friendLinks.map((link) => (
            <Pressable
              key={link.id}
              onPress={() => {
                void openLink(link.url);
              }}
              accessibilityRole="link"
              style={({ pressed }) => [styles.friendPill, pressed && { opacity: 0.75 }]}
            >
              <Text style={styles.friendName}>{link.name}</Text>
              {link.slogan ? (
                <Text style={styles.friendSlogan} numberOfLines={1}>
                  · {link.slogan}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      ) : null}
      <Text style={styles.copyright}>
        {copyright || '© 2020-2026 希尔薇图集. All rights reserved.'}
      </Text>
      {icp ? <Text style={styles.icp}>{icp}</Text> : null}
    </View>
  );
}

/** 首页：最近更新 / 个人写真 / 公告 / 统计与页脚，数据来自 site/bootstrap。 */
export default function HomeScreen() {
  const router = useRouter();
  const { data, error, isLoading, refetch, isRefetching } = useBootstrap();
  const albumGrid = useGridMetrics();
  const authorGrid = useGridMetrics({ variant: 'author' });
  const [activeAnnouncement, setActiveAnnouncement] = useState<AnnouncementDto | null>(null);

  if (isLoading && !data) {
    return <HomeSkeleton />;
  }

  if (error && !data) {
    return (
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
        <ErrorPanel
          title="首页数据加载失败"
          message={errorMessage(error, '请检查 API 服务是否已启动')}
          onRetry={() => {
            void refetch();
          }}
        />
      </ScrollView>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={colors.brand}
            colors={[colors.brand]}
            progressBackgroundColor={colors.surface1}
          />
        }
      >
        <SectionHead
          title="最近更新"
          subtitle={`今日新增 ${data.todayAdded} 套${data.latestDate ? ` · 最近更新 ${data.latestDate}` : ''}`}
          linkLabel="查看全部"
          onLink={() => router.navigate('/albums')}
        />
        <View style={styles.grid}>
          {data.latestAlbums.map((album, index) => (
            <AlbumCard key={album.id} album={album} width={albumGrid.cardWidth} index={index} />
          ))}
        </View>
        {data.latestAlbums.length === 0 ? (
          <View style={styles.emptyPanel}>
            <Text style={styles.emptyText}>暂时还没有图集</Text>
          </View>
        ) : null}

        <SectionHead
          title="个人写真"
          red
          linkLabel="查看全部"
          onLink={() => router.push('/authors')}
          style={{ marginTop: 30 }}
        />
        <View style={styles.grid}>
          {data.authors.map((author) => (
            <AuthorCard key={author.id} author={author} width={authorGrid.cardWidth} />
          ))}
        </View>

        <SectionHead
          title="公告"
          linkLabel="全部公告"
          onLink={() => router.navigate('/announcements')}
          style={{ marginTop: 30 }}
        />
        <View style={styles.panel}>
          {data.announcements.map((announcement, index) => (
            <Pressable
              key={announcement.id}
              onPress={() => setActiveAnnouncement(announcement)}
              accessibilityRole="button"
              accessibilityLabel={`公告：${announcement.title}`}
              style={({ pressed }) => [
                styles.announcementRow,
                index > 0 && styles.rowDivider,
                pressed && { backgroundColor: colors.surface2 },
              ]}
            >
              {announcement.isTop ? (
                <View style={styles.topChip}>
                  <Text style={styles.topChipText}>置顶</Text>
                </View>
              ) : null}
              <View style={styles.typeChip}>
                <Text style={styles.typeChipText}>{announcement.typeLabel}</Text>
              </View>
              <Text style={styles.announcementTitle} numberOfLines={1}>
                {announcement.title}
              </Text>
              <Text style={styles.announcementDate}>{formatDate(announcement.publishedAt)}</Text>
            </Pressable>
          ))}
          {data.announcements.length === 0 ? (
            <View style={styles.emptyRow}>
              <Bell size={20} color={colors.text3} strokeWidth={1.8} />
              <Text style={styles.emptyText}>暂无公告</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.stats}>
          {data.stats.albumCount} 套图集 · {data.stats.imageCount} 张图片 · 所有图集均由管理员统一发布
        </Text>

        <HomeFooter
          friendLinks={data.friendLinks}
          copyright={data.config['site.copyright'] ?? ''}
          icp={data.config['site.icp_no'] ?? ''}
        />
      </ScrollView>

      <AnnouncementModal
        announcement={activeAnnouncement}
        onClose={() => setActiveAnnouncement(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.pageX,
    paddingTop: 20,
    paddingBottom: 36,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.gridGap,
  },
  panel: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    overflow: 'hidden',
  },
  announcementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 48,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  topChip: {
    borderRadius: 6,
    backgroundColor: colors.brandDim,
    borderWidth: 1,
    borderColor: 'rgba(255,45,85,0.3)',
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  topChipText: {
    color: colors.brand2,
    fontSize: 10.5,
    fontWeight: '700',
  },
  typeChip: {
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  typeChipText: {
    color: colors.text2,
    fontSize: 10.5,
    fontWeight: '600',
  },
  announcementTitle: {
    flex: 1,
    color: colors.text1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  announcementDate: {
    color: colors.text3,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 32,
  },
  emptyPanel: {
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.text3,
    fontSize: 13,
  },
  stats: {
    marginTop: 24,
    color: colors.text3,
    fontSize: 11.5,
    textAlign: 'center',
  },
  footer: {
    marginTop: 22,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
    gap: 10,
  },
  friendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  friendLabel: {
    color: colors.text3,
    fontSize: 11.5,
    fontWeight: '600',
  },
  friendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: '100%',
  },
  friendName: {
    color: colors.text1,
    fontSize: 11.5,
    fontWeight: '700',
  },
  friendSlogan: {
    color: colors.text3,
    fontSize: 11,
    marginLeft: 4,
    flexShrink: 1,
  },
  copyright: {
    color: colors.text3,
    fontSize: 11,
    textAlign: 'center',
  },
  icp: {
    color: colors.text3,
    fontSize: 11,
    textAlign: 'center',
  },
  skeletonHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  authorSkeletonRow: {
    flexDirection: 'row',
    gap: 14,
  },
});

