import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ListItem, Location, PantryItem, Recipe, ShoppingList, Unit } from './data';

/** Everything the app keeps between launches. */
export type SavedState = {
  recipes: Recipe[];
  units: Unit[];
  pantry: PantryItem[];
  lists: ShoppingList[];
  locations: Location[];
};

// Bump the version when SavedState changes shape in a way old data can't be read as.
const KEY = 'despensa:state:v1';

const isArray = (v: unknown): v is unknown[] => Array.isArray(v);

const isList = (v: unknown): v is ShoppingList =>
  !!v && typeof v === 'object' && typeof (v as ShoppingList).name === 'string' && isArray((v as ShoppingList).items);

/** Reads the saved state. Returns null when there is none or it can't be used. */
export async function loadState(): Promise<Partial<SavedState> | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Record<string, unknown>;
    // Keep only the parts that look right, so one bad field doesn't lose the rest.
    const out: Partial<SavedState> = {};
    if (isArray(data.units) && data.units.length > 0) out.units = data.units as Unit[];
    if (isArray(data.recipes)) out.recipes = data.recipes as Recipe[];
    if (isArray(data.pantry)) out.pantry = data.pantry as PantryItem[];
    if (isArray(data.locations)) out.locations = data.locations as Location[];
    if (isArray(data.lists)) {
      out.lists = data.lists.filter(isList);
    } else if (isArray(data.items)) {
      // Older versions had a single list: keep it as the first of the new lists.
      out.lists = [
        {
          id: 1,
          name: 'Compra do mês',
          locationId: typeof data.listLocationId === 'string' ? data.listLocationId : 'none',
          items: data.items as ListItem[],
        },
      ];
    }
    return out;
  } catch (e) {
    console.warn('Não foi possível ler os dados salvos', e);
    return null;
  }
}

export async function saveState(state: SavedState) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Não foi possível salvar os dados', e);
  }
}
