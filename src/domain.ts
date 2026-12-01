export const units = ['g', 'kg', 'ml', 'cl', 'l', 'pièce', 'c. à café', 'c. à soupe', 'pincée'] as const;
export type Unit = typeof units[number];

export type Ingredient = { name: string; quantity: number; unit: Unit };
export type RecipeDraft = { title: string; servings: number; ingredients: Ingredient[]; steps: string[] };
export type Recipe = RecipeDraft & { id: string };
export type StockItem = Ingredient & { id: string };
export type Meal = { id: string; date: string; slot: 'Midi' | 'Soir'; recipeId: string; servings: number };
export type Drive = { name: string; url: string };
export type Kitchen = { recipes: Recipe[]; stock: StockItem[]; meals: Meal[]; drive: Drive };
export type ShoppingLine = Ingredient & { key: string; needed: number; onHand: number };

export const emptyKitchen: Kitchen = {
  recipes: [],
  stock: [],
  meals: [],
  drive: { name: '', url: '' },
};

const scale: Record<Unit, [Unit, number]> = {
  g: ['g', 1], kg: ['g', 1000],
  ml: ['ml', 1], cl: ['ml', 10], l: ['ml', 1000],
  pièce: ['pièce', 1],
  'c. à café': ['c. à café', 1],
  'c. à soupe': ['c. à soupe', 1],
  pincée: ['pincée', 1],
};

export function id() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function scaledIngredients(recipe: RecipeDraft, servings: number) {
  return recipe.ingredients.map(item => ({
    ...item,
    quantity: item.quantity * servings / recipe.servings,
  }));
}

function normalized(item: Ingredient) {
  const [unit, factor] = scale[item.unit];
  const name = item.name.trim().replace(/\s+/gu, ' ');
  const key = name.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu, '') + '|' + unit;
  return { name, key, unit, quantity: item.quantity * factor };
}

export function shoppingList(meals: Meal[], recipes: Recipe[], stock: StockItem[]): ShoppingLine[] {
  const onHand = new Map<string, number>();
  const needs = new Map<string, ReturnType<typeof normalized>>();
  const byId = new Map(recipes.map(recipe => [recipe.id, recipe]));

  for (const item of stock.map(normalized)) {
    onHand.set(item.key, (onHand.get(item.key) ?? 0) + item.quantity);
  }
  for (const meal of meals) {
    const recipe = byId.get(meal.recipeId);
    if (!recipe) continue;

    for (const ingredient of scaledIngredients(recipe, meal.servings)) {
      const item = normalized(ingredient);
      const prior = needs.get(item.key);
      if (prior) prior.quantity += item.quantity;
      else needs.set(item.key, item);
    }
  }

  return [...needs.values()].map(item => {
    const available = onHand.get(item.key) ?? 0;
    const missing = item.quantity - available;
    const quantity = missing <= 8 * Number.EPSILON * Math.max(item.quantity, available) ? 0 : missing;
    return { ...item, needed: item.quantity, onHand: available, quantity };
  }).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });
export const formatNumber = (value: number) => value > 0 && value < 0.001 ? value.toPrecision(3).replace('.', ',') : numberFormat.format(value);

export function dateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function weekDates(offset = 0, today = new Date()) {
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7 + offset * 7);
  return Array.from({ length: 7 }, (_, index) =>
    new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index),
  );
}

export function driveUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || !/^fd\d+-courses\.leclercdrive\.fr$/i.test(url.hostname)
        || url.username || url.password || url.port) return null;
    const shop = /^\/(magasin-(\d{6})-\2(?:-[^/]+)?)(?:\/|$)/i.exec(url.pathname);
    if (!shop) return null;
    return { url: `${url.origin}/${shop[1]}/`, origin: url.origin, id: shop[2] };
  } catch {
    return null;
  }
}

export function validDraft(value: unknown): value is RecipeDraft {
  if (!value || typeof value !== 'object') return false;
  const draft = value as RecipeDraft;
  return typeof draft.title === 'string' && Boolean(draft.title.trim())
    && Number.isInteger(draft.servings) && draft.servings >= 1 && draft.servings <= 99
    && Array.isArray(draft.ingredients) && draft.ingredients.length > 0
    && draft.ingredients.every(item => item && typeof item.name === 'string' && item.name.trim()
      && Number.isFinite(item.quantity) && item.quantity > 0 && item.quantity <= 1e9 && units.includes(item.unit))
    && Array.isArray(draft.steps) && draft.steps.every(step => typeof step === 'string');
}
