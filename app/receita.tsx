import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { AppBar } from '../src/components/AppBar';
import { BottomSheet } from '../src/components/BottomSheet';
import { Toast, useToast } from '../src/components/Toast';
import { formatQty, ingredientStatus, NO_LOCATION_ID, type Ingredient, type IngredientStatus } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

/** "www.site.com.br" from a full URL, for display. */
const hostOf = (url: string) => url.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];

const STATUS_STYLE: Record<IngredientStatus['kind'], { dot: string; fg: string }> = {
  ok: { dot: colors.primary, fg: colors.primaryDark },
  short: { dot: colors.warning, fg: colors.warningText },
  out: { dot: colors.danger, fg: colors.dangerText },
  free: { dot: colors.divider, fg: colors.muted },
};

export default function ReceitaScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { recipes, pantry, lists: allLists, addList, addItem, locations } = useStore();
  // Missing ingredients go to shopping lists, never to a Lista padrão.
  const lists = allLists.filter((l) => !l.template);
  const [toast, flash] = useToast();
  const [choose, setChoose] = useState(false);
  const recipe = recipes.find((r) => String(r.id) === id);

  if (!recipe) {
    return (
      <SafeAreaView edges={['top']} style={styles.screen}>
        <AppBar title="Receita" backTo="/receitas" />
        <View style={styles.notFound}>
          <Feather name="alert-circle" size={36} color={colors.muted} />
          <Text style={styles.muted}>Receita não encontrada.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const rows = recipe.ingredients.map((ing) => {
    const product = ing.productId != null ? pantry.find((p) => p.id === ing.productId) : undefined;
    return { ing, product, status: ingredientStatus(ing, pantry) };
  });
  const linked = rows.filter((r) => r.status.kind !== 'free');
  const missing = rows.filter((r) => r.status.kind === 'short' || r.status.kind === 'out');
  const steps = recipe.steps
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  /** Adds what's missing to one list; `listId` null creates a new list named after the recipe. */
  const addMissingTo = (listId: number | null) => {
    setChoose(false);
    const target = listId == null ? null : lists.find((l) => l.id === listId);
    const id = target ? target.id : addList(recipe.name, locations[0]?.id ?? NO_LOCATION_ID);
    const listName = target ? target.name : recipe.name;
    const onList = new Set((target?.items ?? []).filter((i) => !i.checked).map((i) => i.name.trim().toLowerCase()));
    let added = 0;
    for (const { ing, product, status } of missing) {
      if (!product || onList.has(product.name.trim().toLowerCase())) continue;
      const need = status.kind === 'short' ? status.missing : (ing.qty ?? 1);
      addItem(id, product.name, {
        cat: product.cat,
        unit: product.unit,
        qty: formatQty(need),
        meta: `${product.brand ? product.brand + ' · ' : ''}Para: ${recipe.name}`,
      });
      added++;
    }
    flash(
      added === 0
        ? `Os ingredientes que faltam já estão em “${listName}”.`
        : `${added} ${added === 1 ? 'item adicionado' : 'itens adicionados'} em “${listName}”.`,
    );
  };

  // With a single list there's nothing to choose.
  const addMissingToList = () => (lists.length === 1 ? addMissingTo(lists[0].id) : setChoose(true));

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar
        title="Receita"
        backTo="/receitas"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Editar receita"
            onPress={() => router.push({ pathname: '/receita-editar', params: { id: String(recipe.id) } })}
            style={styles.iconBtn}
          >
            <Feather name="edit-2" size={20} color={colors.primary} />
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 32 + insets.bottom }}>
        {recipe.photo ? (
          <Image
            source={{ uri: recipe.photo }}
            style={styles.photo}
            accessibilityLabel={`Foto de ${recipe.name}`}
            accessibilityIgnoresInvertColors
          />
        ) : null}

        <View style={styles.body}>
          <Text accessibilityRole="header" style={styles.title}>
            {recipe.name}
          </Text>

          {recipe.link ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Abrir receita original em ${hostOf(recipe.link)}`}
              onPress={() => Linking.openURL(recipe.link).catch(() => flash('Não foi possível abrir o link.'))}
              style={styles.linkBtn}
            >
              <Feather name="external-link" size={16} color={colors.primaryDark} />
              <Text style={styles.linkText} numberOfLines={1}>
                Receita original · {hostOf(recipe.link)}
              </Text>
            </Pressable>
          ) : null}

          {/* Ingredients */}
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Ingredientes</Text>
              {linked.length > 0 ? (
                <Text style={styles.muted}>
                  {linked.length - missing.length} de {linked.length} em casa
                </Text>
              ) : null}
            </View>

            {rows.length === 0 ? <Text style={styles.muted}>Nenhum ingrediente cadastrado.</Text> : null}

            {rows.map(({ ing, product, status }) => (
              <IngredientRow key={ing.id} ing={ing} name={product?.name ?? ing.name} unit={product?.unit ?? ing.unit} status={status} />
            ))}

            {linked.length < rows.length ? (
              <Text style={styles.footnote}>Ingredientes sem vínculo com a despensa não têm o estoque conferido.</Text>
            ) : null}

            {missing.length > 0 ? (
              <Pressable accessibilityRole="button" onPress={addMissingToList} style={styles.primaryBtn}>
                <Feather name="shopping-cart" size={18} color={colors.white} />
                <Text style={styles.primaryBtnText}>Adicionar o que falta à lista</Text>
              </Pressable>
            ) : null}
          </View>

          {/* Preparation */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Modo de preparo</Text>
            {steps.length === 0 ? <Text style={styles.muted}>Nenhum passo cadastrado.</Text> : null}
            {steps.map((s, i) => (
              <View key={i} style={styles.step}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{i + 1}</Text>
                </View>
                <Text style={styles.stepText}>{s}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <Toast message={toast} style={{ bottom: 24 + insets.bottom }} />

      {/* Which shopping list gets the missing ingredients */}
      <BottomSheet visible={choose} onClose={() => setChoose(false)} contentStyle={{ paddingTop: 16 }}>
        <Text style={styles.sheetTitle}>Adicionar em qual lista?</Text>
        <ScrollView style={{ maxHeight: 320 }}>
          {[...lists].reverse().map((l) => (
            <Pressable key={l.id} accessibilityRole="button" onPress={() => addMissingTo(l.id)} style={styles.sheetRow}>
              <Feather name="shopping-cart" size={18} color={colors.primary} />
              <Text style={styles.sheetRowText} numberOfLines={1}>
                {l.name}
              </Text>
              <Text style={styles.muted}>{l.items.length === 1 ? '1 item' : `${l.items.length} itens`}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Pressable accessibilityRole="button" onPress={() => addMissingTo(null)} style={styles.sheetRow}>
          <Feather name="plus" size={18} color={colors.primary} />
          <Text style={[styles.sheetRowText, styles.sheetLink]} numberOfLines={1}>
            Nova lista “{recipe.name}”
          </Text>
        </Pressable>
      </BottomSheet>
    </SafeAreaView>
  );
}

function IngredientRow({ ing, name, unit, status }: { ing: Ingredient; name: string; unit: string; status: IngredientStatus }) {
  const st = STATUS_STYLE[status.kind];
  const amount = ing.qty != null ? `${formatQty(ing.qty)}${unit ? ' ' + unit : ''}` : 'a gosto';
  const note =
    status.kind === 'ok'
      ? `Tem ${formatQty(status.have)} ${unit}`
      : status.kind === 'short'
        ? `Falta ${formatQty(status.missing)} ${unit}`
        : status.kind === 'out'
          ? 'Sem estoque'
          : null;

  return (
    <View style={styles.ingRow}>
      <View style={[styles.dot, { backgroundColor: st.dot }]} />
      <Text style={styles.ingText}>
        <Text style={styles.ingAmount}>{amount}</Text> {name}
      </Text>
      {note ? <Text style={[styles.ingNote, { color: st.fg }]}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  iconBtn: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  notFound: { alignItems: 'center', gap: 8, paddingTop: 64 },
  muted: { fontSize: 13, color: colors.muted },

  photo: { width: '100%', aspectRatio: 4 / 3, backgroundColor: colors.border },
  body: { padding: 16, gap: 14 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    maxWidth: '100%',
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  linkText: { flexShrink: 1, fontSize: 13, fontWeight: '600', color: colors.primaryDark },

  card: {
    padding: 16,
    gap: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  footnote: { fontSize: 12, color: colors.muted, lineHeight: 17 },

  ingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  ingText: { flex: 1, fontSize: 15, color: colors.text },
  ingAmount: { fontWeight: '700' },
  ingNote: { fontSize: 12, fontWeight: '600' },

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

  step: { flexDirection: 'row', gap: 12 },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  stepNumText: { fontSize: 13, fontWeight: '800', color: colors.primaryDark },
  stepText: { flex: 1, fontSize: 15, lineHeight: 22, color: colors.text },

  sheetTitle: { paddingHorizontal: 16, paddingBottom: 8, fontSize: 17, fontWeight: '700', color: colors.text },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 52,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sheetRowText: { flex: 1, fontSize: 15, color: colors.text },
  sheetLink: { fontWeight: '600', color: colors.primary },
});
