import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Bell,
  ChevronRight,
  Crown,
  Heart,
  LogOut,
  Receipt,
  Settings,
  Shield,
  User,
  type LucideIcon,
} from 'lucide-react-native';

import { UserAvatar } from '@/components/ui/avatar';
import { DotBadge, RoleBadge } from '@/components/ui/badges';
import { useAuth } from '@/hooks/use-auth';
import { confirm } from '@/stores/confirm';
import { toast } from '@/stores/toast';
import { colors, radius } from '@/theme';

interface UserMenuProps {
  visible: boolean;
  onClose: () => void;
}

interface MenuItem {
  key: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  danger?: boolean;
  onPress?: () => void;
}

/** 头像底部菜单：个人中心 / 通知 / 收藏 / 购买 / 设置 / 退出登录。 */
export function UserMenu({ visible, onClose }: UserMenuProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  const go = (href: string) => {
    onClose();
    router.push(href as never);
  };

  const handleLogout = async () => {
    onClose();
    const ok = await confirm({
      title: '退出登录？',
      text: '退出后本地解锁记录会保留，下次登录仍可继续查看。',
      okText: '退出登录',
    });
    if (!ok) {
      return;
    }
    await logout();
    toast('已退出登录', 'success');
  };

  const handleAdmin = () => {
    onClose();
    toast('管理后台为独立桌面端应用，请在电脑浏览器访问', 'info');
  };

  const items: MenuItem[] = [
    {
      key: 'profile',
      label: '个人中心',
      icon: User,
      onPress: () => go('/profile'),
    },
    {
      key: 'notifications',
      label: '我的通知',
      icon: Bell,
      badge: user.unreadCount,
      onPress: () => go('/notifications'),
    },
    {
      key: 'favorites',
      label: '我的收藏',
      icon: Heart,
      onPress: () => go('/favorites'),
    },
    {
      key: 'purchases',
      label: '我的购买',
      icon: Receipt,
      onPress: () => go('/purchases'),
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.mask} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { paddingBottom: insets.bottom + 14 }]}
          onPress={() => undefined}
        >
          <View style={styles.handle} />

          <View style={styles.userRow}>
            <UserAvatar user={user} size={46} />
            <View style={styles.userInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.nickname} numberOfLines={1}>
                  {user.nickname}
                </Text>
                <RoleBadge role={user.effectiveRole} compact />
              </View>
              <Text style={styles.email} numberOfLines={1}>
                {user.email}
              </Text>
              <View style={styles.pointsRow}>
                <Crown size={12} color={colors.gold} strokeWidth={2} />
                <Text style={styles.pointsText}>
                  {user.isVip
                    ? `付费会员 · 至 ${user.vipExpireAt?.slice(0, 10) ?? '—'}`
                    : `解锁积分 ${user.points} 分`}
                </Text>
              </View>
            </View>
          </View>

          <ScrollView style={styles.menu} showsVerticalScrollIndicator={false}>
            {items.map((item) => (
              <MenuRow key={item.key} item={item} />
            ))}

            {user.role === 'admin' ? (
              <>
                <View style={styles.divider} />
                <MenuRow
                  item={{
                    key: 'admin',
                    label: '管理后台 · 发布图集',
                    icon: Shield,
                    onPress: handleAdmin,
                  }}
                />
              </>
            ) : null}

            <View style={styles.divider} />
            <MenuRow
              item={{
                key: 'settings',
                label: '设置',
                icon: Settings,
                onPress: () => go('/settings'),
              }}
            />
            <MenuRow
              item={{
                key: 'logout',
                label: '退出登录',
                icon: LogOut,
                danger: true,
                onPress: () => {
                  void handleLogout();
                },
              }}
            />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function MenuRow({ item }: { item: MenuItem }) {
  const IconComponent = item.icon;
  return (
    <Pressable
      onPress={item.onPress}
      accessibilityRole="button"
      accessibilityLabel={item.label}
      android_ripple={{ color: 'rgba(255,255,255,0.06)' }}
      style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: colors.surface2 }]}
    >
      <IconComponent
        size={17}
        color={item.danger ? colors.danger : colors.text2}
        strokeWidth={1.9}
      />
      <Text style={[styles.menuLabel, item.danger && { color: colors.danger }]}>
        {item.label}
      </Text>
      {item.badge && item.badge > 0 ? <DotBadge count={item.badge} /> : null}
      {!item.danger ? (
        <ChevronRight size={16} color={colors.text3} strokeWidth={2} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },
  sheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.borderStrong,
    backgroundColor: colors.modalBg,
    paddingTop: 8,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: 10,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  userInfo: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nickname: {
    color: colors.text1,
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  email: {
    color: colors.text3,
    fontSize: 12,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  pointsText: {
    color: colors.text2,
    fontSize: 11.5,
  },
  menu: {
    paddingHorizontal: 8,
    paddingTop: 6,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    height: 48,
    paddingHorizontal: 12,
    borderRadius: radius.button,
  },
  menuLabel: {
    flex: 1,
    color: colors.text1,
    fontSize: 14,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 6,
    marginHorizontal: 10,
  },
});
