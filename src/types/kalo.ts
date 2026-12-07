export type Sex = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";
export type GoalType = "lose" | "maintain" | "gain";
export type ActiveDeckTab = "overview" | "water" | "fasting" | "pantry" | "week" | "month";
export type HomeSubTab = "summary" | "meals" | "body";
export type BottomNavTab = "today" | "profile";

export interface MealIngredient {
  id: string;
  name: string;
  grams: number;
  kcal: number;
  carbs: number;
  fat: number;
  protein: number;
  /** Stored per-100g density so editing grams repeatedly stays exact */
  per100g?: {
    kcal: number;
    carbs: number;
    fat: number;
    protein: number;
  };
}

export interface MealEntry {
  id: string;
  loggedDate?: string; // YYYY-MM-DD
  title: string;
  kcal: number;
  carbs: number;
  fat: number;
  protein: number;
  accentColor: string;
  time: string;
  explanation?: string;
  photoDataUrl?: string;
  source: "photo" | "voice" | "text" | "pantry";
  ingredients: MealIngredient[];
}

export interface DrinkLog {
  id: string;
  loggedDate?: string; // YYYY-MM-DD
  name: string;
  volumeMl: number;
  hydrationEfficiency: number;
  caffeineMg: number;
  color: string;
  time: string;
}

export interface DrinkPreset {
  id: string;
  name: string;
  label: string;
  volumeMl: number;
  hydrationEfficiency: number;
  caffeineMg: number;
  liquidColor: string;
  bgTint: string;
  fillPercent: number;
}

export interface WeightEntry {
  date: string;
  label: string;
  kg: number;
}

export interface ActivityDay {
  dayLabel: string;
  date?: string;
  steps: number;
  burnedKcal: number;
  workoutName?: string;
  workoutMinutes?: number;
}

export type RecipeCategory = "breakfast" | "lunch" | "dinner" | "snack";

export interface PantryItem {
  id: string;
  title: string;
  kcal: number;
  carbs: number;
  fat: number;
  protein: number;
  accentColor: string;
  serving: string;
  servings?: number;
  isRecipe?: boolean;
  category?: RecipeCategory;
  prepMinutes?: number;
  steps?: string[];
  ingredients?: MealIngredient[];
}

export interface MealReminder {
  id: string;
  label: string;
  time: string; // HH:MM
  enabled: boolean;
  message: string;
  kind: "meal" | "water";
}

export interface FastingState {
  isActive: boolean;
  startedAtIso: string;
  targetHours: number;
  weeklyHours: { day: string; hours: number; target: number }[];
}

export interface UserProfile {
  name: string;
  email?: string;
  geminiApiKey?: string;
  sex: Sex;
  age: number;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goalType: GoalType;
  baseKcalGoal: number;
  carbsGoal: number;
  proteinGoal: number;
  fatGoal: number;
  waterGoalMl: number;
  caffeineLimitMg: number;
  rolloverUnusedKcal: boolean;
  yesterdayUnusedKcal: number;
  addBurnedKcal: boolean;
  streakDays: number;
  onboardingCompleted: boolean;
}

export interface KaloState {
  profile: UserProfile;
  meals: MealEntry[];
  drinks: DrinkLog[];
  weights: WeightEntry[];
  activityWeek: ActivityDay[];
  pantry: PantryItem[];
  fasting: FastingState;
  weeklyCalories: { day: string; kcal: number; goal: number }[];
  reminders: MealReminder[];
}

export interface AiAnalysisResult {
  title: string;
  explanation: string;
  totalGrams: number;
  kcal: number;
  carbs: number;
  fat: number;
  protein: number;
  accentColor: string;
  confidence: "alta" | "média";
  source: "gemini" | "local-estimator" | "openfoodfacts";
  ingredients: MealIngredient[];
  detectedDrink?: {
    name: string;
    volumeMl: number;
    hydrationEfficiency: number;
    caffeineMg: number;
    color: string;
  };
}

export interface FoodSearchProduct {
  id: string;
  name: string;
  brand: string;
  servingGrams: number;
  kcalPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  proteinPer100g: number;
  barcode?: string;
}
