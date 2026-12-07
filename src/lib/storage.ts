import type { KaloState } from "@/types/kalo";
import { createInitialState } from "./nutrition";

const STORAGE_KEY = "kalo_app_state_v1";

export function loadKaloState(): KaloState {
  if (typeof window === "undefined") {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialState();
    }
    const parsed = JSON.parse(raw) as KaloState;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.meals)) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function saveKaloState(state: KaloState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors (e.g., very large photos in localStorage)
  }
}

export function resetKaloState(): KaloState {
  const initial = createInitialState();
  saveKaloState(initial);
  return initial;
}
