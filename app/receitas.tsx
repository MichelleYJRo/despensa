import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { Fab } from '../src/components/Fab';
import { ingredientStatus } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function ReceitasScreen() {
  const insets = useSafeAreaInsets();
  const { recipes, pantry } = useStore();
  const [query, setQuery] = useState('');

  const q = normalize(query.trim());
  const visible = recipes
    .filter((r) => !q || normalize(r.name).includes(q) || r.ingredients.some((i) => normalize(i.name).includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar title="Receitas" backTo="/" />

      {recipes.length > 0 ? (
        <View style={styles.tools}>
          <View style={styles.search}>
            <Feather name="search" size={18} color={colors.placeholder} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar receita ou ingrediente"
              placeholderTextColor={colors.placeholder}
              accessibilityLabel="Buscar receita ou ingrediente"
              returnKeyType="search"
              style={styles.searchInput}
            />
            {query ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Limpar busca" onPress={() => setQuery('')} style={styles.clearBtn}>
                <Feather name="x" size={18} color={colors.muted} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 96 + insets.bottom }]}>
        {recipes.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="book" size={40} color={colors.muted} />
            <Text style={styles.emptyTitle}>Nenhuma receita ainda</Text>
            <Text style={styles.emptyText}>Toque em + para cadastrar a primeira.</Text>
          </View>
        ) : visible.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nenhuma receita encontrada</Text>
            <Text style={styles.emptyText}>Tente buscar por outro nome ou ingrediente.</Text>
          </View>
        ) : (
          visible.map((r) => {
            const linked = r.ingredients.filter((i) => ingredientStatus(i, pantry).kind !== 'free');
            const ok = linked.filter((i) => ingredientStatus(i, pantry).kind === 'ok').length;
            const all = linked.length > 0 && ok === linked.length;
            return (
              <Pressable
                key={r.id}
                accessibilityRole="button"
                accessibilityLabel={`Abrir receita ${r.name}`}
                onPress={() => router.push({ pathname: '/receita', params: { id: String(r.id) } })}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
              >
                {r.photo ? (
                  <Image source={{ uri: r.photo }} style={styles.thumb} accessibilityIgnoresInvertColors />
                ) : (
                  <View style={[styles.thumb, styles.thumbEmpty]}>
                    <Feather name="book-open" size={26} color={colors.primary} />
                  </View>
                )}
                <View style={styles.cardBody}>
                  <Text style={styles.name} numberOfLines={2}>
                    {r.name}
                  </Text>
                  <Text style={styles.meta}>
                    {r.ingredients.length} {r.ingredients.length === 1 ? 'ingrediente' : 'ingredientes'}
                  </Text>
                  {linked.length > 0 ? (
                    <View style={[styles.badge, { backgroundColor: all ? colors.primarySoft : colors.warningSoft }]}>
                      <Text style={[styles.badgeText, { color: all ? colors.primaryDark : colors.warningText }]}>
                        {all ? 'Tudo em casa' : `${ok} de ${linked.length} em casa`}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Feather name="chevron-right" size={20} color={colors.muted} />
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <Fab label="Cadastrar receita" onPress={() => router.push('/receita-editar')} bottom={24 + insets.bottom} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  tools: {
    paddingVertical: 12,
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

  content: { padding: 12, gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  thumb: { width: 72, height: 72, borderRadius: radius.md },
  thumbEmpty: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.muted },
  badge: { alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  badgeText: { fontSize: 12, fontWeight: '700' },

  empty: { alignItems: 'center', gap: 6, paddingTop: 72, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 6 },
  emptyText: { fontSize: 14, color: colors.muted, textAlign: 'center' },
});
