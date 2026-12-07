import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { Fab } from '../src/components/Fab';
import { formatQty } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius } from '../src/theme';

export default function UnidadesScreen() {
  const insets = useSafeAreaInsets();
  const { units, pantry } = useStore();
  const sorted = [...units].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar title="Unidades de medida" backTo="/" />

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 96 + insets.bottom }]}>
        <Text style={styles.help}>
          Usadas no cadastro de produtos. O passo é quanto o − e o + mudam a quantidade.
        </Text>
        {sorted.map((u) => {
          const uses = pantry.filter((p) => p.unit === u.abbr).length;
          return (
            <Pressable
              key={u.id}
              accessibilityRole="button"
              accessibilityLabel={`Editar ${u.name}`}
              onPress={() => router.push({ pathname: '/unidade', params: { id: u.id } })}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
            >
              <View style={styles.abbr}>
                <Text style={styles.abbrText} numberOfLines={1}>
                  {u.abbr}
                </Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.name}>{u.name}</Text>
                <Text style={styles.meta}>
                  Passo {formatQty(u.step)} · {uses === 0 ? 'nenhum produto' : uses === 1 ? '1 produto' : `${uses} produtos`}
                </Text>
              </View>
              <Feather name="chevron-right" size={20} color={colors.muted} />
            </Pressable>
          );
        })}
      </ScrollView>

      <Fab label="Cadastrar unidade" onPress={() => router.push('/unidade')} bottom={24 + insets.bottom} />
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
  abbr: {
    minWidth: 48,
    height: 36,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
  },
  abbrText: { fontSize: 15, fontWeight: '800', color: colors.primaryDark },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
