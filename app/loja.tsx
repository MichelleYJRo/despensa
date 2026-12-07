import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBar } from '../src/components/AppBar';
import { BottomSheet } from '../src/components/BottomSheet';
import { Toast, useToast } from '../src/components/Toast';
import { categoryName, fullOrder, type CategoryId } from '../src/data';
import { useStore } from '../src/store';
import { colors, radius, TOUCH } from '../src/theme';

const ROW_H = 54;
const GAP = 6;
const PITCH = ROW_H + GAP;

/** Edit a store (loja) and its aisle order; without `id` it registers a new one. */
export default function LojaScreen() {
  const insets = useSafeAreaInsets();
  const { id: paramId } = useLocalSearchParams<{ id?: string }>();
  const { locations, setLocation, addLocation, removeLocation, lists } = useStore();
  const loc = paramId ? locations.find((l) => l.id === paramId) : undefined;
  const isNew = !loc;

  const [name, setName] = useState(loc?.name ?? '');
  const [order, setOrder] = useState<CategoryId[]>(() => fullOrder(loc));
  const [dragging, setDragging] = useState<CategoryId | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toast, flash] = useToast(2200);
  const drag = useRef({ start: 0, current: 0 });
  const usedBy = loc ? lists.filter((l) => l.locationId === loc.id).length : 0;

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
    const n = name.trim();
    if (!n) return flash('Dê um nome para a loja.');
    const taken = locations.some((l) => l.id !== loc?.id && l.name.trim().toLowerCase() === n.toLowerCase());
    if (taken) return flash(`Já existe uma loja chamada “${n}”.`);
    if (loc) {
      setLocation(loc.id, { name: n, order });
      flash('Loja salva: ' + n);
    } else {
      addLocation(n, order);
      leave();
    }
  };

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/lojas'));

  const remove = () => {
    if (!loc) return;
    setConfirmDelete(false);
    leave();
    removeLocation(loc.id);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AppBar
        title={isNew ? 'Nova loja' : 'Editar loja'}
        backTo="/lojas"
        right={
          <Pressable accessibilityRole="button" onPress={save} style={styles.saveBtn}>
            <Text style={styles.saveText}>Salvar</Text>
          </Pressable>
        }
      />

      <ScrollView scrollEnabled={dragging === null} contentContainerStyle={[styles.content, { paddingBottom: 40 + insets.bottom }]}>
        <Text style={styles.label}>Nome da loja</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Ex.: Supermercado Central"
          placeholderTextColor={colors.placeholder}
          accessibilityLabel="Nome da loja"
          autoFocus={isNew}
          style={styles.input}
        />

        <Text style={[styles.label, { marginTop: 22 }]}>Ordem dos corredores</Text>
        <Text style={styles.help}>
          Arraste pelo ícone à direita na ordem em que você percorre esta loja. As listas desta loja seguem essa ordem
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

        {loc ? (
          <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(true)} style={styles.deleteBtn}>
            <Feather name="trash-2" size={18} color={colors.danger} />
            <Text style={styles.deleteText}>Excluir loja</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <Toast message={toast} style={{ bottom: 24 + insets.bottom }} />

      <BottomSheet visible={confirmDelete} onClose={() => setConfirmDelete(false)} contentStyle={styles.sheet}>
        <Text style={styles.sheetTitle}>Excluir “{loc?.name}”?</Text>
        <Text style={styles.sheetSub}>
          {usedBy === 0
            ? 'Nenhuma lista usa esta loja.'
            : `${usedBy === 1 ? '1 lista usa' : `${usedBy} listas usam`} esta loja e ${usedBy === 1 ? 'ficará' : 'ficarão'} sem loja definida.`}{' '}
          Isso não pode ser desfeito.
        </Text>
        <Pressable accessibilityRole="button" onPress={remove} style={styles.sheetDanger}>
          <Text style={styles.sheetDangerText}>Excluir loja</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(false)} style={styles.sheetCancel}>
          <Text style={styles.sheetCancelText}>Cancelar</Text>
        </Pressable>
      </BottomSheet>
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

  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    marginTop: 28,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
  },
  deleteText: { fontSize: 15, fontWeight: '700', color: colors.dangerText },

  sheet: { paddingTop: 20, paddingHorizontal: 16, gap: 8 },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  sheetSub: { fontSize: 14, lineHeight: 20, color: colors.muted, marginBottom: 6 },
  sheetDanger: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.danger },
  sheetDangerText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  sheetCancel: { height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  sheetCancelText: { fontSize: 15, color: colors.muted },
});
