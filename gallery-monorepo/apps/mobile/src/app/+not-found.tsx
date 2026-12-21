import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/button';
import { LogoMark } from '@/components/ui/logo';
import { colors, spacing } from '@/theme';

/** 404 兜底页。 */
export default function NotFoundScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 },
      ]}
    >
      <LogoMark size={44} />
      <Text style={styles.code}>404</Text>
      <Text style={styles.title}>页面不存在</Text>
      <Text style={styles.text}>
        你访问的页面可能已被移动、下架或删除。可以返回首页，或去图集页继续浏览。
      </Text>
      <View style={styles.actions}>
        <Button
          label="返回首页"
          size="md"
          onPress={() => router.replace('/')}
          style={{ flex: 1 }}
        />
        <Button
          label="浏览图集"
          variant="outline"
          size="md"
          onPress={() => router.replace('/albums')}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.pageX,
  },
  code: {
    color: colors.brand,
    fontSize: 64,
    fontWeight: '800',
    marginTop: 16,
    lineHeight: 74,
  },
  title: {
    color: colors.text1,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 4,
  },
  text: {
    color: colors.text3,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
    maxWidth: 300,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 24,
    alignSelf: 'stretch',
    maxWidth: 360,
    width: '100%',
  },
});
