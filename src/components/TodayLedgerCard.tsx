"use client";

import { Flame, Sparkles, SlidersHorizontal, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { ActiveDeckTab, DrinkLog, MealEntry, UserProfile } from "@/types/kalo";
import { KaloLogo } from "./KaloLogo";

interface TodayLedgerCardProps {
  profile: UserProfile;
  activeTab: ActiveDeckTab;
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
  onOpenRules: () => void;
  onDeleteMeal: (id: string) => void;
  onDeleteDrink: (id: string) => void;
}

export function TodayLedgerCard({
  profile,
  activeTab,
  meals,
  drinks,
  mealTotals,
  drinkTotals,
  effectiveGoal,
  onOpenRules,
  onDeleteMeal,
  onDeleteDrink,
}: TodayLedgerCardProps) {
  const [selectedMeal, setSelectedMeal] = useState<MealEntry | null>(null);

  const isWaterMode = activeTab === "water";
  const isFastingMode = activeTab === "fasting";

  return (
    <>
      <div className="kalo-topbar">
        <div className="brand-lockup">
          <KaloLogo size={24} />
          <span className="brand-name">Kalo</span>
        </div>

        <div className="topbar-actions">
          <button
            id="btn-open-rules"
            type="button"
            className="icon-chip-light"
            onClick={onOpenRules}
            title="Configurar metas e regras"
          >
            <SlidersHorizontal size={13} />
            <span>Regras</span>
          </button>
        </div>
      </div>

      <section className="paper-card" aria-label="Resumo de hoje">
        <header className="ledger-header">
          <div className="ledger-title-group">
            <h1 className="ledger-title">Hoje</h1>
            {isWaterMode && <span className="ledger-mode-tag water">Água</span>}
            {isFastingMode && <span className="ledger-mode-tag fasting">Jejum</span>}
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
            </div>
            <div className="metric-tile">
              <span className="metric-label">Ingestão</span>
              <span className="metric-value mono">{drinkTotals.intakeMl}</span>
            </div>
            <div className="metric-tile">
              <span className="metric-label">Cafeína</span>
              <span className="metric-value mono">
                {drinkTotals.caffeineMg}
                <span className="metric-denom">/{profile.caffeineLimitMg}</span>
              </span>
            </div>
            <div className="metric-tile">
              <span className="metric-label">Bebidas</span>
              <span className="metric-value mono">{drinkTotals.count}</span>
            </div>
          </div>
        ) : (
          <div className="metric-grid">
            <div className="metric-tile">
              <span className="metric-label">Kcal</span>
              <span className="metric-value mono">
                {mealTotals.kcal}
                <span className="metric-denom">/{effectiveGoal.total}</span>
              </span>
            </div>
            <div className="metric-tile">
              <span className="metric-label">Hidratos</span>
              <span className="metric-value mono">
                {mealTotals.carbs}
                <span className="metric-denom">/{profile.carbsGoal}</span>
              </span>
            </div>
            <div className="metric-tile">
              <span className="metric-label">
                Proteína <span className="metric-dot" />
              </span>
              <span className="metric-value mono">
                {mealTotals.protein}
                <span className="metric-denom">/{profile.proteinGoal}</span>
              </span>
            </div>
            <div className="metric-tile">
              <span className="metric-label">Gorduras</span>
              <span className="metric-value mono">
                {mealTotals.fat}
                <span className="metric-denom">/{profile.fatGoal}</span>
              </span>
            </div>
          </div>
        )}

        {!isWaterMode &&
          (effectiveGoal.rolloverBonus > 0 || effectiveGoal.workoutBonus > 0) && (
            <div className="goal-bonus-strip">
              {effectiveGoal.rolloverBonus > 0 && (
                <span className="goal-bonus-chip rollover mono">
                  +{effectiveGoal.rolloverBonus} kcal de ontem
                </span>
              )}
              {effectiveGoal.workoutBonus > 0 && (
                <span className="goal-bonus-chip workout mono">
                  +{effectiveGoal.workoutBonus} kcal de treino
                </span>
              )}
            </div>
          )}

        <div className="ledger-list">
          {isWaterMode ? (
            drinks.length === 0 ? (
              <div className="ledger-empty">
                Ainda sem bebidas hoje. Toca num dos cartões abaixo para registar.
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
              Ainda não registaste refeições hoje. Toca no botão ✨ para tirar uma
              foto ou descrever o que comeste.
            </div>
          ) : (
            meals.map((meal) => (
              <button
                key={meal.id}
                type="button"
                className="ledger-row"
                onClick={() => setSelectedMeal(meal)}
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
          <span>Os valores são estimados por IA, apenas para fins informativos.</span>
        </div>
      </section>

      {selectedMeal && (
        <div
          className="sheet-backdrop"
          onClick={() => setSelectedMeal(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedMeal.title}
        >
          <div className="ai-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-top-bar">
              <div className="sheet-title-badge">
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: selectedMeal.accentColor,
                  }}
                />
                <span>{selectedMeal.title}</span>
              </div>
              <button
                type="button"
                className="sheet-close-btn"
                onClick={() => setSelectedMeal(null)}
              >
                <X size={16} />
              </button>
            </div>

            {selectedMeal.photoDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={selectedMeal.photoDataUrl}
                alt={selectedMeal.title}
                className="sheet-photo-preview"
              />
            )}

            {selectedMeal.explanation && (
              <p className="ai-response-block">{selectedMeal.explanation}</p>
            )}

            <div className="ai-macros-summary mono">
              <span>
                <strong>{selectedMeal.kcal}</strong> kcal
              </span>
              <span>
                <strong>{selectedMeal.carbs}g</strong> hidratos
              </span>
              <span>
                <strong>{selectedMeal.fat}g</strong> gordura
              </span>
              <span>
                <strong>{selectedMeal.protein}g</strong> proteína
              </span>
            </div>

            {selectedMeal.ingredients.length > 0 && (
              <div className="ingredients-list">
                {selectedMeal.ingredients.map((ing) => (
                  <div key={ing.id} className="ingredient-row">
                    <span className="ingredient-name">{ing.name}</span>
                    <span className="ingredient-grams mono">
                      {ing.grams} g · {ing.kcal} kcal
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onDeleteMeal(selectedMeal.id);
                setSelectedMeal(null);
              }}
              style={{
                width: "100%",
                height: 44,
                borderRadius: 14,
                background: "rgba(239, 91, 91, 0.16)",
                color: "#ff9b9b",
                border: "1px solid rgba(239, 91, 91, 0.3)",
                fontWeight: 700,
                fontSize: "0.84rem",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 7,
              }}
            >
              <Trash2 size={15} />
              <span>Remover refeição de hoje</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
