import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { Toast, useToast } from '../src/components/Toast';
import { categoryName, fullOrder, type CategoryId } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

const ROW_H = 54;
const GAP = 6;
const PITCH = ROW_H + GAP;

export default function LocalScreen() {
  const insets = useSafeAreaInsets();
  const { id: paramId } = useLocalSearchParams<{ id?: string }>();
  const { locations, setLocation } = useStore();
  const loc = locations.find((l) => l.id === paramId) ?? locations[0];

  const [name, setName] = useState(loc?.name ?? '');
  const [order, setOrder] = useState<CategoryId[]>(() => fullOrder(loc));
  const [dragging, setDragging] = useState<CategoryId | null>(null);
  const [toast, flash] = useToast(2200);
  const drag = useRef({ start: 0, current: 0 });

  const startDrag = (id: CategoryId) => {
    const i = order.indexOf(id);
    drag.current = { start: i, current: i };
    setDragging(id);
  };

  const moveDrag = (dy: number) => {
    const to = Math.max(0, Math.min(order.length - 1, drag.current.start + Math.round(dy / PITCH)));
    const from = drag.current.current;
    if (to === from) return;
    const next = order.slice();
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    drag.current.current = to;
    setOrder(next);
  };

  const save = () => {
    if (!loc) return;
    setLocation(loc.id, { name: name.trim() || loc.name, order });
    flash('Ordem salva para ' + (name.trim() || loc.name));
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar
        title="Editar local"
        backTo="/listas"
        right={
          <Pressable accessibilityRole="button" onPress={save} style={styles.saveBtn}>
            <Text style={styles.saveText}>Salvar</Text>
          </Pressable>
        }
      />

      <ScrollView scrollEnabled={dragging === null} contentContainerStyle={[styles.content, { paddingBottom: 40 + insets.bottom }]}>
        <Text style={styles.label}>Nome do local</Text>
        <TextInput value={name} onChangeText={setName} accessibilityLabel="Nome do local" style={styles.input} />

        <Text style={[styles.label, { marginTop: 22 }]}>Ordem dos corredores</Text>
        <Text style={styles.help}>
          Arraste pelo ícone à direita na ordem em que você percorre este mercado. As listas deste local seguem essa ordem
          automaticamente.
        </Text>

        <View style={{ gap: GAP }}>
          {order.map((id, i) => {
            const active = dragging === id;
            return (
              <View key={id} style={[styles.row, active && styles.rowActive]}>
                <Text style={styles.pos}>{i + 1}</Text>
                <Text style={styles.catName}>{categoryName(id)}</Text>
                <DragHandle
                  label={`Arrastar ${categoryName(id)}`}
                  onStart={() => startDrag(id)}
                  onMove={moveDrag}
                  onEnd={() => setDragging(null)}
                />
              </View>
            );
          })}
        </View>
      </ScrollView>

      <Toast message={toast} style={{ bottom: 24 + insets.bottom }} />
    </SafeAreaView>
  );
}

type HandleProps = { label: string; onStart: () => void; onMove: (dy: number) => void; onEnd: () => void };

/** The ☰ grip on each row. Dragging it vertically moves the row. */
function DragHandle(props: HandleProps) {
  const cb = useRef(props);
  cb.current = props;

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => cb.current.onStart(),
      onPanResponderMove: (_, g) => cb.current.onMove(g.dy),
      onPanResponderRelease: () => cb.current.onEnd(),
      onPanResponderTerminate: () => cb.current.onEnd(),
    }),
  ).current;

  return (
    <View
      {...responder.panHandlers}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={props.label}
      style={styles.handle}
    >
      <Feather name="menu" size={24} color={colors.muted} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  saveBtn: { height: TOUCH, paddingHorizontal: 12, justifyContent: 'center' },
  saveText: { color: colors.primaryDark, fontWeight: '700', fontSize: 16 },

  content: { padding: 16 },
  label: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginBottom: 6 },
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
  help: { marginBottom: 12, fontSize: 13, lineHeight: 18, color: colors.muted },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: ROW_H,
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowActive: {
    borderWidth: 2,
    borderColor: colors.primary,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    zIndex: 1,
  },
  pos: { width: 22, textAlign: 'center', fontWeight: '800', color: colors.primary },
  catName: { flex: 1, fontSize: 15, color: colors.text },
  handle: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
});
