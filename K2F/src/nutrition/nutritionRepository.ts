import { saveFoodEntry, type FoodEntry, type FoodValues } from "../utils/nutrition";
import { targetsFromDraft, type NutritionPlan, type NutritionPlanDraft } from "./nutritionPlan";
import { foodKey, foodSnapshot } from "./recentFoods";

export type SavedFood = { food: FoodValues; favorite: boolean };
export type LibraryAction = "save" | "favorite" | "unfavorite" | "remove";
export type ClientNutrition = { plan: NutritionPlan; entries: FoodEntry[]; savedFoods: SavedFood[] };
export type NutritionState = Readonly<Record<string, ClientNutrition>>;

// One serving snapshot per food identity. Favorites is a view of this client’s library.
function changeLibrary(saved: SavedFood[], food: FoodValues, action: LibraryAction): SavedFood[] {
  const key = foodKey(food);
  const item = saved.find((row) => foodKey(row.food) === key);
  if (!item) return action === "save" || action === "favorite" ? [{ food: foodSnapshot(food), favorite: action === "favorite" }, ...saved] : saved;
  if (action === "remove") return saved.filter((row) => row !== item);
  if (action === "save") {
    const portion = food.catalogPortion, before = item.food.catalogPortion;
    if (!portion || (portion.quantity === before?.quantity && portion.unit === before.unit)) return saved;
    return saved.map(row => row === item ? { ...item, food: foodSnapshot(food) } : row);
  }
  if (item.favorite === (action === "favorite")) return saved;
  return saved.map((row) => row === item ? { ...row, favorite: action === "favorite" } : row);
}

// Shared, in-memory prototype adapter. Target updates and food edits are separate
// operations so a new goal can never rewrite the quantities a client logged.
export function createNutritionRepository(initial: NutritionState) {
  let state: NutritionState = JSON.parse(JSON.stringify(initial));
  const listeners = new Set<() => void>();
  function client(id: string) {
    const value = Object.hasOwn(state, id) ? state[id] : undefined;
    if (!value) throw new Error("This demo client's nutrition plan is unavailable.");
    return value;
  }
  function publish(id: string, next: ClientNutrition) {
    state = { ...state, [id]: next };
    listeners.forEach((listener) => listener());
  }
  return {
    getState: () => state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    savePlan(id: string, draft: NutritionPlanDraft, expectedRevision: number) {
      const current = client(id);
      if (current.plan.revision !== expectedRevision) throw new Error("This plan changed. Close and reopen the editor before saving again.");
      const targets = targetsFromDraft(draft);
      publish(id, { ...current, plan: { targets, tip: draft.tip.trim(), revision: current.plan.revision + 1 } });
    },
    removeEntry(id: string, entryId: string) {
      const current = client(id);
      const entries = current.entries.filter(entry => entry.id !== entryId);
      if (entries.length !== current.entries.length) publish(id, { ...current, entries });
    },
    saveEntry(id: string, food: FoodEntry, editing = false, saveToLibrary = false) {
      const current = client(id);
      const entries = saveFoodEntry(current.entries, food, editing);
      const savedFoods = saveToLibrary ? changeLibrary(current.savedFoods, food, "save") : current.savedFoods;
      if (entries !== current.entries || savedFoods !== current.savedFoods) publish(id, { ...current, entries, savedFoods });
    },
    changeSavedFood(id: string, food: FoodValues, action: LibraryAction) {
      const current = client(id);
      const savedFoods = changeLibrary(current.savedFoods, food, action);
      if (savedFoods !== current.savedFoods) publish(id, { ...current, savedFoods });
    },
  };
}
