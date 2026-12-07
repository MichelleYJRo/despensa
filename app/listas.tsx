import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { BottomSheet } from '../src/components/BottomSheet';
import { Fab } from '../src/components/Fab';
import { Toast, useToast } from '../src/components/Toast';
import { itemSubtotal, money, NO_LOCATION_ID, type ShoppingList } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

/** What the bottom sheet is showing. */
type Sheet =
  /** New or edit form; `template` says whether it is (or creates) a Lista padrão. */
  | { kind: 'form'; list: ShoppingList | null; template: boolean }
  | { kind: 'options'; list: ShoppingList }
  | { kind: 'delete'; list: ShoppingList }
  | null;

/** Pseudo template id for "start with an empty list". */
const EMPTY = -1;

const countText = (n: number) => (n === 0 ? 'vazia' : n === 1 ? '1 item' : `${n} itens`);

export default function ListasScreen() {
  const insets = useSafeAreaInsets();
  const { secao } = useLocalSearchParams<{ secao?: string }>();
  const { lists, locations, addList, updateList, removeList } = useStore();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [name, setName] = useState('');
  const [locationId, setLocationId] = useState(NO_LOCATION_ID);
  const [fromId, setFromId] = useState(EMPTY);
  const [toast, flash] = useToast();
  const scroll = useRef<ScrollViewInstance>(null);
  const scrolledToTemplates = useRef(false);

  // Newest first in each section.
  const shopping = lists.filter((l) => !l.template).reverse();
  const templates = lists.filter((l) => l.template).reverse();
  const locName = (id: string) => locations.find((l) => l.id === id)?.name ?? 'Sem local definido';

  const openForm = (list: ShoppingList | null, template: boolean, from: ShoppingList | null = null) => {
    setName(list?.name ?? '');
    const base = list ?? from;
    setLocationId(base && base.locationId !== NO_LOCATION_ID ? base.locationId : (locations[0]?.id ?? NO_LOCATION_ID));
    setFromId(from?.id ?? EMPTY);
    setSheet({ kind: 'form', list, template });
  };

  /** Picking a template also takes its store, when it has one. */
  const pickStart = (id: number) => {
    setFromId(id);
    const t = templates.find((x) => x.id === id);
    if (t && t.locationId !== NO_LOCATION_ID) setLocationId(t.locationId);
  };

  const submitForm = () => {
    if (sheet?.kind !== 'form') return;
    const n = name.trim();
    if (!n) return;
    setSheet(null);
    if (sheet.list) {
      updateList(sheet.list.id, { name: n, locationId });
      flash(sheet.template ? 'Lista padrão atualizada.' : 'Lista atualizada.');
    } else {
      const id = addList(n, locationId, {
        template: sheet.template,
        fromId: fromId === EMPTY ? undefined : fromId,
      });
      router.push({ pathname: '/lista', params: { id: String(id) } });
    }
  };

  const confirmDelete = (list: ShoppingList) => {
    removeList(list.id);
    setSheet(null);
    flash(`${list.template ? 'Lista padrão' : 'Lista'} “${list.name}” excluída.`);
  };

  const formTemplate = sheet?.kind === 'form' && sheet.template;
  const formEditing = sheet?.kind === 'form' && sheet.list != null;

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar title="Listas de Compras" backTo="/" />

      <ScrollView ref={scroll} contentContainerStyle={[styles.content, { paddingBottom: 96 + insets.bottom }]}>
        {/* Shopping lists */}
        <SectionHeader
          title="Minhas listas"
          sub="Listas para usar nas compras"
          action="Nova lista"
          onAction={() => openForm(null, false)}
        />
        {shopping.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Nenhuma lista de compras. Crie uma vazia ou a partir de uma lista padrão.</Text>
          </View>
        ) : (
          shopping.map((l) => (
            <ListCard
              key={l.id}
              list={l}
              place={locName(l.locationId)}
              onOpen={() => router.push({ pathname: '/lista', params: { id: String(l.id) } })}
              onMore={() => setSheet({ kind: 'options', list: l })}
            />
          ))
        )}

        {/* Templates */}
        <View
          onLayout={(e) => {
            // Opened from the menu's "Listas Padrão": jump to this section once.
            if (secao === 'padrao' && !scrolledToTemplates.current) {
              scrolledToTemplates.current = true;
              scroll.current?.scrollTo({ y: e.nativeEvent.layout.y - 8, animated: false });
            }
          }}
        >
          <SectionHeader
            title="Listas padrão"
            sub="Modelos para começar uma lista nova"
            action="Nova padrão"
            onAction={() => openForm(null, true)}
            spaced
          />
        </View>
        {templates.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              Nenhuma lista padrão. Crie uma aqui ou toque em <Feather name="bookmark" size={13} /> dentro de uma lista para salvá-la
              como modelo.
            </Text>
          </View>
        ) : (
          templates.map((t) => (
            <TemplateCard
              key={t.id}
              list={t}
              place={locName(t.locationId)}
              onOpen={() => router.push({ pathname: '/lista', params: { id: String(t.id) } })}
              onUse={() => openForm(null, false, t)}
              onMore={() => setSheet({ kind: 'options', list: t })}
            />
          ))
        )}
      </ScrollView>

      <Fab label="Nova lista de compras" onPress={() => openForm(null, false)} bottom={24 + insets.bottom} />
      <Toast message={toast} style={{ bottom: 96 + insets.bottom }} />

      {/* New / edit form */}
      <BottomSheet visible={sheet?.kind === 'form'} onClose={() => setSheet(null)} contentStyle={styles.formSheet}>
        <Text style={styles.formTitle}>
          {formEditing
            ? formTemplate
              ? 'Editar lista padrão'
              : 'Editar lista'
            : formTemplate
              ? 'Nova lista padrão'
              : 'Nova lista de compras'}
        </Text>
        <Text style={styles.label}>Nome</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          onSubmitEditing={submitForm}
          placeholder={formTemplate ? 'Ex.: Feira semanal' : 'Ex.: Compra de dezembro'}
          placeholderTextColor={colors.placeholder}
          accessibilityLabel="Nome da lista"
          autoFocus
          returnKeyType="done"
          style={styles.input}
        />

        {!formEditing && !formTemplate ? (
          <>
            <Text style={[styles.label, { marginTop: 8 }]}>Começar com</Text>
            <ScrollView style={styles.startBox} contentContainerStyle={{ gap: 6 }}>
              <StartOption
                icon="file"
                title="Lista vazia"
                sub="Adicione os produtos depois"
                active={fromId === EMPTY}
                onPress={() => pickStart(EMPTY)}
              />
              {templates.map((t) => (
                <StartOption
                  key={t.id}
                  icon="bookmark"
                  title={t.name}
                  sub={`Lista padrão · ${countText(t.items.length)}`}
                  active={fromId === t.id}
                  onPress={() => pickStart(t.id)}
                />
              ))}
            </ScrollView>
          </>
        ) : null}

        <Text style={[styles.label, { marginTop: 8 }]}>Local da compra</Text>
        <View style={styles.places}>
          {[...locations, { id: NO_LOCATION_ID, name: 'Nenhum' }].map((loc) => {
            const active = loc.id === locationId;
            return (
              <Pressable
                key={loc.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => setLocationId(loc.id)}
                style={[styles.place, active && styles.placeActive]}
              >
                <Text style={[styles.placeText, active && styles.placeTextActive]}>{loc.name}</Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !name.trim() }}
          disabled={!name.trim()}
          onPress={submitForm}
          style={[styles.primaryBtn, !name.trim() && { opacity: 0.4 }]}
        >
          <Text style={styles.primaryBtnText}>
            {formEditing ? 'Salvar' : formTemplate ? 'Criar lista padrão' : 'Criar lista'}
          </Text>
        </Pressable>
      </BottomSheet>

      {/* Options for one list or template */}
      <BottomSheet visible={sheet?.kind === 'options'} onClose={() => setSheet(null)} contentStyle={{ paddingTop: 16 }}>
        {sheet?.kind === 'options' ? (
          <>
            <Text style={styles.sheetTitle} numberOfLines={1}>
              {sheet.list.name}
            </Text>
            {sheet.list.template ? (
              <Pressable accessibilityRole="button" onPress={() => openForm(null, false, sheet.list)} style={styles.sheetRow}>
                <Feather name="copy" size={18} color={colors.primary} />
                <Text style={[styles.sheetRowText, { color: colors.primaryDark, fontWeight: '600' }]}>
                  Criar lista de compras a partir desta
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => openForm(sheet.list, !!sheet.list.template)}
              style={styles.sheetRow}
            >
              <Feather name="edit-2" size={18} color={colors.text} />
              <Text style={styles.sheetRowText}>Renomear ou trocar local</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setSheet({ kind: 'delete', list: sheet.list })}
              style={styles.sheetRow}
            >
              <Feather name="trash-2" size={18} color={colors.danger} />
              <Text style={[styles.sheetRowText, { color: colors.dangerText }]}>
                {sheet.list.template ? 'Excluir lista padrão' : 'Excluir lista'}
              </Text>
            </Pressable>
          </>
        ) : null}
      </BottomSheet>

      {/* Delete confirmation */}
      <BottomSheet visible={sheet?.kind === 'delete'} onClose={() => setSheet(null)} contentStyle={styles.formSheet}>
        {sheet?.kind === 'delete' ? (
          <>
            <Text style={styles.formTitle}>Excluir “{sheet.list.name}”?</Text>
            <Text style={styles.sheetSub}>
              {sheet.list.template
                ? 'As listas de compras já criadas a partir dela não mudam.'
                : sheet.list.items.length === 0
                  ? 'A lista está vazia.'
                  : `${sheet.list.items.length} ${sheet.list.items.length === 1 ? 'item será apagado' : 'itens serão apagados'} junto com ela.`}{' '}
              Isso não pode ser desfeito.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => confirmDelete(sheet.list)}
              style={[styles.primaryBtn, { backgroundColor: colors.danger }]}
            >
              <Text style={styles.primaryBtnText}>Excluir</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setSheet(null)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
          </>
        ) : null}
      </BottomSheet>
    </SafeAreaView>
  );
}

function SectionHeader({
  title,
  sub,
  action,
  onAction,
  spaced,
}: {
  title: string;
  sub: string;
  action: string;
  onAction: () => void;
  spaced?: boolean;
}) {
  return (
    <View style={[styles.sectionHead, spaced && { marginTop: 18 }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {title}
        </Text>
        <Text style={styles.sectionSub}>{sub}</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={onAction} style={styles.sectionBtn}>
        <Feather name="plus" size={16} color={colors.primaryDark} />
        <Text style={styles.sectionBtnText}>{action}</Text>
      </Pressable>
    </View>
  );
}

function ListCard({
  list,
  place,
  onOpen,
  onMore,
}: {
  list: ShoppingList;
  place: string;
  onOpen: () => void;
  onMore: () => void;
}) {
  const total = list.items.length;
  const inCart = list.items.filter((i) => i.checked).length;
  const value = list.items.reduce((s, it) => s + itemSubtotal(it), 0);
  const done = total > 0 && inCart === total;

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Abrir lista ${list.name}`}
        onPress={onOpen}
        style={({ pressed }) => [styles.cardMain, pressed && { opacity: 0.7 }]}
      >
        <View style={[styles.icon, done && { backgroundColor: colors.cartSoft }]}>
          <Feather name={done ? 'check' : 'shopping-cart'} size={22} color={done ? colors.cart : colors.primary} />
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.name} numberOfLines={1}>
            {list.name}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {place} · {countText(total)}
          </Text>
          {total > 0 ? (
            <View style={styles.progressRow}>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${(inCart / total) * 100}%` }]} />
              </View>
              <Text style={styles.progressText}>
                {inCart}/{total} no carrinho
              </Text>
            </View>
          ) : null}
          {value > 0 ? <Text style={styles.total}>{money(value)}</Text> : null}
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Opções da lista ${list.name}`} onPress={onMore} style={styles.moreBtn}>
        <Feather name="more-vertical" size={20} color={colors.muted} />
      </Pressable>
    </View>
  );
}

function TemplateCard({
  list,
  place,
  onOpen,
  onUse,
  onMore,
}: {
  list: ShoppingList;
  place: string;
  onOpen: () => void;
  onUse: () => void;
  onMore: () => void;
}) {
  return (
    <View style={[styles.card, { flexDirection: 'column', alignItems: 'stretch' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Editar lista padrão ${list.name}`}
          onPress={onOpen}
          style={({ pressed }) => [styles.cardMain, { paddingBottom: 0 }, pressed && { opacity: 0.7 }]}
        >
          <View style={[styles.icon, { backgroundColor: colors.warningSoft }]}>
            <Feather name="bookmark" size={22} color={colors.warning} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.name} numberOfLines={1}>
              {list.name}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {place} · {countText(list.items.length)}
            </Text>
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Opções da lista padrão ${list.name}`} onPress={onMore} style={styles.moreBtn}>
          <Feather name="more-vertical" size={20} color={colors.muted} />
        </Pressable>
      </View>
      {/* Outside the card's own button: web can't nest buttons. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Criar lista de compras a partir de ${list.name}`}
        onPress={onUse}
        style={styles.useBtn}
      >
        <Feather name="copy" size={14} color={colors.primaryDark} />
        <Text style={styles.useBtnText}>Usar para nova lista</Text>
      </Pressable>
    </View>
  );
}

function StartOption({
  icon,
  title,
  sub,
  active,
  onPress,
}: {
  icon: 'file' | 'bookmark';
  title: string;
  sub: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      onPress={onPress}
      style={[styles.start, active && styles.startActive]}
    >
      <Feather name={icon} size={18} color={active ? colors.primary : colors.muted} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.startTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.startSub} numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <View style={[styles.radio, active && styles.radioOn]}>{active ? <View style={styles.radioDot} /> : null}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 12, gap: 10 },

  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  sectionSub: { fontSize: 12, color: colors.muted, marginTop: 1 },
  sectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  sectionBtnText: { fontSize: 13, fontWeight: '700', color: colors.primaryDark },

  emptyBox: {
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.divider,
  },
  emptyText: { fontSize: 13, lineHeight: 19, color: colors.muted },

  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardMain: { flex: 1, minWidth: 0, flexDirection: 'row', gap: 12, padding: 12, paddingRight: 0 },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  cardBody: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.muted },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.cart },
  progressText: { fontSize: 12, fontWeight: '600', color: colors.cart },
  total: { fontSize: 14, fontWeight: '800', color: colors.text, marginTop: 2 },
  moreBtn: { width: TOUCH, height: TOUCH, marginTop: 4, alignItems: 'center', justifyContent: 'center' },
  useBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    height: 34,
    marginTop: 2,
    marginLeft: 72,
    marginBottom: 12,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  useBtnText: { fontSize: 13, fontWeight: '700', color: colors.primaryDark },

  formSheet: { paddingTop: 20, paddingHorizontal: 16, gap: 8 },
  formTitle: { fontSize: 17, fontWeight: '700', color: colors.text, paddingBottom: 4 },
  sheetTitle: { paddingHorizontal: 16, paddingBottom: 8, fontSize: 17, fontWeight: '700', color: colors.text },
  sheetSub: { fontSize: 14, lineHeight: 20, color: colors.muted, marginBottom: 6 },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted },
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
  startBox: { maxHeight: 200, flexGrow: 0 },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  startActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  startTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  startSub: { fontSize: 12, color: colors.muted },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  places: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  place: {
    height: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  placeActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  placeText: { fontSize: 14, fontWeight: '600', color: colors.text },
  placeTextActive: { color: colors.white },
  primaryBtn: {
    height: 50,
    marginTop: 10,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  primaryBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  cancelBtn: { height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 15, color: colors.muted },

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
});
