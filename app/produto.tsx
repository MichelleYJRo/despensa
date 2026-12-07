import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { BottomSheet } from '../src/components/BottomSheet';
import { QtyStepper } from '../src/components/QtyStepper';
import { CATEGORIES, categoryName, stockLevel, type CategoryId, type PantryItem } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

type Draft = Omit<PantryItem, 'id'>;

const EMPTY: Draft = { name: '', brand: '', cat: 'out', qty: 0, min: 1, unit: 'un' };

const LEVEL = {
  out: { label: 'Zerado', bg: colors.dangerSoft, fg: colors.dangerText, dot: colors.danger },
  low: { label: 'Estoque baixo', bg: colors.warningSoft, fg: colors.warningText, dot: colors.warning },
  ok: { label: 'Em estoque', bg: colors.primarySoft, fg: colors.primaryDark, dot: colors.primary },
} as const;

const leave = () => (router.canGoBack() ? router.back() : router.replace('/despensa'));

export default function ProdutoScreen() {
  const insets = useSafeAreaInsets();
  // `nome` pre-fills the name of a new product (e.g. from a recipe's ingredient search).
  const { id, nome } = useLocalSearchParams<{ id?: string; nome?: string }>();
  const { pantry, units, addPantryItem, updatePantryItem, removePantryItem } = useStore();

  const existing = id ? pantry.find((p) => String(p.id) === id) : undefined;
  const isEdit = !!id;

  const [draft, setDraft] = useState<Draft>(() => {
    if (!existing) {
      const unit = units.some((u) => u.abbr === EMPTY.unit) ? EMPTY.unit : (units[0]?.abbr ?? '');
      return { ...EMPTY, unit, name: nome ?? '' };
    }
    const { id: _id, ...rest } = existing;
    return rest;
  });
  const [error, setError] = useState<string | null>(null);
  const [catSheet, setCatSheet] = useState(false);
  const [unitSheet, setUnitSheet] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  // While leaving after a delete, keep showing the form instead of "not found".
  if (isEdit && !existing && !deleted) {
    return (
      <SafeAreaView edges={['top']} style={styles.screen}>
        <AppBar title="Editar produto" backTo="/despensa" />
        <View style={styles.notFound}>
          <Feather name="alert-circle" size={36} color={colors.muted} />
          <Text style={styles.notFoundText}>Produto não encontrado.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const save = () => {
    const name = draft.name.trim();
    if (!name) return setError('Informe o nome do produto.');
    const dup = pantry.some((p) => p.id !== existing?.id && p.name.trim().toLowerCase() === name.toLowerCase());
    if (dup) return setError('Já existe um produto com esse nome.');

    const data: Draft = { ...draft, name, brand: draft.brand.trim() };
    if (existing) updatePantryItem(existing.id, data);
    else addPantryItem(data);
    leave();
  };

  const level = LEVEL[stockLevel({ id: 0, ...draft })];
  const currentUnit = units.find((u) => u.abbr === draft.unit);
  const unitLabel = currentUnit ? `${currentUnit.name} (${currentUnit.abbr})` : 'Escolher unidade';
  const sortedUnits = [...units].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar title={isEdit ? 'Editar produto' : 'Novo produto'} backTo="/despensa" />

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Field label="Nome do produto *" error={error}>
          <TextInput
            value={draft.name}
            onChangeText={(t) => {
              set('name', t);
              if (error) setError(null);
            }}
            placeholder="Ex.: Arroz branco"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Nome do produto"
            autoFocus={!isEdit}
            style={[styles.input, error ? { borderColor: colors.danger } : null]}
          />
        </Field>

        <Field label="Marca">
          <TextInput
            value={draft.brand}
            onChangeText={(t) => set('brand', t)}
            placeholder="Opcional"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Marca"
            style={styles.input}
          />
        </Field>

        <Field label="Categoria">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Categoria: ${categoryName(draft.cat)}. Alterar`}
            onPress={() => setCatSheet(true)}
            style={[styles.input, styles.select]}
          >
            <Text style={styles.selectText}>{categoryName(draft.cat)}</Text>
            <Feather name="chevron-down" size={18} color={colors.muted} />
          </Pressable>
        </Field>

        <Field label="Unidade de medida">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Unidade de medida: ${unitLabel}. Alterar`}
            onPress={() => setUnitSheet(true)}
            style={[styles.input, styles.select]}
          >
            <Text style={[styles.selectText, !currentUnit && { color: colors.placeholder }]}>{unitLabel}</Text>
            <Feather name="chevron-down" size={18} color={colors.muted} />
          </Pressable>
        </Field>

        <View style={styles.stockCard}>
          <View style={styles.stockHead}>
            <Text style={styles.stockTitle}>Estoque</Text>
            <View style={[styles.badge, { backgroundColor: level.bg }]}>
              <View style={[styles.dot, { backgroundColor: level.dot }]} />
              <Text style={[styles.badgeText, { color: level.fg }]}>{level.label}</Text>
            </View>
          </View>

          <View style={styles.stockRow}>
            <Text style={styles.stockLabel}>Quantidade em casa</Text>
            <QtyStepper value={draft.qty} unit={draft.unit} onChange={(v) => set('qty', v)} label="quantidade em casa" size="lg" />
          </View>
          <View style={styles.stockDivider} />
          <View style={styles.stockRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.stockLabel}>Estoque mínimo</Text>
              <Text style={styles.hint}>Abaixo disso, o produto aparece como estoque baixo.</Text>
            </View>
            <QtyStepper value={draft.min} unit={draft.unit} onChange={(v) => set('min', v)} label="estoque mínimo" size="lg" />
          </View>
        </View>

        {isEdit ? (
          <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(true)} style={styles.deleteBtn}>
            <Feather name="trash-2" size={18} color={colors.dangerText} />
            <Text style={styles.deleteText}>Excluir produto</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        <Pressable accessibilityRole="button" onPress={save} style={styles.saveBtn}>
          <Feather name="check" size={18} color={colors.white} />
          <Text style={styles.saveText}>{isEdit ? 'Salvar alterações' : 'Cadastrar produto'}</Text>
        </Pressable>
      </View>

      {/* Category picker */}
      <BottomSheet visible={catSheet} onClose={() => setCatSheet(false)} contentStyle={{ paddingTop: 16, maxHeight: '75%' }}>
        <Text style={styles.sheetTitle}>Categoria</Text>
        <ScrollView>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: c.id === draft.cat }}
              onPress={() => {
                set('cat', c.id as CategoryId);
                setCatSheet(false);
              }}
              style={styles.sheetRow}
            >
              <Text style={styles.sheetRowText}>{c.name}</Text>
              {c.id === draft.cat ? <Feather name="check" size={18} color={colors.primary} /> : null}
            </Pressable>
          ))}
        </ScrollView>
      </BottomSheet>

      {/* Unit picker */}
      <BottomSheet visible={unitSheet} onClose={() => setUnitSheet(false)} contentStyle={{ paddingTop: 16, maxHeight: '75%' }}>
        <Text style={styles.sheetTitle}>Unidade de medida</Text>
        <ScrollView>
          {sortedUnits.map((u) => (
            <Pressable
              key={u.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: u.abbr === draft.unit }}
              onPress={() => {
                set('unit', u.abbr);
                setUnitSheet(false);
              }}
              style={styles.sheetRow}
            >
              <Text style={styles.sheetRowText}>
                {u.name} <Text style={{ color: colors.muted }}>({u.abbr})</Text>
              </Text>
              {u.abbr === draft.unit ? <Feather name="check" size={18} color={colors.primary} /> : null}
            </Pressable>
          ))}
        </ScrollView>
        <Pressable
          accessibilityRole="link"
          onPress={() => {
            setUnitSheet(false);
            router.push('/unidades');
          }}
          style={styles.sheetRow}
        >
          <Text style={styles.sheetLink}>+ Cadastrar / editar unidades</Text>
        </Pressable>
      </BottomSheet>

      {/* Delete confirmation */}
      <BottomSheet visible={confirmDelete} onClose={() => setConfirmDelete(false)} contentStyle={styles.confirmSheet}>
        <Text style={styles.confirmTitle}>Excluir “{existing?.name}”?</Text>
        <Text style={styles.confirmText}>O produto sai da despensa. Essa ação não pode ser desfeita.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setDeleted(true);
            if (existing) removePantryItem(existing.id);
            setConfirmDelete(false);
            leave();
          }}
          style={[styles.sheetBtn, { backgroundColor: colors.danger }]}
        >
          <Text style={[styles.sheetBtnText, { color: colors.white }]}>Excluir produto</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(false)} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Cancelar</Text>
        </Pressable>
      </BottomSheet>
    </SafeAreaView>
  );
}

function Field({ label, error, children }: { label: string; error?: string | null; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  form: { padding: 16, gap: 18, paddingBottom: 32 },

  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase' },
  input: {
    height: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    fontSize: 16,
    color: colors.text,
  },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { fontSize: 16, color: colors.text },
  error: { fontSize: 13, color: colors.dangerText },
  hint: { fontSize: 12, color: colors.muted },


  stockCard: {
    padding: 16,
    gap: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  stockHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stockTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  stockRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  stockLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  stockDivider: { height: 1, backgroundColor: colors.border },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  dot: { width: 8, height: 8, borderRadius: 4 },
  badgeText: { fontSize: 12, fontWeight: '700' },

  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: TOUCH },
  deleteText: { fontSize: 15, fontWeight: '600', color: colors.dangerText },

  footer: {
    paddingTop: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 15 },

  notFound: { alignItems: 'center', gap: 8, paddingTop: 64 },
  notFoundText: { fontSize: 15, color: colors.muted },

  sheetTitle: { paddingHorizontal: 16, paddingBottom: 8, fontSize: 16, fontWeight: '700', color: colors.text },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sheetRowText: { fontSize: 15, color: colors.text },
  sheetLink: { fontSize: 15, fontWeight: '600', color: colors.primary },

  confirmSheet: { paddingTop: 20, paddingHorizontal: 16, gap: 10 },
  confirmTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  confirmText: { fontSize: 14, color: colors.muted, marginBottom: 4 },
  sheetBtn: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  sheetBtnText: { fontWeight: '700', fontSize: 15 },
  cancelBtn: { height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 15, color: colors.muted },
});
