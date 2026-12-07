import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { BottomSheet } from '../src/components/BottomSheet';
import { Toast, useToast } from '../src/components/Toast';
import { formatQty, type Ingredient, type PantryItem } from '../src/data';
import { deletePhoto, pickPhoto, type PhotoSource } from '../src/photo';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

type DraftIngredient = { id: string; productId: number | null; name: string; qtyText: string; unit: string };
type Errors = { name?: string; link?: string };
type Picker = { mode: 'add' } | { mode: 'relink'; ingId: string };

const newId = () => `i${Date.now()}${Math.floor(Math.random() * 1000)}`;
const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Adds https:// when missing. Returns null if it doesn't look like a web address. */
function normalizeLink(raw: string): string | null {
  const t = raw.trim();
  if (!t) return '';
  const url = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  return /^https?:\/\/[^\s/]+\.[^\s/]{2,}\S*$/i.test(url) ? url : null;
}

const leave = () => (router.canGoBack() ? router.back() : router.replace('/receitas'));

export default function ReceitaEditarScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { recipes, pantry, addRecipe, updateRecipe, removeRecipe } = useStore();
  const existing = id ? recipes.find((r) => String(r.id) === id) : undefined;
  const isEdit = !!id;

  const [name, setName] = useState(existing?.name ?? '');
  const [link, setLink] = useState(existing?.link ?? '');
  const [photo, setPhoto] = useState<string | null>(existing?.photo ?? null);
  const [steps, setSteps] = useState(existing?.steps ?? '');
  const [ings, setIngs] = useState<DraftIngredient[]>(() =>
    (existing?.ingredients ?? []).map((i) => ({
      id: i.id,
      productId: i.productId,
      name: i.name,
      qtyText: i.qty == null ? '' : formatQty(i.qty),
      unit: i.unit,
    })),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [photoSheet, setPhotoSheet] = useState(false);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [toast, flash] = useToast();
  const [focusIngId, setFocusIngId] = useState<string | null>(null);

  // "Cadastrar produto novo": when this screen is shown again, link the product that
  // was just created (the one not in the pantry before) to the ingredient.
  const pendingProduct = useRef<{ target: Picker; knownIds: Set<number> } | null>(null);
  useFocusEffect(
    useCallback(() => {
      const pending = pendingProduct.current;
      if (!pending) return;
      pendingProduct.current = null;
      const created = pantry.find((p) => !pending.knownIds.has(p.id));
      if (!created) return; // product form was cancelled
      const linked = { productId: created.id, name: created.name, unit: created.unit };
      if (pending.target.mode === 'relink') {
        const ingId = pending.target.ingId;
        setIngs((xs) => xs.map((x) => (x.id === ingId ? { ...x, ...linked } : x)));
      } else {
        setIngs((xs) => [...xs, { id: newId(), qtyText: '', ...linked }]);
      }
      flash(`“${created.name}” cadastrado e vinculado.`);
    }, [pantry, flash]),
  );

  // Photos picked while editing. Any that end up unused are deleted when leaving.
  const picked = useRef<string[]>([]);
  const kept = useRef<string | null>(existing?.photo ?? null);
  useEffect(
    () => () => {
      picked.current.filter((u) => u !== kept.current).forEach(deletePhoto);
    },
    [],
  );

  if (isEdit && !existing && !deleted) {
    return (
      <SafeAreaView edges={['top']} style={styles.screen}>
        <AppBar title="Editar receita" backTo="/receitas" />
        <View style={styles.notFound}>
          <Feather name="alert-circle" size={36} color={colors.muted} />
          <Text style={styles.muted}>Receita não encontrada.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const productOf = (pid: number | null) => (pid != null ? pantry.find((p) => p.id === pid) : undefined);

  const choosePhoto = async (source: PhotoSource) => {
    setPhotoSheet(false);
    const res = await pickPhoto(source);
    if (!res) return;
    if ('error' in res) return flash(res.error);
    picked.current.push(res.uri);
    setPhoto(res.uri);
  };

  const updateIng = (ingId: string, patch: Partial<DraftIngredient>) =>
    setIngs((xs) => xs.map((x) => (x.id === ingId ? { ...x, ...patch } : x)));

  const pickProduct = (p: PantryItem) => {
    if (picker?.mode === 'relink') updateIng(picker.ingId, { productId: p.id, name: p.name, unit: p.unit });
    else setIngs((xs) => [...xs, { id: newId(), productId: p.id, name: p.name, qtyText: '', unit: p.unit }]);
    closePicker();
  };

  const addFree = (text: string) => {
    const ingId = newId();
    setIngs((xs) => [...xs, { id: ingId, productId: null, name: text, qtyText: '', unit: '' }]);
    // With no name typed yet, put the cursor in the new ingredient's name field.
    if (!text) setFocusIngId(ingId);
    closePicker();
  };

  /** Opens the product form; the product saved there is linked when coming back. */
  const openNewProduct = () => {
    if (!picker) return;
    pendingProduct.current = { target: picker, knownIds: new Set(pantry.map((p) => p.id)) };
    const nome = pickerQuery.trim();
    closePicker();
    router.push({ pathname: '/produto', params: nome ? { nome } : {} });
  };

  const unlink = (ingId: string) => {
    updateIng(ingId, { productId: null });
    closePicker();
  };

  const closePicker = () => {
    setPicker(null);
    setPickerQuery('');
  };

  const save = () => {
    const n = name.trim();
    const l = normalizeLink(link);
    const e: Errors = {};
    if (!n) e.name = 'Informe o nome da receita.';
    if (l === null) e.link = 'Link inválido. Ex.: www.site.com.br/receita';
    setErrors(e);
    if (Object.keys(e).length) return;

    // Free-text rows left without a name are dropped.
    const filled = ings.filter((i) => i.productId != null || i.name.trim());
    const ingredients: Ingredient[] = filled.map((i) => {
      const q = parseFloat(i.qtyText.replace(',', '.'));
      const product = productOf(i.productId);
      return {
        id: i.id,
        productId: product ? product.id : null,
        name: product?.name ?? i.name.trim(),
        qty: isNaN(q) || q <= 0 ? null : q,
        unit: product?.unit ?? i.unit.trim(),
      };
    });
    const data = { name: n, link: l ?? '', photo, steps: steps.trim(), ingredients };

    kept.current = photo;
    if (existing && existing.photo !== photo) deletePhoto(existing.photo);
    if (existing) updateRecipe(existing.id, data);
    else {
      const newRecipeId = addRecipe(data);
      // Go to the new recipe instead of back to the list.
      router.replace({ pathname: '/receita', params: { id: String(newRecipeId) } });
      return;
    }
    leave();
  };

  const q = normalize(pickerQuery.trim());
  const pickerProducts = pantry
    .filter((p) => !q || normalize(p.name).includes(q) || normalize(p.brand).includes(q))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const relinkTarget = picker?.mode === 'relink' ? ings.find((i) => i.id === picker.ingId) : undefined;

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar title={isEdit ? 'Editar receita' : 'Nova receita'} backTo="/receitas" />

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        {/* Photo */}
        {photo ? (
          <View>
            <Image source={{ uri: photo }} style={styles.photo} accessibilityLabel="Foto da receita" accessibilityIgnoresInvertColors />
            <Pressable accessibilityRole="button" onPress={() => setPhotoSheet(true)} style={styles.photoEdit}>
              <Feather name="camera" size={16} color={colors.white} />
              <Text style={styles.photoEditText}>Trocar foto</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setPhotoSheet(true)} style={styles.photoEmpty}>
            <Feather name="camera" size={30} color={colors.primary} />
            <Text style={styles.photoEmptyText}>Adicionar foto</Text>
          </Pressable>
        )}

        <Field label="Nome da receita *" error={errors.name}>
          <TextInput
            value={name}
            onChangeText={(t) => {
              setName(t);
              if (errors.name) setErrors((x) => ({ ...x, name: undefined }));
            }}
            placeholder="Ex.: Bolo de cenoura"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Nome da receita"
            style={[styles.input, errors.name ? styles.inputError : null]}
          />
        </Field>

        <Field label="Link da receita" hint="Opcional. Site ou vídeo de onde a receita veio." error={errors.link}>
          <View style={[styles.input, styles.linkField, errors.link ? styles.inputError : null]}>
            <Feather name="link" size={16} color={colors.muted} />
            <TextInput
              value={link}
              onChangeText={(t) => {
                setLink(t);
                if (errors.link) setErrors((x) => ({ ...x, link: undefined }));
              }}
              placeholder="https://"
              placeholderTextColor={colors.placeholder}
              accessibilityLabel="Link da receita"
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.linkInput}
            />
          </View>
        </Field>

        {/* Ingredients */}
        <View style={styles.section}>
          <Text style={styles.label}>Ingredientes</Text>
          {ings.length === 0 ? <Text style={styles.muted}>Nenhum ingrediente ainda.</Text> : null}
          {ings.map((ing) => {
            const product = productOf(ing.productId);
            return (
              <View key={ing.id} style={styles.ingCard}>
                <View style={styles.ingTop}>
                  {product ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${product.name}, vinculado à despensa. Alterar vínculo`}
                      onPress={() => setPicker({ mode: 'relink', ingId: ing.id })}
                      style={styles.ingNameBox}
                    >
                      <Feather name="link" size={16} color={colors.primary} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.ingName} numberOfLines={1}>
                          {product.name}
                        </Text>
                        <Text style={[styles.ingLinkNote, { color: colors.primaryDark }]}>
                          Da despensa · tem {formatQty(product.qty)} {product.unit}
                        </Text>
                      </View>
                    </Pressable>
                  ) : (
                    <View style={styles.ingNameBox}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Vincular ${ing.name || 'ingrediente'} a um produto da despensa`}
                        onPress={() => setPicker({ mode: 'relink', ingId: ing.id })}
                        hitSlop={6}
                        style={styles.linkIconBtn}
                      >
                        <Feather name="link" size={16} color={colors.muted} />
                      </Pressable>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <TextInput
                          value={ing.name}
                          onChangeText={(t) => updateIng(ing.id, { name: t })}
                          placeholder="Nome do ingrediente"
                          placeholderTextColor={colors.placeholder}
                          accessibilityLabel="Nome do ingrediente"
                          autoFocus={ing.id === focusIngId}
                          style={styles.ingNameInput}
                        />
                        <Text style={styles.ingLinkNote}>Texto livre · toque na corrente para vincular</Text>
                      </View>
                    </View>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remover ${ing.name}`}
                    onPress={() => setIngs((xs) => xs.filter((x) => x.id !== ing.id))}
                    hitSlop={6}
                    style={styles.ingRemove}
                  >
                    <Feather name="trash-2" size={18} color={colors.muted} />
                  </Pressable>
                </View>
                <View style={styles.ingQtyRow}>
                  <TextInput
                    value={ing.qtyText}
                    onChangeText={(t) => updateIng(ing.id, { qtyText: t.replace(/[^0-9,]/g, '') })}
                    placeholder="Qtd."
                    placeholderTextColor={colors.placeholder}
                    keyboardType="decimal-pad"
                    accessibilityLabel={`Quantidade de ${ing.name}`}
                    style={[styles.smallInput, { width: 80 }]}
                  />
                  {product ? (
                    <Text style={styles.ingUnit}>{product.unit}</Text>
                  ) : (
                    <TextInput
                      value={ing.unit}
                      onChangeText={(t) => updateIng(ing.id, { unit: t })}
                      placeholder="Unidade (ex.: xícara)"
                      placeholderTextColor={colors.placeholder}
                      accessibilityLabel={`Unidade de ${ing.name}`}
                      autoCapitalize="none"
                      style={[styles.smallInput, { flex: 1 }]}
                    />
                  )}
                </View>
              </View>
            );
          })}
          <Pressable accessibilityRole="button" onPress={() => setPicker({ mode: 'add' })} style={styles.addIngBtn}>
            <Feather name="plus" size={18} color={colors.primaryDark} />
            <Text style={styles.addIngText}>Adicionar ingrediente</Text>
          </Pressable>
          <Text style={styles.hint}>Deixe a quantidade vazia para “a gosto”.</Text>
        </View>

        <Field label="Modo de preparo" hint="Escreva um passo por linha.">
          <TextInput
            value={steps}
            onChangeText={setSteps}
            multiline
            placeholder={'Ex.:\nPré-aqueça o forno a 180 °C.\nMisture os ingredientes secos.'}
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Modo de preparo"
            textAlignVertical="top"
            style={[styles.input, styles.textarea]}
          />
        </Field>

        {isEdit ? (
          <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(true)} style={styles.deleteBtn}>
            <Feather name="trash-2" size={18} color={colors.dangerText} />
            <Text style={styles.deleteText}>Excluir receita</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        <Pressable accessibilityRole="button" onPress={save} style={styles.saveBtn}>
          <Feather name="check" size={18} color={colors.white} />
          <Text style={styles.saveText}>{isEdit ? 'Salvar alterações' : 'Cadastrar receita'}</Text>
        </Pressable>
      </View>

      <Toast message={toast} style={{ bottom: 96 + insets.bottom }} />

      {/* Photo source */}
      <BottomSheet visible={photoSheet} onClose={() => setPhotoSheet(false)} contentStyle={{ paddingTop: 16 }}>
        <Text style={styles.sheetTitle}>Foto da receita</Text>
        <SheetRow icon="camera" label="Tirar foto" onPress={() => choosePhoto('camera')} />
        <SheetRow icon="image" label="Escolher da galeria" onPress={() => choosePhoto('library')} />
        {photo ? (
          <SheetRow
            icon="trash-2"
            label="Remover foto"
            danger
            onPress={() => {
              setPhoto(null);
              setPhotoSheet(false);
            }}
          />
        ) : null}
      </BottomSheet>

      {/* Ingredient picker: link to a pantry product or type a free one */}
      <BottomSheet visible={picker !== null} onClose={closePicker} contentStyle={{ paddingTop: 16, maxHeight: '85%' }}>
        <Text style={styles.sheetTitle}>{picker?.mode === 'relink' ? 'Vincular à despensa' : 'Adicionar ingrediente'}</Text>
        <View style={styles.pickerSearch}>
          <Feather name="search" size={18} color={colors.placeholder} />
          <TextInput
            value={pickerQuery}
            onChangeText={setPickerQuery}
            placeholder={picker?.mode === 'relink' ? 'Buscar produto da despensa' : 'Buscar na despensa ou digitar'}
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Buscar produto da despensa"
            autoFocus
            style={styles.pickerInput}
          />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled">
          {picker?.mode === 'add' ? (
            <SheetRow
              icon="edit-3"
              label={pickerQuery.trim() ? `Texto livre: “${pickerQuery.trim()}”` : 'Texto livre'}
              sub="Não é um produto da despensa"
              onPress={() => addFree(pickerQuery.trim())}
            />
          ) : null}
          {relinkTarget?.productId != null ? (
            <SheetRow icon="x" label="Desvincular da despensa" sub="Vira texto livre" onPress={() => unlink(relinkTarget.id)} />
          ) : null}
          <SheetRow
            icon="plus-circle"
            label={pickerQuery.trim() ? `Cadastrar “${pickerQuery.trim()}” na despensa` : 'Cadastrar produto novo'}
            sub="Abre o cadastro e já vincula o produto"
            onPress={openNewProduct}
          />
          {pickerProducts.length > 0 ? <Text style={styles.sheetSection}>Produtos da despensa</Text> : null}
          {pickerProducts.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" onPress={() => pickProduct(p)} style={styles.sheetRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.sheetRowText} numberOfLines={1}>
                  {p.name}
                </Text>
                {p.brand ? <Text style={styles.muted}>{p.brand}</Text> : null}
              </View>
              <Text style={styles.muted}>
                tem {formatQty(p.qty)} {p.unit}
              </Text>
              {relinkTarget?.productId === p.id ? <Feather name="check" size={18} color={colors.primary} /> : null}
            </Pressable>
          ))}
          {pickerProducts.length === 0 ? (
            <Text style={[styles.muted, { padding: 16 }]}>Nenhum produto da despensa com esse nome.</Text>
          ) : null}
        </ScrollView>
      </BottomSheet>

      {/* Delete confirmation */}
      <BottomSheet visible={confirmDelete} onClose={() => setConfirmDelete(false)} contentStyle={styles.confirmSheet}>
        <Text style={styles.confirmTitle}>Excluir “{existing?.name}”?</Text>
        <Text style={styles.confirmText}>Essa ação não pode ser desfeita.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setDeleted(true);
            if (existing) {
              deletePhoto(existing.photo);
              removeRecipe(existing.id);
            }
            setConfirmDelete(false);
            // Back to the list, skipping the deleted recipe's own page.
            router.dismissTo('/receitas');
          }}
          style={[styles.sheetBtn, { backgroundColor: colors.danger }]}
        >
          <Text style={[styles.sheetBtnText, { color: colors.white }]}>Excluir receita</Text>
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

function SheetRow({
  icon,
  label,
  sub,
  onPress,
  danger,
}: {
  icon: ComponentProps<typeof Feather>['name'];
  label: string;
  /** Smaller second line. */
  sub?: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const color = danger ? colors.dangerText : colors.primaryDark;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.sheetRow}>
      <Feather name={icon} size={18} color={color} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.sheetRowText, { color, fontWeight: '600' }]} numberOfLines={1}>
          {label}
        </Text>
        {sub ? <Text style={styles.muted}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  form: { padding: 16, gap: 18, paddingBottom: 32 },
  notFound: { alignItems: 'center', gap: 8, paddingTop: 64 },
  muted: { fontSize: 13, color: colors.muted },

  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg, backgroundColor: colors.border },
  photoEdit: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(20, 28, 24, 0.7)',
  },
  photoEditText: { color: colors.white, fontWeight: '600', fontSize: 13 },
  photoEmpty: {
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  photoEmptyText: { fontSize: 15, fontWeight: '700', color: colors.primaryDark },

  field: { gap: 6 },
  section: { gap: 8 },
  label: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase' },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    fontSize: 16,
    color: colors.text,
  },
  inputError: { borderColor: colors.danger },
  linkField: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  linkInput: { flex: 1, minWidth: 0, height: 46, padding: 0, fontSize: 16, color: colors.text },
  textarea: { minHeight: 160, paddingTop: 12, paddingBottom: 12, lineHeight: 22 },
  error: { fontSize: 13, color: colors.dangerText },
  hint: { fontSize: 12, lineHeight: 17, color: colors.muted },

  ingCard: {
    gap: 8,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  ingTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ingNameBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: TOUCH },
  ingName: { fontSize: 15, fontWeight: '600', color: colors.text },
  ingNameInput: {
    height: 36,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  linkIconBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.bg,
  },
  ingLinkNote: { fontSize: 12, color: colors.muted, marginTop: 1 },
  ingRemove: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  ingQtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 26 },
  smallInput: {
    height: 40,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    fontSize: 15,
    color: colors.text,
  },
  ingUnit: { fontSize: 15, color: colors.muted },
  addIngBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  addIngText: { fontSize: 15, fontWeight: '700', color: colors.primaryDark },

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

  sheetTitle: { paddingHorizontal: 16, paddingBottom: 8, fontSize: 16, fontWeight: '700', color: colors.text },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sheetRowText: { fontSize: 15, color: colors.text },
  sheetSection: {
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 6,
    fontSize: 12,
    fontWeight: '800',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pickerSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: TOUCH,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
  },
  pickerInput: { flex: 1, minWidth: 0, padding: 0, fontSize: 15, color: colors.text },

  confirmSheet: { paddingTop: 20, paddingHorizontal: 16, gap: 10 },
  confirmTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  confirmText: { fontSize: 14, color: colors.muted, marginBottom: 4 },
  sheetBtn: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  sheetBtnText: { fontWeight: '700', fontSize: 15 },
  cancelBtn: { height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 15, color: colors.muted },
});
