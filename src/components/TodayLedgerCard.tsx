"use client";

import {
  Bell,
  BookmarkPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  ensureIngredientDensity,
  formatDateHeading,
  sumIngredients,
} from "@/lib/nutrition";
import type {
  ActiveDeckTab,
  DrinkLog,
  MealEntry,
  MealIngredient,
  UserProfile,
} from "@/types/kalo";
import { IngredientEditorList } from "./IngredientEditorList";
import { KaloLogo } from "./KaloLogo";

interface TodayLedgerCardProps {
  profile: UserProfile;
  activeTab: ActiveDeckTab;
  selectedDate: string;
  todayKey: string;
  onShiftDate: (delta: number) => void;
  onJumpToday: () => void;
  meals: MealEntry[];
  drinks: DrinkLog[];
  mealTotals: { kcal: number; carbs: number; fat: number; protein: number };
  drinkTotals: {
    hydrationMl: number;
    intakeMl: number;
    caffeineMg: number;
    count: number;
  };
  effectiveGoal: {
    total: number;
    base: number;
    rolloverBonus: number;
    workoutBonus: number;
  };
  activeRemindersCount: number;
  onOpenReminders: () => void;
  onOpenRules: () => void;
  onUpdateMeal: (meal: MealEntry) => void;
  onSaveToPantry: (meal: MealEntry) => void;
  onDeleteMeal: (id: string) => void;
  onDeleteDrink: (id: string) => void;
}

export function TodayLedgerCard({
  profile,
  activeTab,
  selectedDate,
  todayKey,
  onShiftDate,
  onJumpToday,
  meals,
  drinks,
  mealTotals,
  drinkTotals,
  effectiveGoal,
  activeRemindersCount,
  onOpenReminders,
  onOpenRules,
  onUpdateMeal,
  onSaveToPantry,
  onDeleteMeal,
  onDeleteDrink,
}: TodayLedgerCardProps) {
  const [editingMeal, setEditingMeal] = useState<MealEntry | null>(null);

  const isWaterMode = activeTab === "water";
  const isFastingMode = activeTab === "fasting";
  const isToday = selectedDate === todayKey;
  const headingLabel = formatDateHeading(selectedDate, todayKey);

  const remainingKcal = effectiveGoal.total - mealTotals.kcal;
  const remainingProtein = Math.max(0, profile.proteinGoal - mealTotals.protein);

  const kcalPct = Math.min(100, Math.round((mealTotals.kcal / Math.max(1, effectiveGoal.total)) * 100));
  const carbsPct = Math.min(100, Math.round((mealTotals.carbs / Math.max(1, profile.carbsGoal)) * 100));
  const protPct = Math.min(100, Math.round((mealTotals.protein / Math.max(1, profile.proteinGoal)) * 100));
  const fatPct = Math.min(100, Math.round((mealTotals.fat / Math.max(1, profile.fatGoal)) * 100));

  function openMealEditor(meal: MealEntry) {
    const normalizedIngredients =
      meal.ingredients.length > 0
        ? meal.ingredients.map((i) => ensureIngredientDensity(i))
        : [
            ensureIngredientDensity({
              id: `ing-${meal.id}`,
              name: meal.title,
              grams: 200,
              kcal: meal.kcal,
              carbs: meal.carbs,
              fat: meal.fat,
              protein: meal.protein,
            }),
          ];
    setEditingMeal({ ...meal, ingredients: normalizedIngredients });
  }

  function handleEditIngredients(nextIngredients: MealIngredient[]) {
    if (!editingMeal) return;
    const sums = sumIngredients(nextIngredients);
    setEditingMeal({
      ...editingMeal,
      ingredients: nextIngredients,
      kcal: sums.kcal,
      carbs: sums.carbs,
      fat: sums.fat,
      protein: sums.protein,
    });
  }

  return (
    <>
      <div className="kalo-topbar">
        <div className="brand-lockup">
          <KaloLogo size={26} />
          <span className="brand-name">Kalo</span>
        </div>

        <div className="topbar-actions">
          {!isToday && (
            <button
              type="button"
              className="icon-chip-light"
              onClick={onJumpToday}
            >
              <span>Hoje</span>
            </button>
          )}
          <button
            id="btn-open-reminders"
            type="button"
            className="icon-chip-light"
            onClick={onOpenReminders}
            title="Lembretes de refeições"
            aria-label="Lembretes de refeições"
          >
            <Bell size={13} />
            {activeRemindersCount > 0 && (
              <span className="reminder-dot-badge" />
            )}
          </button>
          <button
            id="btn-open-rules"
            type="button"
            className="icon-chip-light"
            onClick={onOpenRules}
            title="Configurar objetivo, metas e regras"
          >
            <SlidersHorizontal size={13} />
            <span>Objetivo</span>
          </button>
        </div>
      </div>

      <section className="paper-card" aria-label="Resumo do dia">
        <header className="ledger-header">
          <div className="ledger-title-group">
            <button
              type="button"
              className="date-nav-btn"
              onClick={() => onShiftDate(-1)}
              aria-label="Dia anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <h1 className="ledger-title">{headingLabel}</h1>
            {isWaterMode && <span className="ledger-mode-tag water">Água</span>}
            {isFastingMode && <span className="ledger-mode-tag fasting">Jejum</span>}
            <button
              type="button"
              className="date-nav-btn"
              onClick={() => onShiftDate(1)}
              disabled={isToday}
              aria-label="Dia seguinte"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="streak-pill mono" title="Dias consecutivos">
            <Flame size={14} fill="currentColor" />
            <span>{profile.streakDays}</span>
          </div>
        </header>

        {isWaterMode ? (
          <div className="metric-grid">
            <div className="metric-tile">
              <span className="metric-label">Hidratação</span>
              <span className="metric-value mono">
                {drinkTotals.hydrationMl}
                <span className="metric-denom">/{profile.waterGoalMl}</span>
              </span>
              <div className="metric-bar">
                <div
                  className="metric-bar-fill blue"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (drinkTotals.hydrationMl / Math.max(1, profile.waterGoalMl)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
            <div className="metric-tile">
              <span className="metric-label">Ingestão</span>
              <span className="metric-value mono">{drinkTotals.intakeMl}</span>
              <span className="metric-denom mono">ml total</span>
            </div>
            <div className="metric-tile">
              <span className="metric-label">Cafeína</span>
              <span className="metric-value mono">
                {drinkTotals.caffeineMg}
                <span className="metric-denom">/{profile.caffeineLimitMg}</span>
              </span>
              <div className="metric-bar">
                <div
                  className="metric-bar-fill amber"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (drinkTotals.caffeineMg / Math.max(1, profile.caffeineLimitMg)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
            <div className="metric-tile">
              <span className="metric-label">Bebidas</span>
              <span className="metric-value mono">{drinkTotals.count}</span>
              <span className="metric-denom">registadas</span>
            </div>
          </div>
        ) : (
          <>
            <div className="metric-grid">
              <div className="metric-tile">
                <span className="metric-label">Kcal</span>
                <span className="metric-value mono">
                  {mealTotals.kcal}
                  <span className="metric-denom">/{effectiveGoal.total}</span>
                </span>
                <div className="metric-bar">
                  <div
                    className={`metric-bar-fill ${
                      remainingKcal < 0 ? "over" : "dark"
                    }`}
                    style={{ width: `${kcalPct}%` }}
                  />
                </div>
              </div>
              <div className="metric-tile">
                <span className="metric-label">Hidratos</span>
                <span className="metric-value mono">
                  {mealTotals.carbs}
                  <span className="metric-denom">/{profile.carbsGoal}</span>
                </span>
                <div className="metric-bar">
                  <div
                    className="metric-bar-fill amber"
                    style={{ width: `${carbsPct}%` }}
                  />
                </div>
              </div>
              <div className="metric-tile">
                <span className="metric-label">
                  Proteína <span className="metric-dot" />
                </span>
                <span className="metric-value mono">
                  {mealTotals.protein}
                  <span className="metric-denom">/{profile.proteinGoal}</span>
                </span>
                <div className="metric-bar">
                  <div
                    className="metric-bar-fill green"
                    style={{ width: `${protPct}%` }}
                  />
                </div>
              </div>
              <div className="metric-tile">
                <span className="metric-label">Gorduras</span>
                <span className="metric-value mono">
                  {mealTotals.fat}
                  <span className="metric-denom">/{profile.fatGoal}</span>
                </span>
                <div className="metric-bar">
                  <div
                    className="metric-bar-fill blue"
                    style={{ width: `${fatPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="remaining-strip">
              <span
                className={`remaining-text mono ${remainingKcal < 0 ? "over" : ""}`}
              >
                {remainingKcal >= 0
                  ? `Restam ${remainingKcal} kcal · ${remainingProtein}g proteína`
                  : `Acima da meta em ${Math.abs(remainingKcal)} kcal`}
              </span>
              <div className="goal-bonus-strip" style={{ marginBottom: 0 }}>
                {effectiveGoal.rolloverBonus > 0 && (
                  <span className="goal-bonus-chip rollover mono">
                    +{effectiveGoal.rolloverBonus} ontem
                  </span>
                )}
                {effectiveGoal.workoutBonus > 0 && (
                  <span className="goal-bonus-chip workout mono">
                    +{effectiveGoal.workoutBonus} treino
                  </span>
                )}
              </div>
            </div>
          </>
        )}

        <div className="ledger-list">
          {isWaterMode ? (
            drinks.length === 0 ? (
              <div className="ledger-empty">
                Sem bebidas neste dia. Toca num dos cartões abaixo para registar.
              </div>
            ) : (
              drinks.map((drink) => (
                <div key={drink.id} className="ledger-row">
                  <span
                    className="ledger-drink-pill"
                    style={{ background: drink.color }}
                  />
                  <div className="ledger-row-body">
                    <div className="ledger-row-top">
                      <span className="ledger-item-title">{drink.name}</span>
                      <button
                        type="button"
                        onClick={() => onDeleteDrink(drink.id)}
                        title="Remover bebida"
                        style={{ color: "#9ca0a8", padding: "2px 4px" }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="ledger-item-sub mono">
                      <span>
                        <strong>{drink.volumeMl}</strong> ml
                      </span>
                      <span>
                        <strong>{Math.round(drink.hydrationEfficiency * 100)}%</strong>{" "}
                        hidratação
                      </span>
                      {drink.caffeineMg > 0 && (
                        <span>
                          <strong>{drink.caffeineMg}</strong> mg cafeína
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )
          ) : meals.length === 0 ? (
            <div className="ledger-empty">
              Ainda não registaste refeições neste dia. Toca no botão ✨ para
              tirar uma foto, falar ou procurar um produto embalado.
            </div>
          ) : (
            meals.map((meal) => (
              <button
                key={meal.id}
                type="button"
                className="ledger-row"
                onClick={() => openMealEditor(meal)}
              >
                <span
                  className="ledger-accent-bar"
                  style={{ background: meal.accentColor }}
                />
                <div className="ledger-row-body">
                  <div className="ledger-row-top">
                    <span className="ledger-item-title">{meal.title}</span>
                    <span className="ledger-item-time mono">{meal.time}</span>
                  </div>
                  <div className="ledger-item-sub mono">
                    <span>
                      <strong>{meal.kcal}</strong> kcal
                    </span>
                    <span>
                      <strong>{meal.carbs}g</strong> hidratos
                    </span>
                    <span>
                      <strong>{meal.fat}g</strong> gordura
                    </span>
                    <span>
                      <strong>{meal.protein}g</strong> proteína
                    </span>
                  </div>
                </div>
                {meal.photoDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={meal.photoDataUrl}
                    alt={meal.title}
                    className="ledger-photo-thumb"
                  />
                )}
              </button>
            ))
          )}
        </div>

        <div className="ai-disclaimer">
          <Sparkles size={11} />
          <span>Toca numa refeição para corrigir gramas ou guardar na Despensa.</span>
        </div>
      </section>

      {/* Editable Meal Detail Sheet */}
      {editingMeal && (
        <div
          className="sheet-backdrop"
          onClick={() => setEditingMeal(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Editar ${editingMeal.title}`}
        >
          <div className="ai-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-top-bar">
              <div className="sheet-title-badge" style={{ flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: editingMeal.accentColor,
                    flexShrink: 0,
                  }}
                />
                <input
                  className="inline-title-input"
                  value={editingMeal.title}
                  onChange={(e) =>
                    setEditingMeal({ ...editingMeal, title: e.target.value })
                  }
                  aria-label="Nome da refeição"
                />
              </div>
              <button
                type="button"
                className="sheet-close-btn"
                onClick={() => setEditingMeal(null)}
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>

            {editingMeal.photoDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={editingMeal.photoDataUrl}
                alt={editingMeal.title}
                className="sheet-photo-preview"
              />
            )}

            <div className="ai-macros-summary mono">
              <span>
                <strong>{editingMeal.kcal}</strong> kcal
              </span>
              <span>
                <strong>{editingMeal.carbs}g</strong> hidratos
              </span>
              <span>
                <strong>{editingMeal.fat}g</strong> gordura
              </span>
              <span>
                <strong>{editingMeal.protein}g</strong> proteína
              </span>
            </div>

            <IngredientEditorList
              ingredients={editingMeal.ingredients}
              onChange={handleEditIngredients}
            />

            <div className="meal-edit-actions">
              <button
                type="button"
                className="primary-cta-btn"
                style={{
                  marginTop: 0,
                  height: 44,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
                onClick={() => {
                  onUpdateMeal(editingMeal);
                  setEditingMeal(null);
                }}
              >
                <Check size={16} strokeWidth={2.5} />
                <span>Guardar alterações</span>
              </button>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button
                  type="button"
                  className="deck-pill"
                  style={{ justifyContent: "center", height: 40 }}
                  onClick={() => {
                    onSaveToPantry(editingMeal);
                  }}
                >
                  <BookmarkPlus size={14} />
                  <span>Guardar Despensa</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onDeleteMeal(editingMeal.id);
                    setEditingMeal(null);
                  }}
                  style={{
                    height: 40,
                    borderRadius: 999,
                    background: "rgba(239, 91, 91, 0.14)",
                    color: "#ff9b9b",
                    border: "1px solid rgba(239, 91, 91, 0.28)",
                    fontWeight: 700,
                    fontSize: "0.78rem",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <Trash2 size={14} />
                  <span>Remover</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
