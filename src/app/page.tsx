"use client";

import { CalendarDays, Sparkles, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AiLoggerSheet } from "@/components/AiLoggerSheet";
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
import type {
  ActiveDeckTab,
  AiAnalysisResult,
  BottomNavTab,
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
  const [bottomTab, setBottomTab] = useState<BottomNavTab>("today");
  const [deckTab, setDeckTab] = useState<ActiveDeckTab>("overview");
  const [showAiSheet, setShowAiSheet] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const stored = loadKaloState();
    setState(stored);
    hydratedRef.current = true;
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
    const newMeal: MealEntry = {
      id: `m-${Date.now()}`,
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

    setState((prev) => {
      const nextDrinks = result.detectedDrink
        ? [
            ...prev.drinks,
            {
              id: `d-${Date.now()}`,
              name: result.detectedDrink.name,
              volumeMl: result.detectedDrink.volumeMl,
              hydrationEfficiency: result.detectedDrink.hydrationEfficiency,
              caffeineMg: result.detectedDrink.caffeineMg,
              color: result.detectedDrink.color,
              time: nowTime,
            },
          ]
        : prev.drinks;

      return {
        ...prev,
        meals: [...prev.meals, newMeal],
        drinks: nextDrinks,
      };
    });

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
    notify("Refeição removida");
  }

  function handleLogDrink(preset: DrinkPreset) {
    setState((prev) => ({
      ...prev,
      drinks: [
        ...prev.drinks,
        {
          id: `d-${Date.now()}`,
          name: preset.name,
          volumeMl: preset.volumeMl,
          hydrationEfficiency: preset.hydrationEfficiency,
          caffeineMg: preset.caffeineMg,
          color: preset.liquidColor,
          time: currentTimeHHMM(),
        },
      ],
    }));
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
    notify("Bebida removida");
  }

  function handleAddPantryItem(item: PantryItem) {
    setState((prev) => ({
      ...prev,
      meals: [
        ...prev.meals,
        {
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
        },
      ],
    }));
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
      return {
        ...prev,
        profile: { ...prev.profile, currentWeightKg: kg },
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
    notify("Metas e regras atualizadas");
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
            effectiveGoal={effectiveGoal}
            onOpenRules={() => setShowRulesModal(true)}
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

        {toast && (
          <div className="kalo-toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </main>
    </div>
  );
}
