import { getLocalDateKey, shiftDateKey } from "./nutrition";
import { getSupabaseClient } from "./supabase";
import type { DrinkLog, KaloState, MealEntry, UserProfile } from "@/types/kalo";

const PT_DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export async function fetchUserCloudData(
  userId: string,
  userEmail: string | undefined,
  fallbackState: KaloState
): Promise<KaloState> {
  const supabase = getSupabaseClient();
  if (!supabase) return fallbackState;

  const today = getLocalDateKey();
  const weekStart = shiftDateKey(today, -6);

  const [profileRes, mealsRes, drinksRes, weightsRes, activityRes] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase
        .from("meals")
        .select("*, meal_items(*)")
        .eq("user_id", userId)
        .gte("logged_date", weekStart)
        .order("logged_at", { ascending: true }),
      supabase
        .from("drink_logs")
        .select("*")
        .eq("user_id", userId)
        .gte("logged_date", weekStart)
        .order("logged_at", { ascending: true }),
      supabase
        .from("weight_logs")
        .select("*")
        .eq("user_id", userId)
        .order("logged_date", { ascending: true })
        .limit(14),
      supabase
        .from("activity_logs")
        .select("*")
        .eq("user_id", userId)
        .gte("logged_date", weekStart)
        .order("logged_date", { ascending: true }),
    ]);

  const p = profileRes.data;
  const nextProfile: UserProfile = {
    ...fallbackState.profile,
    email: userEmail,
    name: p?.display_name || fallbackState.profile.name,
    geminiApiKey: p?.gemini_api_key || fallbackState.profile.geminiApiKey || "",
    sex: (p?.sex as UserProfile["sex"]) || fallbackState.profile.sex,
    age: p?.age ?? fallbackState.profile.age,
    heightCm: p?.height_cm ?? fallbackState.profile.heightCm,
    currentWeightKg:
      Number(p?.current_weight_kg) || fallbackState.profile.currentWeightKg,
    targetWeightKg:
      Number(p?.target_weight_kg) || fallbackState.profile.targetWeightKg,
    activityLevel:
      (p?.activity_level as UserProfile["activityLevel"]) ||
      fallbackState.profile.activityLevel,
    goalType:
      (p?.goal_type as UserProfile["goalType"]) || fallbackState.profile.goalType,
    baseKcalGoal: p?.base_kcal_goal ?? fallbackState.profile.baseKcalGoal,
    carbsGoal: p?.carbs_goal_g ?? fallbackState.profile.carbsGoal,
    proteinGoal: p?.protein_goal_g ?? fallbackState.profile.proteinGoal,
    fatGoal: p?.fat_goal_g ?? fallbackState.profile.fatGoal,
    waterGoalMl: p?.water_goal_ml ?? fallbackState.profile.waterGoalMl,
    caffeineLimitMg:
      p?.caffeine_limit_mg ?? fallbackState.profile.caffeineLimitMg,
    rolloverUnusedKcal:
      p?.rollover_unused_kcal ?? fallbackState.profile.rolloverUnusedKcal,
    addBurnedKcal: p?.add_burned_kcal ?? fallbackState.profile.addBurnedKcal,
    streakDays: p?.streak_days ?? 1,
    onboardingCompleted: Boolean(p?.onboarding_completed),
  };

  const cloudMeals: MealEntry[] = (mealsRes.data || []).map((row) => {
    const dt = new Date(row.logged_at);
    const time = `${String(dt.getHours()).padStart(2, "0")}:${String(
      dt.getMinutes()
    ).padStart(2, "0")}`;
    return {
      id: row.id,
      loggedDate: row.logged_date || today,
      title: row.title,
      kcal: Number(row.kcal) || 0,
      carbs: Number(row.carbs_g) || 0,
      fat: Number(row.fat_g) || 0,
      protein: Number(row.protein_g) || 0,
      accentColor: row.accent_color || "#e69c35",
      time,
      explanation: row.explanation || undefined,
      photoDataUrl: row.photo_url || undefined,
      source: row.source || "photo",
      ingredients: Array.isArray(row.meal_items)
        ? row.meal_items.map(
            (i: {
              id: string;
              name: string;
              grams: number;
              kcal: number;
              carbs_g: number;
              fat_g: number;
              protein_g: number;
            }) => ({
              id: i.id,
              name: i.name,
              grams: Number(i.grams) || 0,
              kcal: Number(i.kcal) || 0,
              carbs: Number(i.carbs_g) || 0,
              fat: Number(i.fat_g) || 0,
              protein: Number(i.protein_g) || 0,
            })
          )
        : [],
    };
  });

  const cloudDrinks: DrinkLog[] = (drinksRes.data || []).map((row) => {
    const dt = new Date(row.logged_at);
    const time = `${String(dt.getHours()).padStart(2, "0")}:${String(
      dt.getMinutes()
    ).padStart(2, "0")}`;
    return {
      id: row.id,
      loggedDate: row.logged_date || today,
      name: row.name,
      volumeMl: Number(row.volume_ml) || 0,
      hydrationEfficiency: Number(row.hydration_efficiency) || 1,
      caffeineMg: Number(row.caffeine_mg) || 0,
      color: row.color || "#2ba4f4",
      time,
    };
  });

  const cloudWeights =
    weightsRes.data && weightsRes.data.length > 0
      ? weightsRes.data.map((w, idx, arr) => ({
          date: w.logged_date,
          label: idx === arr.length - 1 ? "Hoje" : w.logged_date.slice(5),
          kg: Number(w.weight_kg),
        }))
      : [
          {
            date: today,
            label: "Hoje",
            kg: nextProfile.currentWeightKg,
          },
        ];

  const activityByDate = new Map<
    string,
    { steps: number; burnedKcal: number; workoutName?: string }
  >();
  for (const row of activityRes.data || []) {
    activityByDate.set(row.logged_date, {
      steps: Number(row.steps) || 0,
      burnedKcal: Number(row.burned_kcal) || 0,
      workoutName: row.workout_name || undefined,
    });
  }

  const nextActivityWeek = Array.from({ length: 7 }).map((_, idx) => {
    const dk = shiftDateKey(today, idx - 6);
    const [y, m, d] = dk.split("-").map(Number);
    const dow = new Date(y, m - 1, d).getDay();
    const rec = activityByDate.get(dk);
    return {
      date: dk,
      dayLabel: dk === today ? "Hoje" : PT_DAYS[dow],
      steps: rec?.steps ?? 0,
      burnedKcal: rec?.burnedKcal ?? 0,
      workoutName: rec?.workoutName,
    };
  });

  const weeklyCalories = Array.from({ length: 7 }).map((_, idx) => {
    const dk = shiftDateKey(today, idx - 6);
    const [y, m, d] = dk.split("-").map(Number);
    const dow = new Date(y, m - 1, d).getDay();
    const kcal = cloudMeals
      .filter((meal) => meal.loggedDate === dk)
      .reduce((sum, meal) => sum + meal.kcal, 0);
    return {
      day: dk === today ? "Hoje" : PT_DAYS[dow],
      kcal,
      goal: nextProfile.baseKcalGoal,
    };
  });

  // Calculate real unused kcal from yesterday if user logged meals yesterday
  const yesterdayKey = shiftDateKey(today, -1);
  const yesterdayMeals = cloudMeals.filter((m) => m.loggedDate === yesterdayKey);
  if (yesterdayMeals.length > 0) {
    const yesterdayKcal = yesterdayMeals.reduce((s, m) => s + m.kcal, 0);
    nextProfile.yesterdayUnusedKcal = Math.max(
      0,
      Math.min(500, nextProfile.baseKcalGoal - yesterdayKcal)
    );
  }

  return {
    ...fallbackState,
    profile: nextProfile,
    meals: cloudMeals,
    drinks: cloudDrinks,
    weights: cloudWeights,
    activityWeek: nextActivityWeek,
    weeklyCalories,
  };
}

export async function syncProfileToCloud(
  userId: string,
  profile: UserProfile
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  await supabase.from("profiles").upsert({
    id: userId,
    display_name: profile.name,
    gemini_api_key: profile.geminiApiKey?.trim() || null,
    sex: profile.sex,
    age: profile.age,
    height_cm: profile.heightCm,
    current_weight_kg: profile.currentWeightKg,
    target_weight_kg: profile.targetWeightKg,
    activity_level: profile.activityLevel,
    goal_type: profile.goalType,
    base_kcal_goal: profile.baseKcalGoal,
    carbs_goal_g: profile.carbsGoal,
    protein_goal_g: profile.proteinGoal,
    fat_goal_g: profile.fatGoal,
    water_goal_ml: profile.waterGoalMl,
    caffeine_limit_mg: profile.caffeineLimitMg,
    rollover_unused_kcal: profile.rolloverUnusedKcal,
    add_burned_kcal: profile.addBurnedKcal,
    onboarding_completed: profile.onboardingCompleted,
    updated_at: new Date().toISOString(),
  });
}

export async function syncMealInsertToCloud(
  userId: string,
  meal: MealEntry
): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("meals")
    .insert({
      user_id: userId,
      logged_date: meal.loggedDate || getLocalDateKey(),
      title: meal.title,
      accent_color: meal.accentColor,
      kcal: meal.kcal,
      carbs_g: meal.carbs,
      fat_g: meal.fat,
      protein_g: meal.protein,
      explanation: meal.explanation || null,
      photo_url:
        meal.photoDataUrl && meal.photoDataUrl.length < 180000
          ? meal.photoDataUrl
          : null,
      source: meal.source,
    })
    .select("id")
    .single();

  if (error || !data) return null;

  if (meal.ingredients.length > 0) {
    await supabase.from("meal_items").insert(
      meal.ingredients.map((i) => ({
        meal_id: data.id,
        name: i.name,
        grams: i.grams,
        kcal: i.kcal,
        carbs_g: i.carbs,
        fat_g: i.fat,
        protein_g: i.protein,
      }))
    );
  }

  return data.id as string;
}

export async function syncMealUpdateToCloud(meal: MealEntry): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  if (!meal.id.includes("-") || meal.id.startsWith("m-")) return;

  await supabase
    .from("meals")
    .update({
      title: meal.title,
      kcal: meal.kcal,
      carbs_g: meal.carbs,
      fat_g: meal.fat,
      protein_g: meal.protein,
    })
    .eq("id", meal.id);

  await supabase.from("meal_items").delete().eq("meal_id", meal.id);
  if (meal.ingredients.length > 0) {
    await supabase.from("meal_items").insert(
      meal.ingredients.map((i) => ({
        meal_id: meal.id,
        name: i.name,
        grams: i.grams,
        kcal: i.kcal,
        carbs_g: i.carbs,
        fat_g: i.fat,
        protein_g: i.protein,
      }))
    );
  }
}

export async function syncMealDeleteToCloud(mealId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  if (!mealId.includes("-") || mealId.startsWith("m-")) return;
  await supabase.from("meals").delete().eq("id", mealId);
}

export async function syncDrinkInsertToCloud(
  userId: string,
  drink: DrinkLog
): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("drink_logs")
    .insert({
      user_id: userId,
      logged_date: drink.loggedDate || getLocalDateKey(),
      name: drink.name,
      volume_ml: drink.volumeMl,
      hydration_efficiency: drink.hydrationEfficiency,
      caffeine_mg: drink.caffeineMg,
      color: drink.color,
    })
    .select("id")
    .single();

  return (data?.id as string) || null;
}

export async function syncDrinkDeleteToCloud(drinkId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  if (!drinkId.includes("-") || drinkId.startsWith("d-")) return;
  await supabase.from("drink_logs").delete().eq("id", drinkId);
}

export async function syncWeightToCloud(
  userId: string,
  kg: number,
  dateKey?: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  await supabase.from("weight_logs").upsert(
    {
      user_id: userId,
      logged_date: dateKey || getLocalDateKey(),
      weight_kg: kg,
    },
    { onConflict: "user_id,logged_date" }
  );
}

export async function syncActivityToCloud(
  userId: string,
  steps: number,
  burnedKcal: number,
  workoutName?: string,
  dateKey?: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  await supabase.from("activity_logs").upsert(
    {
      user_id: userId,
      logged_date: dateKey || getLocalDateKey(),
      steps,
      burned_kcal: burnedKcal,
      workout_name: workoutName || null,
    },
    { onConflict: "user_id,logged_date" }
  );
}
