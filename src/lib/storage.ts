import type { KaloState } from "@/types/kalo";
import { createInitialState } from "./nutrition";
import { DEFAULT_REMINDERS } from "./reminders";

const LEGACY_KEY = "kalo_app_state_v1";
const STORAGE_KEY = "kalo_app_state_v2";

export function loadKaloState(): KaloState {
  const defaults = createInitialState();
  if (typeof window === "undefined") {
    return defaults;
  }
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as KaloState;
      if (parsed && parsed.profile && Array.isArray(parsed.meals)) {
        const currentPantry = Array.isArray(parsed.pantry)
          ? parsed.pantry
          : defaults.pantry;
        const alreadySeeded =
          window.localStorage.getItem("kalo_starter_recipes_v1") === "1";
        let mergedPantry = currentPantry;
        if (!alreadySeeded && !currentPantry.some((p) => p.isRecipe)) {
          const starterRecipes = defaults.pantry.filter((p) => p.isRecipe);
          mergedPantry = [...starterRecipes, ...currentPantry];
          window.localStorage.setItem("kalo_starter_recipes_v1", "1");
        }
        return {
          ...defaults,
          ...parsed,
          pantry: mergedPantry,
          profile: {
            ...defaults.profile,
            ...parsed.profile,
          },
          reminders:
            Array.isArray(parsed.reminders) && parsed.reminders.length > 0
              ? parsed.reminders
              : DEFAULT_REMINDERS,
        };
      }
    }

    // One-time migration from v1: preserve user's Gemini key, pantry & reminders,
    // while keeping onboardingCompleted: false so they go through the new TMB/TDEE onboarding.
    const rawV1 = window.localStorage.getItem(LEGACY_KEY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1) as Partial<KaloState>;
      return {
        ...defaults,
        profile: {
          ...defaults.profile,
          geminiApiKey: legacy?.profile?.geminiApiKey || "",
          onboardingCompleted: false,
        },
        pantry:
          Array.isArray(legacy?.pantry) && legacy.pantry.length > 0
            ? legacy.pantry
            : defaults.pantry,
        reminders:
          Array.isArray(legacy?.reminders) && legacy.reminders.length > 0
            ? legacy.reminders
            : DEFAULT_REMINDERS,
      };
    }

    return defaults;
  } catch {
    return defaults;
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
