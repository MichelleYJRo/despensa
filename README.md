# Despensa

Expo (React Native) app for the pantry and shopping-list screens in the "App Despensa" design.

## Screens (`app/`, Expo Router)

| Route    | Screen                                  |
| -------- | --------------------------------------- |
| `/`      | Início: search, pantry summary, shortcuts |
| `/menu`  | Side menu (transparent modal)           |
| `/despensa` | Despensa: products and stock, search and status filters (`?q=`, `?filtro=out\|low\|ok`) |
| `/produto` | Produto: new product, or edit/delete one with `?id=` |
| `/receitas` | Receitas: list, search, how many ingredients are at home |
| `/receita` | Receita (`?id=`): photo, link, ingredients with stock check, steps; adds what's missing to the list |
| `/receita-editar` | New recipe, or edit/delete one with `?id=`; ingredients can be linked to pantry products |
| `/unidades` | Unidades de medida: list of units |
| `/unidade` | Unidade: new unit, or edit/delete one with `?id=` |
| `/listas` | Listas de Compras: shopping lists and Listas padrão (templates), create / rename / delete; `?secao=padrao` jumps to the templates |
| `/lista?id=` | One shopping list in shopping mode, or a Lista padrão in edit mode |
| `/lojas` | Lojas: all stores, register new ones     |
| `/loja?id=` | Nova / Editar loja: name, aisle order (drag ☰), delete |

Shared code is in `src/`: `theme.ts` (design colors), `data.ts` (categories, stores, sample data, pt-BR formatting), `store.tsx` (app state) and `components/`.

Changing a store's aisle order in **Editar loja** and tapping **Salvar** re-sorts the categories in **Lista** for that store.

## Running

Requires Node.js 20 or newer.

```powershell
npm install
npx expo install --fix
npx expo start
```

Then press `w` for the web preview, or scan the QR code with Expo Go on your phone.
