import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { usePathname, useRouter } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { Crown } from 'lucide-react-native';

import { UserAvatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/feedback';
import { SearchBar } from '@/components/ui/input';
import { LogoMark } from '@/components/ui/logo';
import { UserMenu } from '@/components/user-menu';
import { useAuth } from '@/hooks/use-auth';
import { colors, gradients } from '@/theme';

const TABS = [
  { name: 'home', href: '/', label: '首页' },
  { name: 'albums', href: '/albums', label: '图集' },
  { name: 'waterfall', href: '/waterfall', label: '瀑布流' },
  { name: 'tags', href: '/tags', label: '标签' },
  { name: 'membership', href: '/membership', label: '会员' },
  { name: 'announcements', href: '/announcements', label: '公告' },
] as const;

/**
 * 主导航：顶部品牌行 + 二级导航加搜索条，与 docs/screenshots/mobile-home.png 的移动端
 * 布局一致；使用 expo-router/ui 的 headless Tabs 自定义顶部标签条。
 */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const { user, hydrated, loading } = useAuth();
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  const submitSearch = () => {
    const keyword = search.trim();
    router.navigate({
      pathname: '/albums',
      params: {
        sort: 'new',
        page: '1',
        tag: '',
        keyword,
      },
    });
  };

  return (
    <Tabs style={styles.root}>
      <View style={[styles.topRow, { paddingTop: insets.top, height: insets.top + 54 }]}>
        <Pressable
          onPress={() => router.navigate('/')}
          accessibilityRole="button"
          accessibilityLabel="希尔薇图集首页"
          style={styles.brand}
        >
          <LogoMark size={32} />
          <Text style={styles.brandText} numberOfLines={1}>
            希尔薇图集
          </Text>
        </Pressable>

        {!hydrated || loading ? (
          <Skeleton width={96} height={36} radius={10} />
        ) : user ? (
          <Pressable
            onPress={() => setMenuOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="用户菜单"
            hitSlop={6}
            style={({ pressed }) => [styles.avatarButton, pressed && { opacity: 0.85 }]}
          >
            <UserAvatar user={user} size={36} border={false} />
            {user.isVip ? (
              <View style={styles.crownBadge}>
                <Crown size={10} color="#4a3100" fill={colors.gold} strokeWidth={2} />
              </View>
            ) : null}
            {user.unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.push('/login')}
            accessibilityRole="button"
            accessibilityLabel="登录或注册"
            style={({ pressed }) => [styles.loginButton, pressed && { opacity: 0.86 }]}
          >
            <LinearGradient
              colors={gradients.brand}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.loginButtonText}>登录 / 注册</Text>
          </Pressable>
        )}
      </View>

      <TabList style={styles.tabList}>
        {TABS.map((tab) => {
          const active = isActive(tab.href);
          return (
            <TabTrigger
              key={tab.name}
              name={tab.name}
              href={tab.href}
              style={styles.tabItem}
              accessibilityRole="button"
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
              {active ? <View style={styles.tabIndicator} /> : null}
            </TabTrigger>
          );
        })}
      </TabList>

      <View style={styles.searchRow}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="搜索图集 / 作者 / 标签"
          onSubmit={submitSearch}
          onClear={() => setSearch('')}
        />
      </View>

      <TabSlot />
      <UserMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    backgroundColor: colors.bg,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  brandText: {
    color: colors.text1,
    fontSize: 17.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  loginButton: {
    height: 36,
    borderRadius: 10,
    paddingHorizontal: 15,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: colors.brand,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  loginButtonText: {
    color: colors.white,
    fontSize: 13.5,
    fontWeight: '700',
  },
  avatarButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crownBadge: {
    position: 'absolute',
    right: -2,
    top: -2,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  unreadDot: {
    position: 'absolute',
    right: -1,
    bottom: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.brand,
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  tabList: {
    flexDirection: 'row',
    height: 42,
    paddingHorizontal: 8,
    backgroundColor: colors.bg,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
  },
  tabLabel: {
    color: colors.text2,
    fontSize: 14.5,
    fontWeight: '500',
    includeFontPadding: false,
  },
  tabLabelActive: {
    color: colors.white,
    fontWeight: '700',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 2,
    width: 20,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: colors.brand,
  },
  searchRow: {
    paddingHorizontal: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.bg,
  },
});
