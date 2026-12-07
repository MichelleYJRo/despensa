import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { BottomSheet } from '../src/components/BottomSheet';
import { formatQty } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

type Errors = { name?: string; abbr?: string; step?: string };

const leave = () => (router.canGoBack() ? router.back() : router.replace('/unidades'));

export default function UnidadeScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { units, pantry, addUnit, updateUnit, removeUnit } = useStore();

  const existing = id ? units.find((u) => u.id === id) : undefined;
  const isEdit = !!id;

  const [name, setName] = useState(existing?.name ?? '');
  const [abbr, setAbbr] = useState(existing?.abbr ?? '');
  const [stepText, setStepText] = useState(existing ? formatQty(existing.step) : '1');
  const [errors, setErrors] = useState<Errors>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  if (isEdit && !existing && !deleted) {
    return (
      <SafeAreaView edges={['top']} style={styles.screen}>
        <AppBar title="Editar unidade" backTo="/unidades" />
        <View style={styles.notFound}>
          <Feather name="alert-circle" size={36} color={colors.muted} />
          <Text style={styles.notFoundText}>Unidade não encontrada.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const uses = existing ? pantry.filter((p) => p.unit === existing.abbr).length : 0;
  const step = parseFloat(stepText.replace(',', '.'));

  const save = () => {
    const n = name.trim();
    const a = abbr.trim();
    const e: Errors = {};
    if (!n) e.name = 'Informe o nome da unidade.';
    if (!a) e.abbr = 'Informe a sigla.';
    else if (/\s/.test(a)) e.abbr = 'A sigla não pode ter espaços.';
    else if (units.some((u) => u.id !== existing?.id && u.abbr.toLowerCase() === a.toLowerCase()))
      e.abbr = 'Já existe uma unidade com essa sigla.';
    if (isNaN(step) || step <= 0) e.step = 'Informe um passo maior que zero.';
    setErrors(e);
    if (Object.keys(e).length) return;

    const data = { name: n, abbr: a, step };
    if (existing) updateUnit(existing.id, data);
    else addUnit(data);
    leave();
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar title={isEdit ? 'Editar unidade' : 'Nova unidade'} backTo="/unidades" />

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Field label="Nome *" error={errors.name}>
          <TextInput
            value={name}
            onChangeText={(t) => {
              setName(t);
              if (errors.name) setErrors((x) => ({ ...x, name: undefined }));
            }}
            placeholder="Ex.: Dúzia"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Nome da unidade"
            autoFocus={!isEdit}
            style={[styles.input, errors.name ? styles.inputError : null]}
          />
        </Field>

        <Field label="Sigla *" hint="Aparece ao lado das quantidades, por exemplo “2 dz”." error={errors.abbr}>
          <TextInput
            value={abbr}
            onChangeText={(t) => {
              setAbbr(t.replace(/\s/g, ''));
              if (errors.abbr) setErrors((x) => ({ ...x, abbr: undefined }));
            }}
            placeholder="Ex.: dz"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Sigla da unidade"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={6}
            style={[styles.input, errors.abbr ? styles.inputError : null]}
          />
        </Field>

        <Field
          label="Passo do − / + *"
          hint="Quanto cada toque em − ou + muda a quantidade. Ex.: 0,5 para quilo, 100 para grama."
          error={errors.step}
        >
          <TextInput
            value={stepText}
            onChangeText={(t) => {
              setStepText(t.replace(/[^0-9,]/g, ''));
              if (errors.step) setErrors((x) => ({ ...x, step: undefined }));
            }}
            keyboardType="decimal-pad"
            accessibilityLabel="Passo do menos e mais"
            style={[styles.input, styles.stepInput, errors.step ? styles.inputError : null]}
          />
        </Field>

        {isEdit && existing && abbr.trim() && abbr.trim() !== existing.abbr && uses > 0 ? (
          <View style={styles.notice}>
            <Feather name="info" size={16} color={colors.primaryDark} />
            <Text style={styles.noticeText}>
              A sigla também será trocada {uses === 1 ? 'no produto que usa' : `nos ${uses} produtos que usam`} esta unidade.
            </Text>
          </View>
        ) : null}

        {isEdit ? (
          uses > 0 ? (
            <Text style={styles.cantDelete}>
              Para excluir, troque antes a unidade {uses === 1 ? 'do produto que a usa' : `dos ${uses} produtos que a usam`}.
            </Text>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(true)} style={styles.deleteBtn}>
              <Feather name="trash-2" size={18} color={colors.dangerText} />
              <Text style={styles.deleteText}>Excluir unidade</Text>
            </Pressable>
          )
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        <Pressable accessibilityRole="button" onPress={save} style={styles.saveBtn}>
          <Feather name="check" size={18} color={colors.white} />
          <Text style={styles.saveText}>{isEdit ? 'Salvar alterações' : 'Cadastrar unidade'}</Text>
        </Pressable>
      </View>

      <BottomSheet visible={confirmDelete} onClose={() => setConfirmDelete(false)} contentStyle={styles.confirmSheet}>
        <Text style={styles.confirmTitle}>Excluir “{existing?.name}”?</Text>
        <Text style={styles.confirmText}>Essa ação não pode ser desfeita.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setDeleted(true);
            if (existing) removeUnit(existing.id);
            setConfirmDelete(false);
            leave();
          }}
          style={[styles.sheetBtn, { backgroundColor: colors.danger }]}
        >
          <Text style={[styles.sheetBtnText, { color: colors.white }]}>Excluir unidade</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(false)} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Cancelar</Text>
        </Pressable>
      </BottomSheet>
    </SafeAreaView>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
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
  inputError: { borderColor: colors.danger },
  stepInput: { width: 120 },
  error: { fontSize: 13, color: colors.dangerText },
  hint: { fontSize: 12, lineHeight: 17, color: colors.muted },

  notice: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.primaryDark },

  cantDelete: { fontSize: 13, lineHeight: 18, color: colors.muted, textAlign: 'center', paddingHorizontal: 8 },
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

  confirmSheet: { paddingTop: 20, paddingHorizontal: 16, gap: 10 },
  confirmTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  confirmText: { fontSize: 14, color: colors.muted, marginBottom: 4 },
  sheetBtn: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  sheetBtnText: { fontWeight: '700', fontSize: 15 },
  cancelBtn: { height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 15, color: colors.muted },
});
