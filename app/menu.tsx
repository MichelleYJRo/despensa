import { Feather } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useEffect, useRef, type ComponentProps } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../src/theme';

type IconName = ComponentProps<typeof Feather>['name'];

const DRAWER_WIDTH = 300;

const ITEMS: { label: string; icon: IconName; to: Href | null; active?: boolean }[] = [
  { label: 'Perfil', icon: 'user', to: null },
  { label: 'Início', icon: 'home', to: null, active: true },
  { label: 'Despensa', icon: 'box', to: '/despensa' },
  { label: 'Adicionar Produto', icon: 'plus-circle', to: '/produto' },
  { label: 'Listas de Compras', icon: 'shopping-cart', to: '/listas' },
  { label: 'Listas Padrão', icon: 'bookmark', to: '/listas?secao=padrao' },
  { label: 'Receitas', icon: 'book', to: '/receitas' },
  { label: 'Avisos', icon: 'bell', to: null },
  { label: 'Unidades de medida', icon: 'tag', to: '/unidades' },
  { label: 'Configurações', icon: 'sliders', to: '/local' },
];

export default function MenuScreen() {
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  useEffect(() => {
    Animated.timing(slide, { toValue: 0, duration: 200, useNativeDriver: true }).start();
  }, [slide]);

  const close = () => router.back();
  const go = (to: Href | null) => {
    if (to) router.replace(to);
    else close();
  };

  return (
    <View style={styles.root}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fechar menu" onPress={close} style={styles.scrim} />
      <Animated.View
        accessibilityRole="menu"
        accessibilityLabel="Menu principal"
        style={[styles.drawer, { paddingTop: insets.top, transform: [{ translateX: slide }] }]}
      >
        <View style={styles.brand}>
          <Feather name="shopping-bag" size={34} color={colors.primary} />
          <Text style={styles.brandName}>Despensa</Text>
          <Text style={styles.brandSub}>Compras e Receitas</Text>
        </View>

        <View style={styles.list}>
          {ITEMS.map((it) => (
            <Pressable
              key={it.label}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: !!it.active }}
              onPress={() => go(it.to)}
              style={({ pressed }) => [styles.item, it.active && styles.itemActive, pressed && !it.active && { backgroundColor: colors.bg }]}
            >
              <Feather name={it.icon} size={22} color={it.active ? colors.primaryDark : colors.muted} />
              <Text style={[styles.itemLabel, it.active && styles.itemLabelActive]}>{it.label}</Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 4, height: 0 },
    elevation: 16,
  },
  brand: {
    paddingTop: 28,
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brandName: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 6 },
  brandSub: { fontSize: 13, color: colors.muted },
  list: { padding: 8, gap: 2 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radius.md,
  },
  itemActive: { backgroundColor: colors.primarySoft },
  itemLabel: { fontSize: 15, fontWeight: '500', color: colors.text },
  itemLabelActive: { fontWeight: '700', color: colors.primaryDark },
});
