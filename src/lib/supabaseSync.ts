import { getSupabaseClient } from "./supabase";
import type { DrinkLog, KaloState, MealEntry, UserProfile } from "@/types/kalo";

function todayDateStr() {
  return new Date().toISOString().slice(0, 10);
}

export async function fetchUserCloudData(
  userId: string,
  userEmail: string | undefined,
  fallbackState: KaloState
): Promise<KaloState> {
  const supabase = getSupabaseClient();
  if (!supabase) return fallbackState;

  const today = todayDateStr();

  const [profileRes, mealsRes, drinksRes, weightsRes, activityRes] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase
        .from("meals")
        .select("*, meal_items(*)")
        .eq("user_id", userId)
        .eq("logged_date", today)
        .order("logged_at", { ascending: true }),
      supabase
        .from("drink_logs")
        .select("*")
        .eq("user_id", userId)
        .eq("logged_date", today)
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
        .eq("logged_date", today)
        .maybeSingle(),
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
    streakDays: p?.streak_days ?? fallbackState.profile.streakDays,
  };

  const cloudMeals: MealEntry[] = (mealsRes.data || []).map((row) => {
    const dt = new Date(row.logged_at);
    const time = `${String(dt.getHours()).padStart(2, "0")}:${String(
      dt.getMinutes()
    ).padStart(2, "0")}`;
    return {
      id: row.id,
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
      : fallbackState.weights;

  const nextActivityWeek = [...fallbackState.activityWeek];
  if (activityRes.data) {
    nextActivityWeek[nextActivityWeek.length - 1] = {
      dayLabel: "Hoje",
      steps: Number(activityRes.data.steps) || 0,
      burnedKcal: Number(activityRes.data.burned_kcal) || 0,
      workoutName: activityRes.data.workout_name || undefined,
    };
  }

  return {
    ...fallbackState,
    profile: nextProfile,
    meals: cloudMeals,
    drinks: cloudDrinks,
    weights: cloudWeights,
    activityWeek: nextActivityWeek,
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
      logged_date: todayDateStr(),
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
      logged_date: todayDateStr(),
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
  kg: number
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  await supabase.from("weight_logs").upsert(
    {
      user_id: userId,
      logged_date: todayDateStr(),
      weight_kg: kg,
    },
    { onConflict: "user_id,logged_date" }
  );
}

export async function syncActivityToCloud(
  userId: string,
  steps: number,
  burnedKcal: number,
  workoutName?: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  await supabase.from("activity_logs").upsert(
    {
      user_id: userId,
      logged_date: todayDateStr(),
      steps,
      burned_kcal: burnedKcal,
      workout_name: workoutName || null,
    },
    { onConflict: "user_id,logged_date" }
  );
}
