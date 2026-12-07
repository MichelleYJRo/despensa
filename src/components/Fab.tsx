import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme';

type Props = {
  /** Accessible name, e.g. "Cadastrar produto". */
  label: string;
  onPress: () => void;
  /** Distance from the bottom of the screen. */
  bottom: number;
  icon?: ComponentProps<typeof Feather>['name'];
};

/** Round green floating action button in the bottom-right corner. */
export function Fab({ label, onPress, bottom, icon = 'plus' }: Props) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.fab, { bottom }]}>
      <Feather name={icon} size={26} color={colors.white} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
});
