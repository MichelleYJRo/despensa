import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatQty, stockLevel } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

type IconName = ComponentProps<typeof Feather>['name'];

export default function HomeScreen() {
  const searchRef = useRef<TextInputInstance>(null);
  const [search, setSearch] = useState('');
  const { pantry } = useStore();
  const out = pantry.filter((p) => stockLevel(p) === 'out');
  const low = pantry.filter((p) => stockLevel(p) === 'low');
  const alerts = [...out, ...low];

  const openPantry = (params: { q?: string; filtro?: string } = {}) =>
    router.push({ pathname: '/despensa', params });

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      {/* Top bar: menu + search with camera scan */}
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Abrir menu" onPress={() => router.push('/menu')} style={styles.iconBtn}>
          <Feather name="menu" size={26} color={colors.text} />
        </Pressable>
        <View style={styles.search}>
          <Feather name="search" size={18} color={colors.placeholder} />
          <TextInput
            ref={searchRef}
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => {
              openPantry({ q: search.trim() });
              setSearch('');
            }}
            returnKeyType="search"
            placeholder="Buscar na despensa"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Buscar na despensa"
            style={styles.searchInput}
          />
          <View style={styles.searchDivider} />
          <Pressable accessibilityRole="button" accessibilityLabel="Abrir câmera para escanear" style={styles.cameraBtn}>
            <Feather name="camera" size={22} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Pantry summary */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text accessibilityRole="header" style={styles.cardTitle}>Resumo da despensa</Text>
            <Pressable accessibilityRole="link" onPress={() => openPantry()} hitSlop={10}>
              <Text style={styles.seeAll}>Ver tudo</Text>
            </Pressable>
          </View>
          <View style={styles.stats}>
            <Stat value={out.length} label="Zerados" bg={colors.dangerSoft} fg={colors.dangerText} onPress={() => openPantry({ filtro: 'out' })} />
            <Stat value={low.length} label="Estoque baixo" bg={colors.warningSoft} fg={colors.warningText} onPress={() => openPantry({ filtro: 'low' })} />
            <Stat value={pantry.length} label="Produtos" bg={colors.primarySoft} fg={colors.primaryDark} onPress={() => openPantry()} />
          </View>
          <View style={styles.alerts}>
            {alerts.map((a) => (
              <View key={a.id} style={styles.alertRow}>
                <View style={[styles.dot, { backgroundColor: stockLevel(a) === 'out' ? colors.danger : colors.warning }]} />
                <Text style={styles.alertName}>{a.name}</Text>
                <Text style={styles.alertQty}>
                  {formatQty(a.qty, a.unit)}/{formatQty(a.min, a.unit)} {a.unit}
                </Text>
              </View>
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/listas')} style={styles.primaryBtn}>
            <Feather name="shopping-cart" size={18} color={colors.white} />
            <Text style={styles.primaryBtnText}>Enviar faltantes para a lista</Text>
          </Pressable>
        </View>

        {/* Quick actions */}
        <View style={styles.grid}>
          <Tile icon="plus-circle" label="Adicionar Produto" onPress={() => router.push('/produto')} />
          <Tile icon="search" label="Procurar Produto" onPress={() => searchRef.current?.focus()} />
          <Tile icon="shopping-cart" label="Listas de Compras" onPress={() => router.push('/listas')} />
          <Tile icon="book" label="Receitas" onPress={() => router.push('/receitas')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type StatProps = { value: number; label: string; bg: string; fg: string; onPress: () => void };

function Stat({ value, label, bg, fg, onPress }: StatProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${value} ${label}`} onPress={onPress} style={[styles.stat, { backgroundColor: bg }]}>
      <Text style={[styles.statValue, { color: fg }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

function Tile({ icon, label, onPress }: { icon: IconName; label: string; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.tile, pressed && { opacity: 0.7 }]}>
      <Feather name={icon} size={30} color={colors.primary} />
      <Text style={styles.tileLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: TOUCH,
    paddingLeft: 14,
    paddingRight: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
  },
  searchInput: { flex: 1, minWidth: 0, fontSize: 15, color: colors.text, padding: 0 },
  searchDivider: { width: 1, height: 22, backgroundColor: colors.divider },
  cameraBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },

  content: { padding: 16, gap: 16 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 16,
    gap: 10,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  seeAll: { fontSize: 14, fontWeight: '600', color: colors.primaryDark },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '600' },
  alerts: { gap: 8, paddingTop: 4 },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  alertName: { flex: 1, fontSize: 14, color: colors.text },
  alertQty: { fontSize: 13, color: colors.muted },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    marginTop: 4,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  primaryBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },
  tileLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
});
