import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatQty, isFractionalUnit, money, parseQty, priceText, type ListItem } from '../data';
import { colors, radius } from '../theme';

type Props = {
  item: ListItem;
  onChange: (patch: Partial<ListItem>) => void;
  onRemove?: () => void;
  /** False hides the checkbox (Listas padrão are never shopped). */
  checkable?: boolean;
};

/**
 * One shopping-list row: checkbox, name, unit price, quantity stepper and subtotal.
 * Checked items render in the blue "Carrinho" style.
 */
export function ListItemCard({ item, onChange, onRemove, checkable = true }: Props) {
  const inCart = checkable && item.checked;
  const qty = parseQty(item.qty);
  const subtotal = item.cents == null ? null : Math.round(qty * item.cents);
  const step = isFractionalUnit(item.unit) ? 0.1 : 1;
  const fieldBorder = inCart ? colors.cartBorder : colors.border;

  return (
    <View
      style={[
        styles.card,
        inCart && { backgroundColor: colors.cartSoft, borderColor: colors.cartBorder },
      ]}
    >
      <View style={styles.top}>
        {checkable ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: inCart }}
          accessibilityLabel={`${inCart ? 'Desmarcar' : 'Marcar'} ${item.name}`}
          onPress={() => onChange({ checked: !inCart })}
          hitSlop={8}
          style={styles.check}
        >
          {inCart ? (
            <View style={styles.checkOn}>
              <Feather name="check" size={16} color={colors.white} />
            </View>
          ) : (
            <View style={styles.checkOff} />
          )}
        </Pressable>
        ) : null}
        <View style={styles.titleBox}>
          <Text style={[styles.name, inCart && styles.nameDone]}>{item.name}</Text>
          <Text style={styles.meta}>{item.meta}</Text>
        </View>
        {!inCart && onRemove ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Remover ${item.name}`} onPress={onRemove} hitSlop={8} style={styles.remove}>
            <Feather name="trash-2" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.bottom, !checkable && { paddingLeft: 0 }]}>
        <View style={[styles.price, { borderColor: fieldBorder }]}>
          <Text style={styles.currency}>R$</Text>
          <TextInput
            value={priceText(item.cents)}
            onChangeText={(t) => {
              const digits = t.replace(/\D/g, '').slice(0, 7);
              onChange({ cents: digits ? parseInt(digits, 10) : null });
            }}
            keyboardType="number-pad"
            placeholder="0,00"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel={`Preço unitário de ${item.name}`}
            style={styles.priceInput}
          />
        </View>

        <View style={[styles.stepper, { borderColor: fieldBorder }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Diminuir quantidade"
            onPress={() => onChange({ qty: formatQty(Math.max(0, qty - step), item.unit) })}
            style={styles.stepBtn}
          >
            <Feather name="minus" size={16} color={colors.primaryDark} />
          </Pressable>
          <View style={[styles.qtyBox, { borderColor: fieldBorder }]}>
            <TextInput
              value={item.qty}
              onChangeText={(t) => onChange({ qty: t.replace(/[^0-9,]/g, '') })}
              keyboardType="decimal-pad"
              accessibilityLabel={`Quantidade de ${item.name}`}
              style={styles.qtyInput}
            />
            {item.unit ? <Text style={styles.unit}>{item.unit}</Text> : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Aumentar quantidade"
            onPress={() => onChange({ qty: formatQty(qty + step, item.unit) })}
            style={styles.stepBtn}
          >
            <Feather name="plus" size={16} color={colors.primaryDark} />
          </Pressable>
        </View>

        <Text style={[styles.subtotal, inCart && { color: colors.cart }]}>
          {subtotal == null ? '—' : money(subtotal)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 12,
    marginBottom: 8,
    padding: 12,
    gap: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  check: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  checkOff: { width: 21, height: 21, borderRadius: 4, borderWidth: 2, borderColor: colors.muted },
  checkOn: {
    width: 21,
    height: 21,
    borderRadius: 4,
    backgroundColor: colors.cart,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBox: { flex: 1, minWidth: 0 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  nameDone: { color: colors.muted, textDecorationLine: 'line-through' },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  remove: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', marginTop: -3 },

  bottom: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 34 },
  price: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 92,
    height: 36,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  currency: { fontSize: 13, color: colors.muted, marginRight: 4 },
  priceInput: { flex: 1, minWidth: 0, padding: 0, fontSize: 14, fontWeight: '600', color: colors.text },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    borderWidth: 1,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  stepBtn: { width: 32, height: 34, alignItems: 'center', justifyContent: 'center' },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    height: 34,
    paddingHorizontal: 4,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  qtyInput: {
    width: 30,
    height: 34,
    padding: 0,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  unit: { fontSize: 11, color: colors.muted },
  subtotal: { flex: 1, textAlign: 'right', fontSize: 14, fontWeight: '700', color: colors.text },
});
