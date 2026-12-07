import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatQty } from '../data';
import { useStore } from '../store';
import { colors, radius } from '../theme';

type Props = {
  value: number;
  unit: string;
  onChange: (value: number) => void;
  /** Used in the buttons' and field's accessibility labels, e.g. "estoque de Arroz". */
  label: string;
  size?: 'md' | 'lg';
};

/** − [amount unit] + control. The amount can also be typed (comma as decimal mark). */
export function QtyStepper({ value, unit, onChange, label, size = 'md' }: Props) {
  const [text, setText] = useState<string | null>(null); // non-null while typing
  const { units } = useStore();
  const step = units.find((u) => u.abbr === unit)?.step ?? 1;
  const h = size === 'lg' ? 46 : 38;

  const commit = () => {
    if (text == null) return;
    const n = parseFloat(text.replace(',', '.'));
    if (!isNaN(n)) onChange(Math.max(0, n));
    setText(null);
  };

  return (
    <View style={[styles.box, { height: h + 2 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Diminuir ${label}`}
        disabled={value <= 0}
        onPress={() => onChange(Math.max(0, value - step))}
        style={[styles.btn, { height: h, width: size === 'lg' ? 46 : 36 }, value <= 0 && { opacity: 0.35 }]}
      >
        <Feather name="minus" size={16} color={colors.primaryDark} />
      </Pressable>
      <View style={[styles.mid, { height: h, minWidth: size === 'lg' ? 88 : 56 }]}>
        <TextInput
          value={text ?? formatQty(value, unit)}
          onChangeText={(t) => setText(t.replace(/[^0-9,]/g, ''))}
          onBlur={commit}
          onSubmitEditing={commit}
          keyboardType="decimal-pad"
          accessibilityLabel={`Quantidade: ${label}`}
          style={[styles.input, { height: h, width: size === 'lg' ? 52 : 32, fontSize: size === 'lg' ? 17 : 15 }]}
        />
        <Text style={styles.unit}>{unit}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Aumentar ${label}`}
        onPress={() => onChange(value + step)}
        style={[styles.btn, { height: h, width: size === 'lg' ? 46 : 36 }]}
      >
        <Feather name="plus" size={16} color={colors.primaryDark} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  btn: { alignItems: 'center', justifyContent: 'center' },
  mid: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  input: { padding: 0, textAlign: 'center', fontWeight: '700', color: colors.text },
  unit: { fontSize: 11, color: colors.muted },
});
