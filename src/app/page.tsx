"use client";

import { CalendarDays, Sparkles, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AiLoggerSheet } from "@/components/AiLoggerSheet";
import { AuthAccountModal } from "@/components/AuthAccountModal";
import { BentoDeck } from "@/components/BentoDeck";
import { ProfileView } from "@/components/ProfileView";
import { RulesOnboardingModal } from "@/components/RulesOnboardingModal";
import { TodayLedgerCard } from "@/components/TodayLedgerCard";
import {
  createInitialState,
  getEffectiveKcalGoal,
  getTodayTotals,
} from "@/lib/nutrition";
import { loadKaloState, resetKaloState, saveKaloState } from "@/lib/storage";
import { getSupabaseClient } from "@/lib/supabase";
import {
  fetchUserCloudData,
  syncActivityToCloud,
  syncDrinkDeleteToCloud,
  syncDrinkInsertToCloud,
  syncMealDeleteToCloud,
  syncMealInsertToCloud,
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
  const hydratedRef = useRef(false);
  const [authUser, setAuthUser] = useState<{ id: string; email?: string } | null>(
    null
  );
  const [bottomTab, setBottomTab] = useState<BottomNavTab>("today");
  const [deckTab, setDeckTab] = useState<ActiveDeckTab>("overview");
  const [showAiSheet, setShowAiSheet] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"signup" | "signin" | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const stored = loadKaloState();
    setState(stored);
    hydratedRef.current = true;

    const supabase = getSupabaseClient();
    if (!supabase) return;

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
          const u = { id: session.user.id, email: session.user.email };
          setAuthUser(u);
        } else {
          setAuthUser(null);
        }
      }
    );

    return () => {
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
    }, 2600);
  }

  const totals = getTodayTotals(state);
  const effectiveGoal = getEffectiveKcalGoal(
    state.profile,
    totals.todayActivity.burnedKcal
  );

  function handleConfirmAiMeal(
    result: AiAnalysisResult,
    source: "photo" | "voice" | "text",
    photoDataUrl?: string
  ) {
    const nowTime = currentTimeHHMM();
    const tempMealId = `m-${Date.now()}`;
    const newMeal: MealEntry = {
      id: tempMealId,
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
        : `+${result.kcal} kcal adicionados a Hoje`
    );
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
    const tempMeal: MealEntry = {
      id: `m-${Date.now()}`,
      title: item.title,
      kcal: item.kcal,
      carbs: item.carbs,
      fat: item.fat,
      protein: item.protein,
      accentColor: item.accentColor,
      time: currentTimeHHMM(),
      source: "pantry",
      explanation: `Adicionado da Despensa (${item.serving}).`,
      ingredients: [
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
      void syncMealInsertToCloud(authUser.id, tempMeal);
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
        : "Jejum de 16h iniciado"
    );
  }

  function handleLogWeight(kg: number) {
    const todayStr = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const filtered = prev.weights.filter((w) => w.label !== "Hoje");
      const nextProfile = { ...prev.profile, currentWeightKg: kg };
      if (authUser) {
        void syncWeightToCloud(authUser.id, kg);
        void syncProfileToCloud(authUser.id, nextProfile);
      }
      return {
        ...prev,
        profile: nextProfile,
        weights: [...filtered, { date: todayStr, label: "Hoje", kg }],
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
          workoutName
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
    notify("Metas e regras atualizadas");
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
    notify("Dados de demonstração repostos");
  }

  return (
    <div className="kalo-viewport">
      <main className="kalo-shell">
        {bottomTab === "today" ? (
          <>
            <TodayLedgerCard
              profile={state.profile}
              activeTab={deckTab}
              meals={state.meals}
              drinks={state.drinks}
              mealTotals={totals.meals}
              drinkTotals={totals.drinks}
              effectiveGoal={effectiveGoal}
              onOpenRules={() => setShowRulesModal(true)}
              onDeleteMeal={handleDeleteMeal}
              onDeleteDrink={handleDeleteDrink}
            />

            <BentoDeck
              activeTab={deckTab}
              onChangeTab={setDeckTab}
              weights={state.weights}
              latestWeight={totals.latestWeight}
              weightDelta={totals.weightDelta}
              activityWeek={state.activityWeek}
              todayActivity={totals.todayActivity}
              avgSteps={totals.avgSteps}
              pantry={state.pantry}
              fasting={state.fasting}
              weeklyCalories={state.weeklyCalories}
              todayKcal={totals.meals.kcal}
              effectiveGoalTotal={effectiveGoal.total}
              hydrationRatio={
                totals.drinks.hydrationMl / Math.max(1, state.profile.waterGoalMl)
              }
              caffeineRatio={
                totals.drinks.caffeineMg /
                Math.max(1, state.profile.caffeineLimitMg)
              }
              onLogDrink={handleLogDrink}
              onAddPantryItem={handleAddPantryItem}
              onToggleFasting={handleToggleFasting}
              onLogWeight={handleLogWeight}
              onLogWorkout={handleLogWorkout}
            />
          </>
        ) : (
          <ProfileView
            state={state}
            authUser={authUser}
            effectiveGoal={effectiveGoal}
            onOpenRules={() => setShowRulesModal(true)}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onSignOut={() => void handleSignOut()}
            onSaveGeminiKey={handleSaveGeminiKey}
            onResetDemo={handleResetDemo}
          />
        )}

        {/* Frosted glass bottom navigation + AI Sparkle CTA */}
        <nav className="bottom-dock" aria-label="Navegação principal">
          <div className="dock-pill-nav">
            <button
              id="nav-today"
              type="button"
              className={`dock-nav-btn ${bottomTab === "today" ? "active" : ""}`}
              onClick={() => setBottomTab("today")}
            >
              <CalendarDays size={17} />
              <span>Hoje</span>
            </button>
            <button
              id="nav-profile"
              type="button"
              className={`dock-nav-btn ${bottomTab === "profile" ? "active" : ""}`}
              onClick={() => setBottomTab("profile")}
            >
              <User size={17} />
              <span>Perfil</span>
            </button>
          </div>

          <button
            id="btn-open-ai-logger"
            type="button"
            className="dock-ai-fab"
            onClick={() => setShowAiSheet(true)}
            aria-label="Registar comida com foto, voz ou texto"
            title="Registar comida com IA"
          >
            <Sparkles size={22} />
          </button>
        </nav>

        {showAiSheet && (
          <AiLoggerSheet
            geminiApiKey={state.profile.geminiApiKey}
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
            onSave={handleSaveRules}
            onClose={() => setShowRulesModal(false)}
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
