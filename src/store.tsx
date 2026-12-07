import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { loadState, saveState } from './persist';
import { colors } from './theme';
import {
  INITIAL_LISTS,
  INITIAL_LOCATIONS,
  INITIAL_PANTRY,
  INITIAL_RECIPES,
  INITIAL_UNITS,
  NO_LOCATION_ID,
  type CategoryId,
  type ListItem,
  type Location,
  type PantryItem,
  type Recipe,
  type ShoppingList,
  type Unit,
} from './data';

type Store = {
  recipes: Recipe[];
  /** Adds a recipe and returns its new id. */
  addRecipe: (recipe: Omit<Recipe, 'id'>) => number;
  updateRecipe: (id: number, recipe: Omit<Recipe, 'id'>) => void;
  removeRecipe: (id: number) => void;
  /** Units of measure that products can use. */
  units: Unit[];
  addUnit: (unit: Omit<Unit, 'id'>) => void;
  /** Updates a unit; a changed abbreviation is also changed in every product using it. */
  updateUnit: (id: string, patch: Omit<Unit, 'id'>) => void;
  removeUnit: (id: string) => void;
  /** Products at home and how much of each is in stock. */
  pantry: PantryItem[];
  setPantryQty: (id: number, qty: number) => void;
  /** Adds a product and returns its new id. */
  addPantryItem: (item: Omit<PantryItem, 'id'>) => number;
  updatePantryItem: (id: number, patch: Partial<Omit<PantryItem, 'id'>>) => void;
  removePantryItem: (id: number) => void;
  locations: Location[];
  setLocation: (id: string, patch: { name?: string; order?: CategoryId[] }) => void;
  /** Creates a store (loja) and returns its id. */
  addLocation: (name: string, order: CategoryId[]) => string;
  /** Deletes a store; lists that used it fall back to no store. */
  removeLocation: (id: string) => void;
  /** All shopping lists, newest last. */
  lists: ShoppingList[];
  /**
   * Creates a list (or, with `template`, a Lista padrão) and returns its id. With `fromId`
   * it starts with a copy of that list's items, all unchecked; otherwise it starts empty.
   */
  addList: (name: string, locationId: string, opts?: { template?: boolean; fromId?: number }) => number;
  /** Renames a list or changes its store ('none' = default category order). */
  updateList: (id: number, patch: Partial<Pick<ShoppingList, 'name' | 'locationId'>>) => void;
  removeList: (id: number) => void;
  updateItem: (listId: number, id: number, patch: Partial<ListItem>) => void;
  removeItem: (listId: number, id: number) => void;
  /** Adds an item to a list; `extra` can set its category, unit and quantity. */
  addItem: (listId: number, name: string, extra?: Partial<Pick<ListItem, 'cat' | 'unit' | 'qty' | 'meta'>>) => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [locations, setLocations] = useState(INITIAL_LOCATIONS);
  const [lists, setLists] = useState(INITIAL_LISTS);
  const [pantry, setPantry] = useState(INITIAL_PANTRY);
  const [units, setUnits] = useState(INITIAL_UNITS);
  const [recipes, setRecipes] = useState(INITIAL_RECIPES);
  const [hydrated, setHydrated] = useState(false);

  // Load saved data once at startup; the sample data stays when nothing was saved yet.
  useEffect(() => {
    let alive = true;
    loadState().then((saved) => {
      if (!alive) return;
      if (saved?.units) setUnits(saved.units);
      if (saved?.recipes) setRecipes(saved.recipes);
      if (saved?.pantry) setPantry(saved.pantry);
      if (saved?.lists) setLists(saved.lists);
      if (saved?.locations) setLocations(saved.locations);
      setHydrated(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Save after every change, waiting a moment so fast taps on − / + write once.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(
      () => saveState({ recipes, units, pantry, lists, locations }),
      300,
    );
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [hydrated, recipes, units, pantry, lists, locations]);

  // Also save right away when the app goes to the background, so a change made just
  // before closing it isn't lost to the wait above.
  const latest = useRef({ recipes, units, pantry, lists, locations });
  latest.current = { recipes, units, pantry, lists, locations };
  useEffect(() => {
    if (!hydrated) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') saveState(latest.current);
    });
    return () => sub.remove();
  }, [hydrated]);

  const addRecipe = useCallback((recipe: Omit<Recipe, 'id'>) => {
    const id = Date.now();
    setRecipes((rs) => [...rs, { ...recipe, id }]);
    return id;
  }, []);

  const updateRecipe = useCallback((id: number, recipe: Omit<Recipe, 'id'>) => {
    setRecipes((rs) => rs.map((r) => (r.id === id ? { ...recipe, id } : r)));
  }, []);

  const removeRecipe = useCallback((id: number) => {
    setRecipes((rs) => rs.filter((r) => r.id !== id));
  }, []);

  const addUnit = useCallback((unit: Omit<Unit, 'id'>) => {
    setUnits((us) => [...us, { ...unit, id: String(Date.now()) }]);
  }, []);

  const updateUnit = useCallback((id: string, patch: Omit<Unit, 'id'>) => {
    const old = units.find((u) => u.id === id);
    setUnits((us) => us.map((u) => (u.id === id ? { ...u, ...patch } : u)));
    if (old && old.abbr !== patch.abbr) {
      setPantry((ps) => ps.map((p) => (p.unit === old.abbr ? { ...p, unit: patch.abbr } : p)));
    }
  }, [units]);

  const removeUnit = useCallback((id: string) => {
    setUnits((us) => us.filter((u) => u.id !== id));
  }, []);

  const setPantryQty = useCallback((id: number, qty: number) => {
    setPantry((ps) => ps.map((p) => (p.id === id ? { ...p, qty: Math.max(0, qty) } : p)));
  }, []);

  const addPantryItem = useCallback((item: Omit<PantryItem, 'id'>) => {
    const id = Date.now();
    setPantry((ps) => [...ps, { ...item, id }]);
    return id;
  }, []);

  const updatePantryItem = useCallback<Store['updatePantryItem']>((id, patch) => {
    setPantry((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const removePantryItem = useCallback((id: number) => {
    setPantry((ps) => ps.filter((p) => p.id !== id));
  }, []);

  const setLocation = useCallback<Store['setLocation']>((id, patch) => {
    setLocations((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const addLocation = useCallback<Store['addLocation']>((name, order) => {
    const id = 'loja-' + Date.now();
    setLocations((ls) => [...ls, { id, name, order }]);
    return id;
  }, []);

  const removeLocation = useCallback((id: string) => {
    setLocations((ls) => ls.filter((l) => l.id !== id));
    setLists((ls) => ls.map((l) => (l.locationId === id ? { ...l, locationId: NO_LOCATION_ID } : l)));
  }, []);

  const addList = useCallback<Store['addList']>((name, locationId, opts) => {
    const id = Date.now();
    setLists((ls) => {
      const source = opts?.fromId != null ? ls.find((l) => l.id === opts.fromId) : undefined;
      const items = (source?.items ?? []).map((it, i) => ({ ...it, id: id + i + 1, checked: false }));
      return [...ls, { id, name, locationId, items, ...(opts?.template ? { template: true } : null) }];
    });
    return id;
  }, []);

  const updateList = useCallback<Store['updateList']>((id, patch) => {
    setLists((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const removeList = useCallback((id: number) => {
    setLists((ls) => ls.filter((l) => l.id !== id));
  }, []);

  /** Applies `fn` to the items of one list. */
  const editItems = useCallback((listId: number, fn: (xs: ListItem[]) => ListItem[]) => {
    setLists((ls) => ls.map((l) => (l.id === listId ? { ...l, items: fn(l.items) } : l)));
  }, []);

  const updateItem = useCallback<Store['updateItem']>((listId, id, patch) => {
    editItems(listId, (xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  }, [editItems]);

  const removeItem = useCallback<Store['removeItem']>((listId, id) => {
    editItems(listId, (xs) => xs.filter((x) => x.id !== id));
  }, [editItems]);

  const addItem = useCallback<Store['addItem']>((listId, name, extra) => {
    editItems(listId, (xs) => [
      ...xs,
      {
        id: Date.now() + xs.length,
        name,
        meta: 'Item avulso',
        cat: null,
        qty: '1',
        unit: '',
        cents: null,
        checked: false,
        ...extra,
      },
    ]);
  }, [editItems]);

  const value = useMemo(
    () => ({
      recipes, addRecipe, updateRecipe, removeRecipe,
      units, addUnit, updateUnit, removeUnit,
      pantry, setPantryQty, addPantryItem, updatePantryItem, removePantryItem,
      locations, setLocation, addLocation, removeLocation,
      lists, addList, updateList, removeList, updateItem, removeItem, addItem,
    }),
    [
      recipes, addRecipe, updateRecipe, removeRecipe,
      units, addUnit, updateUnit, removeUnit,
      pantry, setPantryQty, addPantryItem, updatePantryItem, removePantryItem,
      locations, setLocation, addLocation, removeLocation,
      lists, addList, updateList, removeList, updateItem, removeItem, addItem,
    ],
  );

  if (!hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
