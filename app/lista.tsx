import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { BottomSheet } from '../src/components/BottomSheet';
import { ListItemCard } from '../src/components/ListItemCard';
import { Toast, useToast } from '../src/components/Toast';
import { categoryName, fullOrder, money, NO_LOCATION_ID, parseQty, type ListItem } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

type Section = { key: string; title: string; items: ListItem[] };

export default function ListaScreen() {
  const insets = useSafeAreaInsets();
  const { items, updateItem, removeItem, addItem, locations, listLocationId, setListLocationId } = useStore();
  const [picker, setPicker] = useState(false);
  const [finish, setFinish] = useState(false);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [toast, flash] = useToast();
  const [footerH, setFooterH] = useState(130);

  const loc = locations.find((l) => l.id === listLocationId);
  const order = useMemo(() => fullOrder(loc), [loc]);

  // Pending items grouped by category, in this store's aisle order.
  const sections = useMemo(() => {
    const rank = (it: ListItem) => (it.cat ? order.indexOf(it.cat) : 99999);
    const pending = items.filter((i) => !i.checked).sort((a, b) => rank(a) - rank(b));
    const out: Section[] = [];
    for (const it of pending) {
      const key = it.cat ?? '_none';
      let sec = out[out.length - 1];
      if (!sec || sec.key !== key) {
        sec = { key, title: it.cat ? categoryName(it.cat) : 'Sem categoria', items: [] };
        out.push(sec);
      }
      sec.items.push(it);
    }
    return out;
  }, [items, order]);

  const cart = items.filter((i) => i.checked);
  const subtotal = (it: ListItem) => (it.cents == null ? 0 : Math.round(parseQty(it.qty) * it.cents));
  const listTotal = items.reduce((s, it) => s + subtotal(it), 0);
  const cartTotal = cart.reduce((s, it) => s + subtotal(it), 0);

  const pickLocation = (id: string, label: string) => {
    setListLocationId(id);
    setPicker(false);
    flash(id === NO_LOCATION_ID ? 'Sem local: ordem padrão das categorias' : 'Categorias na ordem dos corredores de ' + label);
  };

  const submitNew = () => {
    const name = q.trim();
    if (!name) return;
    addItem(name);
    setQ('');
  };

  const openFinish = () => {
    if (!cart.length) return flash('Marque os itens comprados antes de finalizar.');
    setFinish(true);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar
        title="Compra do mês"
        backTo="/"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Transformar em Lista Padrão"
            onPress={() => flash('Salvo em Listas Padrão como “Compra do mês (padrão)”')}
            style={styles.iconBtn}
          >
            <Feather name="bookmark" size={22} color={colors.primary} />
          </Pressable>
        }
      />

      {/* Store chip */}
      <View style={styles.chipRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Escolher local da compra" onPress={() => setPicker(true)} style={styles.chip}>
          <Feather name="home" size={16} color={colors.primaryDark} />
          <Text style={styles.chipText}>{loc ? loc.name : 'Sem local definido'}</Text>
          <Feather name="chevron-down" size={14} color={colors.primaryDark} />
        </Pressable>
      </View>

      {adding ? (
        <View style={styles.addRow}>
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={submitNew}
            placeholder="Adicionar produto…"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Novo item"
            autoFocus
            returnKeyType="done"
            style={styles.addInput}
          />
          <Pressable accessibilityRole="button" onPress={submitNew} style={styles.addBtn}>
            <Text style={styles.addBtnText}>Adicionar</Text>
          </Pressable>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={{ paddingBottom: footerH + 80 }} keyboardShouldPersistTaps="handled">
        {sections.map((sec) => (
          <View key={sec.key}>
            <Text style={styles.sectionTitle}>{sec.title}</Text>
            {sec.items.map((it) => (
              <ListItemCard key={it.id} item={it} onChange={(p) => updateItem(it.id, p)} onRemove={() => removeItem(it.id)} />
            ))}
          </View>
        ))}

        {cart.length > 0 ? (
          <View style={styles.cartSection}>
            <View style={styles.cartHeader}>
              <Feather name="shopping-cart" size={16} color={colors.cart} />
              <Text style={styles.cartTitle}>Carrinho ({cart.length})</Text>
            </View>
            {cart.map((it) => (
              <ListItemCard key={it.id} item={it} onChange={(p) => updateItem(it.id, p)} />
            ))}
          </View>
        ) : null}
      </ScrollView>

      {/* Floating add button */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Adicionar produto"
        onPress={() => setAdding((a) => !a)}
        style={[styles.fab, { bottom: footerH + 16 }]}
      >
        <Feather name={adding ? 'x' : 'plus'} size={26} color={colors.white} />
      </Pressable>

      {/* Totals + finish */}
      <View onLayout={(e) => setFooterH(e.nativeEvent.layout.height)} style={[styles.footer, { paddingBottom: 20 + insets.bottom }]}>
        <View style={styles.totals}>
          <View>
            <Text style={styles.totalLabel}>Lista</Text>
            <Text style={styles.totalValue}>{money(listTotal)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.totalLabel, { color: colors.cart }]}>Carrinho</Text>
            <Text style={[styles.totalValue, { color: colors.cart }]}>{money(cartTotal)}</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" onPress={openFinish} style={styles.finishBtn}>
          <Feather name="check" size={18} color={colors.white} />
          <Text style={styles.finishBtnText}>Finalizar Compra</Text>
        </Pressable>
      </View>

      <Toast message={toast} style={{ top: 120 + insets.top }} />

      {/* Store picker */}
      <BottomSheet visible={picker} onClose={() => setPicker(false)} contentStyle={{ paddingTop: 16 }}>
        <Text style={styles.sheetTitle}>Local da compra</Text>
        {[{ id: NO_LOCATION_ID, name: 'Nenhum' }, ...locations].map((l) => (
          <Pressable
            key={l.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: l.id === listLocationId }}
            onPress={() => pickLocation(l.id, l.name)}
            style={styles.sheetRow}
          >
            <Text style={styles.sheetRowText}>{l.name}</Text>
            {l.id === listLocationId ? <Feather name="check" size={18} color={colors.primary} /> : null}
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="link"
          onPress={() => {
            setPicker(false);
            router.push({ pathname: '/local', params: { id: loc?.id ?? locations[0]?.id } });
          }}
          style={styles.sheetRow}
        >
          <Text style={styles.sheetLink}>+ Cadastrar / editar local</Text>
        </Pressable>
      </BottomSheet>

      {/* Finish purchase */}
      <BottomSheet visible={finish} onClose={() => setFinish(false)} contentStyle={styles.finishSheet}>
        <Text style={styles.finishTitle}>Finalizar compra</Text>
        <Text style={styles.finishSub}>Como deseja dar entrada no estoque?</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setFinish(false);
            flash('Despensa atualizada: ' + cart.length + ' produto(s) somado(s) ao estoque.');
          }}
          style={[styles.sheetBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.sheetBtnText, { color: colors.white }]}>Adicionar itens marcados à despensa</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setFinish(false);
            flash('Abrindo o leitor do QR Code do cupom fiscal…');
          }}
          style={[styles.sheetBtn, styles.sheetBtnOutline]}
        >
          <Text style={[styles.sheetBtnText, { color: colors.primaryDark }]}>Ler cupom fiscal (QR Code)</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setFinish(false)} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Cancelar</Text>
        </Pressable>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  iconBtn: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },

  chipRow: { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  chipText: { color: colors.primaryDark, fontWeight: '600', fontSize: 13 },

  addRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 10 },
  addInput: {
    flex: 1,
    minWidth: 0,
    height: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    fontSize: 15,
    color: colors.text,
  },
  addBtn: { height: 46, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: colors.primary, justifyContent: 'center' },
  addBtnText: { color: colors.white, fontWeight: '700' },

  sectionTitle: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 6,
    fontSize: 12,
    fontWeight: '800',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cartSection: { marginTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  cartHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 14, paddingHorizontal: 16, paddingBottom: 6 },
  cartTitle: { fontSize: 12, fontWeight: '800', color: colors.cart, textTransform: 'uppercase', letterSpacing: 0.5 },

  fab: {
    position: 'absolute',
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },

  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totals: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 12, fontWeight: '600', color: colors.muted, textTransform: 'uppercase' },
  totalValue: { fontSize: 20, fontWeight: '800', color: colors.text },
  finishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.cart,
  },
  finishBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },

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

  finishSheet: { paddingTop: 20, paddingHorizontal: 16, gap: 10 },
  finishTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  finishSub: { fontSize: 14, color: colors.muted, marginBottom: 4 },
  sheetBtn: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  sheetBtnOutline: { borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.surface },
  sheetBtnText: { fontWeight: '700', fontSize: 15 },
  cancelBtn: { height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 15, color: colors.muted },
});
