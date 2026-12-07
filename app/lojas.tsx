import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { Fab } from '../src/components/Fab';
import { categoryName, fullOrder } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius } from '../src/theme';

/** All stores (lojas); each keeps its own aisle order for the shopping lists. */
export default function LojasScreen() {
  const insets = useSafeAreaInsets();
  const { locations, lists } = useStore();
  const sorted = [...locations].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar title="Lojas" backTo="/" />

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 96 + insets.bottom }]}>
        <Text style={styles.help}>
          Cada loja tem a sua ordem de corredores. As listas de compras de uma loja mostram as categorias nessa ordem.
        </Text>

        {sorted.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="home" size={40} color={colors.muted} />
            <Text style={styles.emptyTitle}>Nenhuma loja cadastrada</Text>
            <Text style={styles.emptyText}>Toque em + para cadastrar a primeira.</Text>
          </View>
        ) : (
          sorted.map((loc) => {
            const uses = lists.filter((l) => l.locationId === loc.id).length;
            const first = fullOrder(loc).slice(0, 3).map(categoryName).join(', ');
            return (
              <Pressable
                key={loc.id}
                accessibilityRole="button"
                accessibilityLabel={`Editar loja ${loc.name}`}
                onPress={() => router.push({ pathname: '/loja', params: { id: loc.id } })}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
              >
                <View style={styles.icon}>
                  <Feather name="home" size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.name} numberOfLines={1}>
                    {loc.name}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {uses === 0 ? 'Nenhuma lista' : uses === 1 ? '1 lista' : `${uses} listas`} · Começa por {first}
                  </Text>
                </View>
                <Feather name="chevron-right" size={20} color={colors.muted} />
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <Fab label="Cadastrar loja" onPress={() => router.push('/loja')} bottom={24 + insets.bottom} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 12, gap: 8 },
  help: { fontSize: 13, lineHeight: 18, color: colors.muted, paddingHorizontal: 4, paddingBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  empty: { alignItems: 'center', gap: 6, paddingTop: 64, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 6 },
  emptyText: { fontSize: 14, color: colors.muted, textAlign: 'center' },
});
