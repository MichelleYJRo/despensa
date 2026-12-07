import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { Fab } from '../src/components/Fab';
import { QtyStepper } from '../src/components/QtyStepper';
import {
  CATEGORIES,
  categoryName,
  formatQty,
  stockLevel,
  type PantryItem,
  type StockLevel,
} from '../src/data';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

type Filter = 'all' | StockLevel;

const LEVEL_STYLE: Record<StockLevel, { label: string; dot: string; bg: string; fg: string }> = {
  out: { label: 'Zerado', dot: colors.danger, bg: colors.dangerSoft, fg: colors.dangerText },
  low: { label: 'Estoque baixo', dot: colors.warning, bg: colors.warningSoft, fg: colors.warningText },
  ok: { label: 'Em estoque', dot: colors.primary, bg: colors.primarySoft, fg: colors.primaryDark },
};

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function DespensaScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string; filtro?: Filter }>();
  const { pantry, setPantryQty } = useStore();
  const [query, setQuery] = useState(params.q ?? '');
  const [filter, setFilter] = useState<Filter>(params.filtro ?? 'all');

  const counts = useMemo(() => {
    const c = { all: pantry.length, out: 0, low: 0, ok: 0 };
    pantry.forEach((p) => c[stockLevel(p)]++);
    return c;
  }, [pantry]);

  // Filtered products grouped by category, in the default category order.
  const sections = useMemo(() => {
    const q = normalize(query.trim());
    const visible = pantry.filter(
      (p) =>
        (filter === 'all' || stockLevel(p) === filter) &&
        (!q || normalize(p.name).includes(q) || normalize(p.brand).includes(q)),
    );
    return CATEGORIES.map((c) => ({
      key: c.id,
      title: categoryName(c.id),
      items: visible.filter((p) => p.cat === c.id).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    })).filter((s) => s.items.length > 0);
  }, [pantry, query, filter]);

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'out', label: 'Zerados' },
    { id: 'low', label: 'Baixo' },
    { id: 'ok', label: 'Em estoque' },
  ];

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar title="Despensa" backTo="/" />

      {/* Search + status filters */}
      <View style={styles.tools}>
        <View style={styles.search}>
          <Feather name="search" size={18} color={colors.placeholder} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar produto ou marca"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Buscar produto ou marca"
            returnKeyType="search"
            style={styles.searchInput}
          />
          {query ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Limpar busca" onPress={() => setQuery('')} style={styles.clearBtn}>
              <Feather name="x" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <Pressable
                key={f.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => setFilter(f.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {f.label} · {counts[f.id]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 96 + insets.bottom }} keyboardShouldPersistTaps="handled">
        {sections.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="box" size={36} color={colors.muted} />
            <Text style={styles.emptyTitle}>Nenhum produto encontrado</Text>
            <Text style={styles.emptyText}>Tente outra busca ou mude o filtro.</Text>
          </View>
        ) : (
          sections.map((sec) => (
            <View key={sec.key}>
              <Text style={styles.sectionTitle}>{sec.title}</Text>
              {sec.items.map((p) => (
                <PantryRow key={p.id} item={p} onQty={(q) => setPantryQty(p.id, q)} />
              ))}
            </View>
          ))
        )}
      </ScrollView>

      <Fab label="Cadastrar produto" onPress={() => router.push('/produto')} bottom={24 + insets.bottom} />
    </SafeAreaView>
  );
}

function PantryRow({ item, onQty }: { item: PantryItem; onQty: (qty: number) => void }) {
  const level = LEVEL_STYLE[stockLevel(item)];

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Editar ${item.name}`}
        onPress={() => router.push({ pathname: '/produto', params: { id: String(item.id) } })}
        style={({ pressed }) => [styles.rowInfo, pressed && { opacity: 0.6 }]}
      >
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {[item.brand, `mín. ${formatQty(item.min, item.unit)} ${item.unit}`].filter(Boolean).join(' · ')}
        </Text>
        <View style={[styles.badge, { backgroundColor: level.bg }]}>
          <View style={[styles.dot, { backgroundColor: level.dot }]} />
          <Text style={[styles.badgeText, { color: level.fg }]}>{level.label}</Text>
        </View>
      </Pressable>

      <QtyStepper value={item.qty} unit={item.unit} onChange={onQty} label={`estoque de ${item.name}`} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },

  tools: {
    gap: 10,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: TOUCH,
    marginHorizontal: 16,
    paddingLeft: 14,
    paddingRight: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
  },
  searchInput: { flex: 1, minWidth: 0, padding: 0, fontSize: 15, color: colors.text },
  clearBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  chips: { gap: 8, paddingHorizontal: 16 },
  chip: {
    height: 34,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  chipTextActive: { color: colors.white },

  sectionTitle: {
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 6,
    fontSize: 12,
    fontWeight: '800',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 12,
    marginBottom: 8,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowInfo: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { fontSize: 12, color: colors.muted },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  badgeText: { fontSize: 12, fontWeight: '700' },


  empty: { alignItems: 'center', gap: 6, paddingTop: 64, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 6 },
  emptyText: { fontSize: 14, color: colors.muted, textAlign: 'center' },
});
