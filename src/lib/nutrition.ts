import { DEFAULT_REMINDERS } from "./reminders";
import type {
  ActivityLevel,
  DrinkLog,
  DrinkPreset,
  GoalType,
  KaloState,
  MealEntry,
  MealIngredient,
  Sex,
  UserProfile,
} from "@/types/kalo";

export const DRINK_PRESETS: DrinkPreset[] = [
  {
    id: "water",
    name: "Água",
    label: "ÁGUA",
    volumeMl: 330,
    hydrationEfficiency: 1.0,
    caffeineMg: 0,
    liquidColor: "#2ba4f4",
    bgTint: "#d9effe",
    fillPercent: 34,
  },
  {
    id: "coffee",
    name: "Café",
    label: "CAFÉ",
    volumeMl: 250,
    hydrationEfficiency: 0.9,
    caffeineMg: 100,
    liquidColor: "#8b3d17",
    bgTint: "#e2cfc5",
    fillPercent: 30,
  },
  {
    id: "green-tea",
    name: "Chá verde",
    label: "CHÁ VERDE",
    volumeMl: 300,
    hydrationEfficiency: 0.9,
    caffeineMg: 47,
    liquidColor: "#6dbe56",
    bgTint: "#dff0d8",
    fillPercent: 28,
  },
  {
    id: "juice",
    name: "Sumo",
    label: "SUMO",
    volumeMl: 250,
    hydrationEfficiency: 0.85,
    caffeineMg: 0,
    liquidColor: "#e89218",
    bgTint: "#f5e3c6",
    fillPercent: 26,
  },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return getLocalDateKey(dt);
}

const PT_MONTHS_SHORT = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

export function formatDateHeading(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return "Hoje";
  if (dateKey === shiftDateKey(todayKey, -1)) return "Ontem";
  if (dateKey === shiftDateKey(todayKey, 1)) return "Amanhã";
  const [, m, d] = dateKey.split("-").map(Number);
  return `${d} ${PT_MONTHS_SHORT[(m || 1) - 1] || ""}`;
}

export function ensureIngredientDensity(ing: MealIngredient): MealIngredient {
  if (ing.per100g) return ing;
  const safeGrams = Math.max(1, ing.grams || 100);
  return {
    ...ing,
    per100g: {
      kcal: (ing.kcal / safeGrams) * 100,
      carbs: (ing.carbs / safeGrams) * 100,
      fat: (ing.fat / safeGrams) * 100,
      protein: (ing.protein / safeGrams) * 100,
    },
  };
}

export function scaleIngredientGrams(
  ing: MealIngredient,
  nextGrams: number
): MealIngredient {
  const withDensity = ensureIngredientDensity(ing);
  const clamped = Math.max(0, Math.min(5000, Math.round(nextGrams)));
  const density = withDensity.per100g!;
  const factor = clamped / 100;

  return {
    ...withDensity,
    grams: clamped,
    kcal: Math.round(density.kcal * factor),
    carbs: Math.round(density.carbs * factor),
    fat: Math.round(density.fat * factor),
    protein: Math.round(density.protein * factor),
  };
}

export function sumIngredients(ingredients: MealIngredient[]) {
  return ingredients.reduce(
    (acc, item) => ({
      totalGrams: acc.totalGrams + Math.max(0, item.grams),
      kcal: acc.kcal + Math.max(0, item.kcal),
      carbs: acc.carbs + Math.max(0, item.carbs),
      fat: acc.fat + Math.max(0, item.fat),
      protein: acc.protein + Math.max(0, item.protein),
    }),
    { totalGrams: 0, kcal: 0, carbs: 0, fat: 0, protein: 0 }
  );
}

export function filterMealsForDate(
  meals: MealEntry[],
  selectedDate: string,
  todayKey: string
): MealEntry[] {
  return meals.filter((m) => (m.loggedDate || todayKey) === selectedDate);
}

export function filterDrinksForDate(
  drinks: DrinkLog[],
  selectedDate: string,
  todayKey: string
): DrinkLog[] {
  return drinks.filter((d) => (d.loggedDate || todayKey) === selectedDate);
}

export function calculateGoals(params: {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goalType: GoalType;
}) {
  const { sex, age, heightCm, weightKg, activityLevel, goalType } = params;

  const bmr =
    sex === "male"
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;

  const multipliers: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
  };

  const tdee = bmr * multipliers[activityLevel];

  const adjustment: Record<GoalType, number> = {
    lose: -420,
    maintain: 0,
    gain: 280,
  };

  const baseKcalGoal = Math.max(1300, Math.round(tdee + adjustment[goalType]));
  const proteinGoal = Math.round(weightKg * (goalType === "lose" ? 1.85 : 1.7));
  const fatGoal = Math.round((baseKcalGoal * 0.27) / 9);
  const carbsGoal = Math.max(
    60,
    Math.round((baseKcalGoal - proteinGoal * 4 - fatGoal * 9) / 4)
  );
  const waterGoalMl = Math.round(weightKg * 38);

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    baseKcalGoal,
    carbsGoal,
    proteinGoal,
    fatGoal,
    waterGoalMl,
  };
}

export function getEffectiveKcalGoal(
  profile: UserProfile,
  todayBurnedKcal: number,
  computedYesterdayUnused?: number
): {
  total: number;
  base: number;
  rolloverBonus: number;
  workoutBonus: number;
} {
  const unused =
    computedYesterdayUnused !== undefined
      ? computedYesterdayUnused
      : profile.yesterdayUnusedKcal;
  const rolloverBonus = profile.rolloverUnusedKcal ? Math.max(0, unused) : 0;
  const workoutBonus = profile.addBurnedKcal ? Math.max(0, todayBurnedKcal) : 0;

  return {
    total: profile.baseKcalGoal + rolloverBonus + workoutBonus,
    base: profile.baseKcalGoal,
    rolloverBonus,
    workoutBonus,
  };
}

export function getDayTotals(
  state: KaloState,
  selectedDate?: string,
  todayKey?: string
) {
  const dayMeals =
    selectedDate && todayKey
      ? filterMealsForDate(state.meals, selectedDate, todayKey)
      : state.meals;
  const dayDrinks =
    selectedDate && todayKey
      ? filterDrinksForDate(state.drinks, selectedDate, todayKey)
      : state.drinks;

  const meals = dayMeals.reduce(
    (acc, meal) => ({
      kcal: acc.kcal + meal.kcal,
      carbs: acc.carbs + meal.carbs,
      fat: acc.fat + meal.fat,
      protein: acc.protein + meal.protein,
    }),
    { kcal: 0, carbs: 0, fat: 0, protein: 0 }
  );

  const drinks = dayDrinks.reduce(
    (acc, d) => ({
      hydrationMl: acc.hydrationMl + Math.round(d.volumeMl * d.hydrationEfficiency),
      intakeMl: acc.intakeMl + d.volumeMl,
      caffeineMg: acc.caffeineMg + d.caffeineMg,
      count: acc.count + 1,
    }),
    { hydrationMl: 0, intakeMl: 0, caffeineMg: 0, count: 0 }
  );

  const todayActivity = state.activityWeek[state.activityWeek.length - 1] ?? {
    dayLabel: "Hoje",
    steps: 0,
    burnedKcal: 0,
  };

  const avgSteps = Math.round(
    state.activityWeek.reduce((s, d) => s + d.steps, 0) /
      Math.max(1, state.activityWeek.length)
  );

  const latestWeight =
    state.weights[state.weights.length - 1]?.kg ?? state.profile.currentWeightKg;
  const firstWeight = state.weights[0]?.kg ?? latestWeight;
  const weightDelta = Number((latestWeight - firstWeight).toFixed(1));

  return {
    dayMeals,
    dayDrinks,
    meals: {
      kcal: Math.round(meals.kcal),
      carbs: Math.round(meals.carbs),
      fat: Math.round(meals.fat),
      protein: Math.round(meals.protein),
    },
    drinks,
    todayActivity,
    avgSteps,
    latestWeight,
    weightDelta,
  };
}

export function createInitialState(): KaloState {
  const defaultFastStart = "2026-12-06T19:00:00.000Z";

  return {
    profile: {
      name: "Diogo",
      sex: "male",
      age: 28,
      heightCm: 177,
      currentWeightKg: 74.8,
      targetWeightKg: 71.5,
      activityLevel: "moderate",
      goalType: "lose",
      baseKcalGoal: 1743,
      carbsGoal: 174,
      proteinGoal: 130,
      fatGoal: 58,
      waterGoalMl: 2880,
      caffeineLimitMg: 400,
      rolloverUnusedKcal: false,
      yesterdayUnusedKcal: 169,
      addBurnedKcal: false,
      streakDays: 38,
      onboardingCompleted: true,
    },
    meals: [
      {
        id: "m-1",
        title: "Overnight oats com mirtilos",
        kcal: 340,
        carbs: 52,
        fat: 9,
        protein: 14,
        accentColor: "#e69c35",
        time: "08:15",
        source: "photo",
        explanation:
          "Aveia demolhada (60 g) com bebida de amêndoa, iogurte grego magro, mirtilos frescos e sementes de chia.",
        ingredients: [
          { id: "i-1", name: "Flocos de aveia", grams: 60, kcal: 222, carbs: 38, fat: 4, protein: 8 },
          { id: "i-2", name: "Iogurte grego magro", grams: 80, kcal: 54, carbs: 3, fat: 1, protein: 6 },
          { id: "i-3", name: "Mirtilos frescos", grams: 60, kcal: 34, carbs: 9, fat: 0, protein: 0 },
          { id: "i-4", name: "Sementes de chia", grams: 8, kcal: 30, carbs: 2, fat: 4, protein: 0 },
        ],
      },
      {
        id: "m-2",
        title: "Flat white",
        kcal: 120,
        carbs: 10,
        fat: 6,
        protein: 7,
        accentColor: "#9c6ade",
        time: "10:30",
        source: "voice",
        explanation:
          "Café expresso duplo com 160 ml de leite meio-gordo vaporizado. Conta também para hidratação (95%) e 63 mg de cafeína.",
        ingredients: [
          { id: "i-5", name: "Expresso duplo", grams: 60, kcal: 4, carbs: 0, fat: 0, protein: 0 },
          { id: "i-6", name: "Leite meio-gordo", grams: 160, kcal: 116, carbs: 10, fat: 6, protein: 7 },
        ],
      },
      {
        id: "m-3",
        title: "Salada César com frango",
        kcal: 450,
        carbs: 16,
        fat: 24,
        protein: 40,
        accentColor: "#a855c9",
        time: "13:10",
        source: "photo",
        explanation:
          "Peito de frango grelhado (150 g) sobre alface romana, parmesão ralado, croutons e molho César leve.",
        ingredients: [
          { id: "i-7", name: "Peito de frango grelhado", grams: 150, kcal: 248, carbs: 0, fat: 5, protein: 32 },
          { id: "i-8", name: "Alface romana e parmesão", grams: 120, kcal: 92, carbs: 5, fat: 6, protein: 6 },
          { id: "i-9", name: "Molho César e croutons", grams: 45, kcal: 110, carbs: 11, fat: 13, protein: 2 },
        ],
      },
      {
        id: "m-4",
        title: "Maçã",
        kcal: 95,
        carbs: 25,
        fat: 0,
        protein: 1,
        accentColor: "#e69c35",
        time: "16:20",
        source: "text",
        explanation: "Uma maçã média fresca com casca (~180 g).",
        ingredients: [
          { id: "i-10", name: "Maçã Royal Gala", grams: 180, kcal: 95, carbs: 25, fat: 0, protein: 1 },
        ],
      },
      {
        id: "m-5",
        title: "Salmão com arroz e brócolos",
        kcal: 520,
        carbs: 50,
        fat: 14,
        protein: 38,
        accentColor: "#e69c35",
        time: "20:05",
        source: "photo",
        photoDataUrl: "/samples/salmao.jpg",
        explanation:
          "Lombo de salmão grelhado (150 g) com arroz basmati cozido (160 g) e brócolos salteados (110 g) com limão.",
        ingredients: [
          { id: "i-11", name: "Lombo de salmão grelhado", grams: 150, kcal: 270, carbs: 0, fat: 13, protein: 32 },
          { id: "i-12", name: "Arroz basmati cozido", grams: 160, kcal: 208, carbs: 45, fat: 0, protein: 4 },
          { id: "i-13", name: "Brócolos assados", grams: 110, kcal: 42, carbs: 5, fat: 1, protein: 2 },
        ],
      },
    ],
    drinks: [
      {
        id: "d-1",
        name: "Água",
        volumeMl: 330,
        hydrationEfficiency: 1.0,
        caffeineMg: 0,
        color: "#2ba4f4",
        time: "08:05",
      },
      {
        id: "d-2",
        name: "Café",
        volumeMl: 250,
        hydrationEfficiency: 0.9,
        caffeineMg: 100,
        color: "#8b3d17",
        time: "09:40",
      },
      {
        id: "d-3",
        name: "Chá verde",
        volumeMl: 300,
        hydrationEfficiency: 0.9,
        caffeineMg: 47,
        color: "#6dbe56",
        time: "14:20",
      },
      {
        id: "d-4",
        name: "Água",
        volumeMl: 500,
        hydrationEfficiency: 1.0,
        caffeineMg: 0,
        color: "#2ba4f4",
        time: "16:45",
      },
    ],
    weights: [
      { date: "2026-11-30", label: "Seg", kg: 75.3 },
      { date: "2026-12-01", label: "Ter", kg: 75.2 },
      { date: "2026-12-02", label: "Qua", kg: 75.1 },
      { date: "2026-12-03", label: "Qui", kg: 75.0 },
      { date: "2026-12-04", label: "Sex", kg: 74.9 },
      { date: "2026-12-06", label: "Hoje", kg: 74.8 },
    ],
    activityWeek: [
      { dayLabel: "Seg", steps: 8240, burnedKcal: 260 },
      { dayLabel: "Ter", steps: 7910, burnedKcal: 210 },
      { dayLabel: "Qua", steps: 9650, burnedKcal: 340 },
      { dayLabel: "Qui", steps: 8420, burnedKcal: 250 },
      { dayLabel: "Sex", steps: 9810, burnedKcal: 360 },
      { dayLabel: "Sáb", steps: 6720, burnedKcal: 180 },
      { dayLabel: "Dom", steps: 5120, burnedKcal: 0 },
    ],
    pantry: [
      {
        id: "p-1",
        title: "Iogurte proteico com granola",
        kcal: 290,
        carbs: 31,
        fat: 6,
        protein: 26,
        accentColor: "#e69c35",
        serving: "1 taça (220 g)",
      },
      {
        id: "p-2",
        title: "Omelete de 3 ovos com espinafres",
        kcal: 285,
        carbs: 3,
        fat: 20,
        protein: 22,
        accentColor: "#6dbe56",
        serving: "1 prato",
      },
      {
        id: "p-3",
        title: "Batido Whey + banana",
        kcal: 235,
        carbs: 29,
        fat: 2,
        protein: 26,
        accentColor: "#2ba4f4",
        serving: "350 ml",
      },
      {
        id: "p-4",
        title: "Bife de peru com batata-doce",
        kcal: 460,
        carbs: 48,
        fat: 9,
        protein: 44,
        accentColor: "#a855c9",
        serving: "350 g",
      },
    ],
    fasting: {
      isActive: true,
      startedAtIso: defaultFastStart,
      targetHours: 16,
      weeklyHours: [
        { day: "S", hours: 15.5, target: 16 },
        { day: "T", hours: 16.2, target: 16 },
        { day: "Q", hours: 16.0, target: 16 },
        { day: "Q", hours: 14.8, target: 16 },
        { day: "S", hours: 16.5, target: 16 },
        { day: "S", hours: 16.0, target: 16 },
        { day: "D", hours: 5.0, target: 16 },
      ],
    },
    weeklyCalories: [
      { day: "Seg", kcal: 1710, goal: 1743 },
      { day: "Ter", kcal: 1820, goal: 1743 },
      { day: "Qua", kcal: 1650, goal: 1743 },
      { day: "Qui", kcal: 1735, goal: 1743 },
      { day: "Sex", kcal: 1890, goal: 1743 },
      { day: "Sáb", kcal: 1574, goal: 1743 },
      { day: "Hoje", kcal: 1525, goal: 1743 },
    ],
    reminders: DEFAULT_REMINDERS,
  };
}
