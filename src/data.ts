export type CategoryId =
  | 'hort' | 'pad' | 'carn' | 'frio' | 'lat' | 'gra' | 'mass' | 'enl' | 'temp'
  | 'mat' | 'doce' | 'beb' | 'cong' | 'lim' | 'hig' | 'pet' | 'out';

/** All categories, in the default order used when no store is selected. */
export const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: 'hort', name: 'Hortifrúti' },
  { id: 'pad', name: 'Padaria' },
  { id: 'carn', name: 'Carnes e Aves' },
  { id: 'frio', name: 'Frios' },
  { id: 'lat', name: 'Laticínios' },
  { id: 'gra', name: 'Grãos e Cereais' },
  { id: 'mass', name: 'Massas' },
  { id: 'enl', name: 'Enlatados e Conservas' },
  { id: 'temp', name: 'Temperos e Molhos' },
  { id: 'mat', name: 'Matinais' },
  { id: 'doce', name: 'Doces e Snacks' },
  { id: 'beb', name: 'Bebidas' },
  { id: 'cong', name: 'Congelados' },
  { id: 'lim', name: 'Limpeza' },
  { id: 'hig', name: 'Higiene' },
  { id: 'pet', name: 'Pet' },
  { id: 'out', name: 'Outros' },
];

export const categoryName = (id: CategoryId) =>
  CATEGORIES.find((c) => c.id === id)?.name ?? id;

export type Location = {
  id: string;
  name: string;
  /** Aisle order. Categories missing here fall back to the default order, after these. */
  order: CategoryId[];
};

export const NO_LOCATION_ID = 'none';

export const INITIAL_LOCATIONS: Location[] = [
  {
    id: 'bairro',
    name: 'Mercado do Bairro',
    order: ['lim', 'hig', 'gra', 'lat', 'hort', 'pad', 'carn', 'frio', 'mass', 'enl', 'temp', 'mat', 'doce', 'beb', 'cong', 'pet', 'out'],
  },
  { id: 'atac', name: 'Atacadão', order: ['hort', 'lat', 'gra', 'pad', 'lim', 'hig'] },
];

/** Full aisle order for a location: its own order, then any remaining categories by default. */
export function fullOrder(loc: Location | undefined): CategoryId[] {
  const own = loc?.order ?? [];
  return [...own, ...CATEGORIES.map((c) => c.id).filter((id) => !own.includes(id))];
}

export type ListItem = {
  id: number;
  name: string;
  meta: string;
  cat: CategoryId | null;
  /** Quantity as typed, Brazilian decimal comma (e.g. "1,5"). */
  qty: string;
  unit: string;
  /** Unit price in cents, null when not filled in. */
  cents: number | null;
  checked: boolean;
};

export const INITIAL_ITEMS: ListItem[] = [
  { id: 1, name: 'Arroz', meta: 'Tio João · pct', cat: 'gra', qty: '2', unit: 'pct', cents: 2490, checked: false },
  { id: 2, name: 'Feijão carioca', meta: 'pct', cat: 'gra', qty: '2', unit: 'pct', cents: 849, checked: false },
  { id: 3, name: 'Leite integral', meta: 'l', cat: 'lat', qty: '6', unit: 'l', cents: 479, checked: false },
  { id: 4, name: 'Banana prata', meta: 'kg', cat: 'hort', qty: '1,5', unit: 'kg', cents: 699, checked: false },
  { id: 5, name: 'Pão de queijo da feira', meta: 'Item avulso', cat: 'pad', qty: '1', unit: '', cents: null, checked: false },
  { id: 6, name: 'Detergente', meta: 'Ypê · un', cat: 'lim', qty: '2', unit: 'un', cents: 259, checked: true },
];

/** A shopping list: its items and the store whose aisle order it follows. */
export type ShoppingList = {
  id: number;
  name: string;
  /** Location id, or NO_LOCATION_ID for the default category order. */
  locationId: string;
  items: ListItem[];
  /** A "Lista padrão": a model that new lists can be started from; it is never shopped directly. */
  template?: boolean;
};

export const INITIAL_LISTS: ShoppingList[] = [
  { id: 1, name: 'Compra do mês', locationId: 'bairro', items: INITIAL_ITEMS },
  {
    id: 2,
    name: 'Feira semanal',
    locationId: 'none',
    template: true,
    items: [
      { id: 21, name: 'Banana prata', meta: 'kg', cat: 'hort', qty: '1', unit: 'kg', cents: null, checked: false },
      { id: 22, name: 'Tomate', meta: 'kg', cat: 'hort', qty: '1', unit: 'kg', cents: null, checked: false },
      { id: 23, name: 'Alface', meta: 'un', cat: 'hort', qty: '1', unit: 'un', cents: null, checked: false },
    ],
  },
];

/** Price of one list row (quantity × unit price), in cents; 0 when there's no price. */
export const itemSubtotal = (it: ListItem) => (it.cents == null ? 0 : Math.round(parseQty(it.qty) * it.cents));

export type PantryItem = {
  id: number;
  name: string;
  /** Brand or note; empty when none. */
  brand: string;
  cat: CategoryId;
  /** Amount in stock. */
  qty: number;
  /** Minimum stock; below this the product is "Estoque baixo". */
  min: number;
  unit: string;
};

/** A unit of measure. Products refer to it by `abbr`. */
export type Unit = {
  id: string;
  /** Full name, e.g. "Quilo". */
  name: string;
  /** Short form shown next to amounts, e.g. "kg". */
  abbr: string;
  /** How much the − / + buttons change an amount in this unit. */
  step: number;
};

export const INITIAL_UNITS: Unit[] = [
  { id: 'un', name: 'Unidade', abbr: 'un', step: 1 },
  { id: 'pct', name: 'Pacote', abbr: 'pct', step: 1 },
  { id: 'cx', name: 'Caixa', abbr: 'cx', step: 1 },
  { id: 'kg', name: 'Quilo', abbr: 'kg', step: 0.5 },
  { id: 'g', name: 'Grama', abbr: 'g', step: 100 },
  { id: 'l', name: 'Litro', abbr: 'l', step: 0.5 },
  { id: 'ml', name: 'Mililitro', abbr: 'ml', step: 100 },
];

export type StockLevel = 'out' | 'low' | 'ok';

export const stockLevel = (p: PantryItem): StockLevel => (p.qty <= 0 ? 'out' : p.qty < p.min ? 'low' : 'ok');

export const INITIAL_PANTRY: PantryItem[] = [
  { id: 1, name: 'Feijão carioca', brand: 'Kicaldo', cat: 'gra', qty: 0, min: 1, unit: 'pct' },
  { id: 2, name: 'Banana prata', brand: '', cat: 'hort', qty: 0, min: 1, unit: 'kg' },
  { id: 3, name: 'Arroz', brand: 'Tio João', cat: 'gra', qty: 1, min: 2, unit: 'pct' },
  { id: 4, name: 'Leite integral', brand: 'Italac', cat: 'lat', qty: 3, min: 6, unit: 'l' },
  { id: 5, name: 'Café torrado e moído', brand: 'Pilão', cat: 'mat', qty: 2, min: 1, unit: 'pct' },
  { id: 6, name: 'Detergente', brand: 'Ypê', cat: 'lim', qty: 4, min: 2, unit: 'un' },
];

// ---- recipes ----

export type Ingredient = {
  id: string;
  /** Linked pantry product, or null for a free-text ingredient. */
  productId: number | null;
  /** Shown name. For linked ones it's kept as a fallback if the product is deleted. */
  name: string;
  /** Amount needed, or null when not given ("a gosto"). */
  qty: number | null;
  /** Unit. For linked ingredients this is the product's unit. */
  unit: string;
};

export type Recipe = {
  id: number;
  name: string;
  /** Local image URI (file:// on the phone, data: on the web), or null. */
  photo: string | null;
  /** Link to the original recipe, or empty. */
  link: string;
  ingredients: Ingredient[];
  /** Preparation steps, one per line. */
  steps: string;
};

export const INITIAL_RECIPES: Recipe[] = [
  {
    id: 1,
    name: 'Panqueca de banana',
    photo: null,
    link: '',
    ingredients: [
      { id: 'i1', productId: 2, name: 'Banana prata', qty: 0.3, unit: 'kg' },
      { id: 'i2', productId: 4, name: 'Leite integral', qty: 0.5, unit: 'l' },
      { id: 'i3', productId: null, name: 'Ovos', qty: 2, unit: 'un' },
      { id: 'i4', productId: null, name: 'Farinha de trigo', qty: 1, unit: 'xícara' },
    ],
    steps:
      'Amasse as bananas com um garfo.\nBata os ovos e misture com o leite e as bananas.\nAcrescente a farinha aos poucos até ficar uma massa lisa.\nAqueça uma frigideira untada e doure as panquecas dos dois lados.',
  },
];

export type IngredientStatus =
  | { kind: 'free' }
  | { kind: 'ok'; have: number }
  | { kind: 'short'; have: number; missing: number }
  | { kind: 'out' };

/** Whether the pantry has enough of a linked ingredient. */
export function ingredientStatus(ing: Ingredient, pantry: PantryItem[]): IngredientStatus {
  const p = ing.productId != null ? pantry.find((x) => x.id === ing.productId) : undefined;
  if (!p) return { kind: 'free' };
  if (p.qty <= 0) return { kind: 'out' };
  if (ing.qty != null && p.qty < ing.qty) return { kind: 'short', have: p.qty, missing: ing.qty - p.qty };
  return { kind: 'ok', have: p.qty };
}

// ---- formatting helpers (pt-BR) ----

export const parseQty = (s: string) => {
  const n = parseFloat(String(s).replace(',', '.'));
  return isNaN(n) ? 0 : n;
};

export const isFractionalUnit = (u: string) => u === 'kg' || u === 'l';

/** Amount in pt-BR: whole numbers without decimals, others with a comma (1,5). */
export const formatQty = (n: number, _unit?: string) => String(Number(n.toFixed(3))).replace('.', ',');

export function money(cents: number) {
  const [int, dec] = (cents / 100).toFixed(2).split('.');
  return 'R$ ' + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
}

export const priceText = (cents: number | null) =>
  cents == null ? '' : (cents / 100).toFixed(2).replace('.', ',');
