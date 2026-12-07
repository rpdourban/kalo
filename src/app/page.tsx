"use client";

import { Activity, CalendarDays, Camera, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AiLoggerSheet } from "@/components/AiLoggerSheet";
import { AuthAccountModal } from "@/components/AuthAccountModal";
import { BentoDeck } from "@/components/BentoDeck";
import { OnboardingFlow } from "@/components/OnboardingFlow";
import { ProfileView } from "@/components/ProfileView";
import { RecipeBuilderModal } from "@/components/RecipeBuilderModal";
import { RemindersModal } from "@/components/RemindersModal";
import { RulesOnboardingModal } from "@/components/RulesOnboardingModal";
import { TodayLedgerCard } from "@/components/TodayLedgerCard";
import {
  createInitialState,
  getDayTotals,
  getEffectiveKcalGoal,
  getLocalDateKey,
} from "@/lib/nutrition";
import {
  dispatchGentleNotification,
  findDueReminder,
  registerKaloServiceWorker,
} from "@/lib/reminders";
import { loadKaloState, resetKaloState, saveKaloState } from "@/lib/storage";
import { getSupabaseClient } from "@/lib/supabase";
import {
  fetchUserCloudData,
  syncActivityToCloud,
  syncDrinkDeleteToCloud,
  syncDrinkInsertToCloud,
  syncMealDeleteToCloud,
  syncMealInsertToCloud,
  syncMealUpdateToCloud,
  syncProfileToCloud,
  syncWeightToCloud,
} from "@/lib/supabaseSync";
import type {
  ActiveDeckTab,
  AiAnalysisResult,
  BottomNavTab,
  DrinkLog,
  DrinkPreset,
  KaloState,
  MealEntry,
  MealReminder,
  PantryItem,
  UserProfile,
} from "@/types/kalo";

function currentTimeHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
}

export default function HomePage() {
  const [state, setState] = useState<KaloState>(() => createInitialState());
  const [clientReady, setClientReady] = useState(false);
  const [todayKey, setTodayKey] = useState<string>("2026-12-06");
  const [selectedDate, setSelectedDate] = useState<string>("2026-12-06");
  const hydratedRef = useRef(false);
  const remindersRef = useRef<MealReminder[]>(state.reminders);
  const [authUser, setAuthUser] = useState<{ id: string; email?: string } | null>(
    null
  );
  const [bottomTab, setBottomTab] = useState<BottomNavTab>("today");
  const [deckTab, setDeckTab] = useState<ActiveDeckTab>("overview");
  const [showAiSheet, setShowAiSheet] = useState(false);
  const [aiInitialMode, setAiInitialMode] = useState<
    "camera" | "barcode" | "text"
  >("camera");
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showRemindersModal, setShowRemindersModal] = useState(false);
  const [showRecipeModal, setShowRecipeModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"signup" | "signin" | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    remindersRef.current = state.reminders;
  }, [state.reminders]);

  useEffect(() => {
    const localToday = getLocalDateKey();
    const stored = loadKaloState();
    hydratedRef.current = true;

    queueMicrotask(() => {
      setTodayKey(localToday);
      setSelectedDate(localToday);
      setState(stored);
      setClientReady(true);
    });

    void registerKaloServiceWorker();

    const remTimer = window.setInterval(() => {
      const due = findDueReminder(remindersRef.current);
      if (due) {
        void dispatchGentleNotification(`Kalo · ${due.label}`, due.message);
        setToast(`🔔 ${due.label}: ${due.message}`);
        window.setTimeout(() => setToast(null), 5000);
      }
    }, 30000);

    const supabase = getSupabaseClient();
    if (!supabase) {
      return () => window.clearInterval(remTimer);
    }

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        const u = { id: data.user.id, email: data.user.email };
        setAuthUser(u);
        void fetchUserCloudData(u.id, u.email, stored).then((cloudState) => {
          setState(cloudState);
        });
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setAuthUser({ id: session.user.id, email: session.user.email });
        } else {
          setAuthUser(null);
        }
      }
    );

    return () => {
      window.clearInterval(remTimer);
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    saveKaloState(state);
  }, [state]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }

  function openAiStudio(mode: "camera" | "barcode" | "text") {
    setAiInitialMode(mode);
    setShowAiSheet(true);
  }

  function handleCompleteOnboarding(updatedProfile: UserProfile) {
    setState((prev) => {
      const filteredWeights = prev.weights.filter((w) => w.label !== "Hoje");
      const nextWeights = [
        ...filteredWeights,
        { date: todayKey, label: "Hoje", kg: updatedProfile.currentWeightKg },
      ];
      const nextWeekly = prev.weeklyCalories.map((d) => ({
        ...d,
        goal: updatedProfile.baseKcalGoal,
      }));
      return {
        ...prev,
        profile: updatedProfile,
        weights: nextWeights,
        weeklyCalories: nextWeekly,
      };
    });

    if (authUser) {
      void syncProfileToCloud(authUser.id, updatedProfile);
      void syncWeightToCloud(
        authUser.id,
        updatedProfile.currentWeightKg,
        todayKey
      );
    }

    setBottomTab("today");
    notify(`Plano pronto: ${updatedProfile.baseKcalGoal} kcal/dia`);
  }

  function handleQuickSampleMeal() {
    const sampleResult: AiAnalysisResult = {
      title: "Salmão grelhado com arroz e brócolos",
      explanation:
        "Prato equilibrado de exemplo (~455 g) com 41g de proteína e gorduras saudáveis ómega-3. Toca para ajustar as gramas.",
      totalGrams: 455,
      kcal: 540,
      carbs: 48,
      fat: 18,
      protein: 41,
      accentColor: "#FF542E",
      confidence: "alta",
      source: "local-estimator",
      ingredients: [
        {
          id: `ing-salm-${Date.now()}-1`,
          name: "Lombo de salmão grelhado",
          grams: 165,
          kcal: 318,
          carbs: 0,
          fat: 16,
          protein: 36,
          per100g: { kcal: 193, carbs: 0, fat: 9.7, protein: 21.8 },
        },
        {
          id: `ing-salm-${Date.now()}-2`,
          name: "Arroz basmati cozido",
          grams: 170,
          kcal: 184,
          carbs: 41,
          fat: 1,
          protein: 3,
          per100g: { kcal: 108, carbs: 24.1, fat: 0.6, protein: 1.8 },
        },
        {
          id: `ing-salm-${Date.now()}-3`,
          name: "Brócolos a vapor",
          grams: 120,
          kcal: 38,
          carbs: 7,
          fat: 1,
          protein: 2,
          per100g: { kcal: 32, carbs: 5.8, fat: 0.8, protein: 1.7 },
        },
      ],
    };
    handleConfirmAiMeal(sampleResult, "photo", "/samples/salmao.jpg");
  }

  const totals = getDayTotals(state, selectedDate, todayKey);
  const effectiveGoal = getEffectiveKcalGoal(
    state.profile,
    selectedDate === todayKey ? totals.todayActivity.burnedKcal : 0
  );

  const loggedDatesSet = new Set<string>();
  for (const m of state.meals) {
    loggedDatesSet.add(m.loggedDate || todayKey);
  }
  for (const d of state.drinks) {
    loggedDatesSet.add(d.loggedDate || todayKey);
  }

  function handleDuplicateMeal(meal: MealEntry) {
    const tempId = `m-${Date.now()}`;
    const copy: MealEntry = {
      ...meal,
      id: tempId,
      loggedDate: selectedDate,
      time: currentTimeHHMM(),
    };
    setState((prev) => ({
      ...prev,
      meals: [...prev.meals, copy],
    }));
    if (authUser) {
      void syncMealInsertToCloud(authUser.id, copy).then((cloudId) => {
        if (cloudId) {
          setState((prev) => ({
            ...prev,
            meals: prev.meals.map((m) =>
              m.id === tempId ? { ...m, id: cloudId } : m
            ),
          }));
        }
      });
    }
    notify(`"${meal.title}" repetida (+${meal.kcal} kcal)`);
  }

  function handleConfirmAiMeal(
    result: AiAnalysisResult,
    source: "photo" | "voice" | "text",
    photoDataUrl?: string
  ) {
    const nowTime = currentTimeHHMM();
    const tempMealId = `m-${Date.now()}`;
    const newMeal: MealEntry = {
      id: tempMealId,
      loggedDate: selectedDate,
      title: result.title,
      kcal: result.kcal,
      carbs: result.carbs,
      fat: result.fat,
      protein: result.protein,
      accentColor: result.accentColor,
      time: nowTime,
      explanation: result.explanation,
      photoDataUrl,
      source,
      ingredients: result.ingredients,
    };

    const tempDrink: DrinkLog | null = result.detectedDrink
      ? {
          id: `d-${Date.now()}`,
          loggedDate: selectedDate,
          name: result.detectedDrink.name,
          volumeMl: result.detectedDrink.volumeMl,
          hydrationEfficiency: result.detectedDrink.hydrationEfficiency,
          caffeineMg: result.detectedDrink.caffeineMg,
          color: result.detectedDrink.color,
          time: nowTime,
        }
      : null;

    setState((prev) => ({
      ...prev,
      meals: [...prev.meals, newMeal],
      drinks: tempDrink ? [...prev.drinks, tempDrink] : prev.drinks,
    }));

    if (authUser) {
      void syncMealInsertToCloud(authUser.id, newMeal).then((cloudId) => {
        if (cloudId) {
          setState((prev) => ({
            ...prev,
            meals: prev.meals.map((m) =>
              m.id === tempMealId ? { ...m, id: cloudId } : m
            ),
          }));
        }
      });
      if (tempDrink) {
        void syncDrinkInsertToCloud(authUser.id, tempDrink).then((cloudId) => {
          if (cloudId) {
            setState((prev) => ({
              ...prev,
              drinks: prev.drinks.map((d) =>
                d.id === tempDrink.id ? { ...d, id: cloudId } : d
              ),
            }));
          }
        });
      }
    }

    setShowAiSheet(false);
    setBottomTab("today");
    if (deckTab === "water") setDeckTab("overview");
    notify(
      result.detectedDrink
        ? `+${result.kcal} kcal e ${result.detectedDrink.volumeMl} ml registados`
        : `+${result.kcal} kcal adicionados`
    );
  }

  function handleUpdateMeal(updatedMeal: MealEntry) {
    setState((prev) => ({
      ...prev,
      meals: prev.meals.map((m) => (m.id === updatedMeal.id ? updatedMeal : m)),
    }));
    if (authUser) {
      void syncMealUpdateToCloud(updatedMeal);
    }
    notify(`Refeição atualizada (${updatedMeal.kcal} kcal)`);
  }

  function handleSaveToPantry(meal: MealEntry) {
    const totalGrams = meal.ingredients.reduce((s, i) => s + i.grams, 0);
    const newItem: PantryItem = {
      id: `p-${Date.now()}`,
      title: meal.title,
      kcal: meal.kcal,
      carbs: meal.carbs,
      fat: meal.fat,
      protein: meal.protein,
      accentColor: meal.accentColor,
      serving: totalGrams > 0 ? `${totalGrams} g` : "1 porção",
      ingredients: meal.ingredients,
    };
    setState((prev) => ({
      ...prev,
      pantry: [newItem, ...prev.pantry],
    }));
    notify(`"${meal.title}" guardado na Despensa`);
  }

  function handleSaveRecipe(recipe: PantryItem) {
    setState((prev) => ({
      ...prev,
      pantry: [recipe, ...prev.pantry],
    }));
    setDeckTab("pantry");
    notify(`Receita "${recipe.title}" guardada na Despensa!`);
  }

  function handleDeletePantryItem(id: string) {
    setState((prev) => ({
      ...prev,
      pantry: prev.pantry.filter((item) => item.id !== id),
    }));
    notify("Removido da Despensa");
  }

  function handleDeleteMeal(id: string) {
    setState((prev) => ({
      ...prev,
      meals: prev.meals.filter((m) => m.id !== id),
    }));
    if (authUser) {
      void syncMealDeleteToCloud(id);
    }
    notify("Refeição removida");
  }

  function handleLogDrink(preset: DrinkPreset) {
    const tempDrink: DrinkLog = {
      id: `d-${Date.now()}`,
      loggedDate: selectedDate,
      name: preset.name,
      volumeMl: preset.volumeMl,
      hydrationEfficiency: preset.hydrationEfficiency,
      caffeineMg: preset.caffeineMg,
      color: preset.liquidColor,
      time: currentTimeHHMM(),
    };

    setState((prev) => ({
      ...prev,
      drinks: [...prev.drinks, tempDrink],
    }));

    if (authUser) {
      void syncDrinkInsertToCloud(authUser.id, tempDrink).then((cloudId) => {
        if (cloudId) {
          setState((prev) => ({
            ...prev,
            drinks: prev.drinks.map((d) =>
              d.id === tempDrink.id ? { ...d, id: cloudId } : d
            ),
          }));
        }
      });
    }

    notify(
      preset.caffeineMg > 0
        ? `+${preset.volumeMl} ml ${preset.name} (${preset.caffeineMg} mg cafeína)`
        : `+${preset.volumeMl} ml de ${preset.name}`
    );
  }

  function handleDeleteDrink(id: string) {
    setState((prev) => ({
      ...prev,
      drinks: prev.drinks.filter((d) => d.id !== id),
    }));
    if (authUser) {
      void syncDrinkDeleteToCloud(id);
    }
    notify("Bebida removida");
  }

  function handleAddPantryItem(item: PantryItem) {
    const tempMealId = `m-${Date.now()}`;
    const tempMeal: MealEntry = {
      id: tempMealId,
      loggedDate: selectedDate,
      title: item.title,
      kcal: item.kcal,
      carbs: item.carbs,
      fat: item.fat,
      protein: item.protein,
      accentColor: item.accentColor,
      time: currentTimeHHMM(),
      source: "pantry",
      explanation: `Adicionado da Despensa (${item.serving}).`,
      ingredients: item.ingredients?.length
        ? item.ingredients
        : [
            {
              id: `ing-${Date.now()}`,
              name: item.title,
              grams: 200,
              kcal: item.kcal,
              carbs: item.carbs,
              fat: item.fat,
              protein: item.protein,
            },
          ],
    };

    setState((prev) => ({
      ...prev,
      meals: [...prev.meals, tempMeal],
    }));

    if (authUser) {
      void syncMealInsertToCloud(authUser.id, tempMeal).then((cloudId) => {
        if (cloudId) {
          setState((prev) => ({
            ...prev,
            meals: prev.meals.map((m) =>
              m.id === tempMealId ? { ...m, id: cloudId } : m
            ),
          }));
        }
      });
    }

    notify(`+${item.kcal} kcal · ${item.title}`);
  }

  function handleToggleFasting() {
    setState((prev) => {
      const nextActive = !prev.fasting.isActive;
      return {
        ...prev,
        fasting: {
          ...prev.fasting,
          isActive: nextActive,
          startedAtIso: nextActive
            ? new Date().toISOString()
            : prev.fasting.startedAtIso,
        },
      };
    });
    notify(
      state.fasting.isActive
        ? "Jejum terminado — bom apetite!"
        : `Jejum de ${state.fasting.targetHours}h iniciado`
    );
  }

  function handleChangeFastingTarget(hours: number) {
    setState((prev) => ({
      ...prev,
      fasting: {
        ...prev.fasting,
        targetHours: hours,
      },
    }));
    notify(`Protocolo de jejum: ${hours}:${24 - hours}`);
  }

  function handleLogWeight(kg: number) {
    setState((prev) => {
      const filtered = prev.weights.filter((w) => w.label !== "Hoje");
      const nextProfile = { ...prev.profile, currentWeightKg: kg };
      if (authUser) {
        void syncWeightToCloud(authUser.id, kg, todayKey);
        void syncProfileToCloud(authUser.id, nextProfile);
      }
      return {
        ...prev,
        profile: nextProfile,
        weights: [...filtered, { date: todayKey, label: "Hoje", kg }],
      };
    });
    notify(`Peso atualizado para ${kg.toFixed(1)} kg`);
  }

  function handleLogWorkout(
    stepsToAdd: number,
    burnedKcal: number,
    workoutName: string
  ) {
    setState((prev) => {
      const nextWeek = prev.activityWeek.map((day, idx) =>
        idx === prev.activityWeek.length - 1
          ? {
              ...day,
              steps: day.steps + stepsToAdd,
              burnedKcal: day.burnedKcal + burnedKcal,
              workoutName,
            }
          : day
      );
      const updatedToday = nextWeek[nextWeek.length - 1];
      if (authUser && updatedToday) {
        void syncActivityToCloud(
          authUser.id,
          updatedToday.steps,
          updatedToday.burnedKcal,
          workoutName,
          todayKey
        );
      }
      return { ...prev, activityWeek: nextWeek };
    });
    notify(
      state.profile.addBurnedKcal && burnedKcal > 0
        ? `${workoutName} registado (+${burnedKcal} kcal na meta!)`
        : `${workoutName} registado`
    );
  }

  function handleSaveRules(updatedProfile: UserProfile) {
    setState((prev) => ({
      ...prev,
      profile: updatedProfile,
    }));
    if (authUser) {
      void syncProfileToCloud(authUser.id, updatedProfile);
    }
    notify("Plano, metas e regras atualizados");
  }

  function handleSaveReminders(nextReminders: MealReminder[]) {
    setState((prev) => ({
      ...prev,
      reminders: nextReminders,
    }));
    notify("Lembretes guardados");
  }

  function handleSaveGeminiKey(key: string) {
    const nextProfile: UserProfile = {
      ...state.profile,
      geminiApiKey: key,
    };
    setState((prev) => ({
      ...prev,
      profile: nextProfile,
    }));
    if (authUser) {
      void syncProfileToCloud(authUser.id, nextProfile);
    }
    notify(key ? "Chave pessoal Gemini guardada!" : "Chave Gemini removida");
  }

  async function handleSignOut() {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    notify("Sessão terminada");
  }

  function handleResetDemo() {
    const fresh = resetKaloState();
    setState(fresh);
    setSelectedDate(todayKey);
    notify("App reiniciada para o Onboarding");
  }

  const activeRemindersCount = state.reminders.filter((r) => r.enabled).length;

  // Render full-screen mandatory TMB/TDEE Onboarding before entering the app
  if (!clientReady || !state.profile.onboardingCompleted) {
    return (
      <>
        <OnboardingFlow
          initialProfile={state.profile}
          isAuthenticated={Boolean(authUser)}
          onComplete={handleCompleteOnboarding}
          onOpenSignIn={() => setAuthModalMode("signin")}
        />
        {authModalMode && (
          <AuthAccountModal
            initialMode={authModalMode}
            onClose={() => setAuthModalMode(null)}
            onSuccess={(info) => {
              if (!info.needsEmailConfirmation) {
                setAuthUser({ id: info.userId, email: info.email });
                void fetchUserCloudData(info.userId, info.email, {
                  ...state,
                  profile: {
                    ...state.profile,
                    name: info.displayName,
                    email: info.email,
                    geminiApiKey: info.geminiApiKey || state.profile.geminiApiKey,
                  },
                }).then((cloudState) => setState(cloudState));
                notify(`Bem-vindo, ${info.displayName}!`);
              }
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="kalo-viewport">
      <main className="kalo-shell">
        {bottomTab === "today" ? (
          <TodayLedgerCard
            profile={state.profile}
            selectedDate={selectedDate}
            todayKey={todayKey}
            loggedDatesSet={loggedDatesSet}
            onSelectDate={(dk) => setSelectedDate(dk)}
            meals={totals.dayMeals}
            mealTotals={totals.meals}
            drinkTotals={totals.drinks}
            effectiveGoal={effectiveGoal}
            activeRemindersCount={activeRemindersCount}
            onOpenReminders={() => setShowRemindersModal(true)}
            onOpenRules={() => setShowRulesModal(true)}
            onOpenAiCapture={openAiStudio}
            onQuickWater={() =>
              handleLogDrink({
                id: "water",
                name: "Água",
                label: "ÁGUA",
                volumeMl: 250,
                hydrationEfficiency: 1,
                caffeineMg: 0,
                liquidColor: "#0EA5E9",
                bgTint: "#E0F2FE",
                fillPercent: 34,
              })
            }
            onOpenBodyHydration={() => {
              setDeckTab("water");
              setBottomTab("body");
            }}
            onQuickSampleMeal={handleQuickSampleMeal}
            onUpdateMeal={handleUpdateMeal}
            onDuplicateMeal={handleDuplicateMeal}
            onSaveToPantry={handleSaveToPantry}
            onDeleteMeal={handleDeleteMeal}
          />
        ) : bottomTab === "body" ? (
          <BentoDeck
            activeTab={deckTab}
            onChangeTab={setDeckTab}
            weights={state.weights}
            latestWeight={totals.latestWeight}
            targetWeightKg={state.profile.targetWeightKg}
            weightDelta={totals.weightDelta}
            activityWeek={state.activityWeek}
            todayActivity={totals.todayActivity}
            avgSteps={totals.avgSteps}
            pantry={state.pantry}
            fasting={state.fasting}
            weeklyCalories={state.weeklyCalories}
            todayKcal={
              selectedDate === todayKey
                ? totals.meals.kcal
                : getDayTotals(state, todayKey, todayKey).meals.kcal
            }
            effectiveGoalTotal={effectiveGoal.total}
            drinks={totals.dayDrinks}
            drinkTotals={totals.drinks}
            waterGoalMl={state.profile.waterGoalMl}
            caffeineLimitMg={state.profile.caffeineLimitMg}
            onLogDrink={handleLogDrink}
            onDeleteDrink={handleDeleteDrink}
            onAddPantryItem={handleAddPantryItem}
            onDeletePantryItem={handleDeletePantryItem}
            onOpenRecipeBuilder={() => setShowRecipeModal(true)}
            onToggleFasting={handleToggleFasting}
            onChangeFastingTarget={handleChangeFastingTarget}
            onLogWeight={handleLogWeight}
            onLogWorkout={handleLogWorkout}
          />
        ) : (
          <ProfileView
            state={state}
            authUser={authUser}
            effectiveGoal={effectiveGoal}
            onOpenRules={() => setShowRulesModal(true)}
            onRedoOnboarding={() =>
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, onboardingCompleted: false },
              }))
            }
            onOpenReminders={() => setShowRemindersModal(true)}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onSignOut={() => void handleSignOut()}
            onSaveGeminiKey={handleSaveGeminiKey}
            onResetDemo={handleResetDemo}
          />
        )}

        {/* Dynamic Island Floating Command Dock + Signal Coral Shutter Orb */}
        <nav className="bottom-dock" aria-label="Navegação principal">
          <div className="dock-island">
            <button
              id="nav-today"
              type="button"
              className={`dock-nav-btn ${bottomTab === "today" ? "active" : ""}`}
              onClick={() => setBottomTab("today")}
            >
              <CalendarDays size={16} />
              <span>Diário</span>
            </button>

            <button
              id="nav-body"
              type="button"
              className={`dock-nav-btn ${bottomTab === "body" ? "active" : ""}`}
              onClick={() => setBottomTab("body")}
            >
              <Activity size={16} />
              <span>Corpo</span>
            </button>

            <button
              id="nav-profile"
              type="button"
              className={`dock-nav-btn ${bottomTab === "profile" ? "active" : ""}`}
              onClick={() => setBottomTab("profile")}
            >
              <User size={16} />
              <span>Perfil</span>
            </button>
          </div>

          <button
            id="btn-open-ai-logger"
            type="button"
            className="dock-shutter-orb"
            onClick={() => openAiStudio("camera")}
            aria-label="Abrir câmara, código de barras ou registo por voz"
            title="Câmara, Código de Barras & IA"
          >
            <Camera size={23} />
          </button>
        </nav>

        {showAiSheet && (
          <AiLoggerSheet
            geminiApiKey={state.profile.geminiApiKey}
            initialMode={aiInitialMode}
            onOpenAccount={() => {
              setShowAiSheet(false);
              if (authUser) {
                setBottomTab("profile");
              } else {
                setAuthModalMode("signup");
              }
            }}
            onClose={() => setShowAiSheet(false)}
            onConfirmMeal={handleConfirmAiMeal}
          />
        )}

        {showRulesModal && (
          <RulesOnboardingModal
            profile={state.profile}
            initialStep={1}
            onSave={handleSaveRules}
            onClose={() => setShowRulesModal(false)}
          />
        )}

        {showRemindersModal && (
          <RemindersModal
            reminders={state.reminders}
            onSave={handleSaveReminders}
            onNotifyToast={notify}
            onClose={() => setShowRemindersModal(false)}
          />
        )}

        {showRecipeModal && (
          <RecipeBuilderModal
            onSaveRecipe={handleSaveRecipe}
            onClose={() => setShowRecipeModal(false)}
          />
        )}

        {authModalMode && (
          <AuthAccountModal
            initialMode={authModalMode}
            onClose={() => setAuthModalMode(null)}
            onSuccess={(info) => {
              if (!info.needsEmailConfirmation) {
                setAuthUser({ id: info.userId, email: info.email });
                void fetchUserCloudData(info.userId, info.email, {
                  ...state,
                  profile: {
                    ...state.profile,
                    name: info.displayName,
                    email: info.email,
                    geminiApiKey: info.geminiApiKey || state.profile.geminiApiKey,
                  },
                }).then((cloudState) => setState(cloudState));
                notify(`Bem-vindo, ${info.displayName}!`);
              } else {
                setState((prev) => ({
                  ...prev,
                  profile: {
                    ...prev.profile,
                    name: info.displayName,
                    email: info.email,
                    geminiApiKey: info.geminiApiKey || prev.profile.geminiApiKey,
                  },
                }));
              }
            }}
          />
        )}

        {toast && (
          <div className="kalo-toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </main>
    </div>
  );
}
