import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, TOUCH } from '../theme';

type Props = {
  title: string;
  /** Where the back arrow goes; defaults to the previous screen. */
  backTo?: string;
  right?: ReactNode;
};

/** White top bar with a back arrow and a title, used on inner screens. */
export function AppBar({ title, backTo, right }: Props) {
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else if (backTo) router.replace(backTo as never);
  };
  return (
    <View style={styles.bar}>
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={goBack} style={styles.iconBtn} hitSlop={4}>
        <Feather name="arrow-left" size={22} color={colors.text} />
      </Pressable>
      <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 56,
    paddingHorizontal: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.text },
});
