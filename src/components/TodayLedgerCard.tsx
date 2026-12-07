"use client";

import {
  Barcode,
  Bell,
  BookmarkPlus,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  ImageIcon,
  Mic,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  calculateGoals,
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
  onOpenAiCapture: (mode: "camera" | "barcode" | "text") => void;
  onQuickWater: () => void;
  onQuickSampleMeal: () => void;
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
  onOpenAiCapture,
  onQuickWater,
  onQuickSampleMeal,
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
  const isOver = remainingKcal < 0;

  const ringRadius = 46;
  const ringCirc = 2 * Math.PI * ringRadius;
  const kcalRatio = Math.min(
    1,
    Math.max(0, mealTotals.kcal / Math.max(1, effectiveGoal.total))
  );
  const kcalDashOffset = ringCirc * (1 - kcalRatio);

  const waterRatio = Math.min(
    1,
    Math.max(0, drinkTotals.hydrationMl / Math.max(1, profile.waterGoalMl))
  );
  const waterDashOffset = ringCirc * (1 - waterRatio);

  const protPct = Math.min(
    100,
    Math.round((mealTotals.protein / Math.max(1, profile.proteinGoal)) * 100)
  );
  const carbsPct = Math.min(
    100,
    Math.round((mealTotals.carbs / Math.max(1, profile.carbsGoal)) * 100)
  );
  const fatPct = Math.min(
    100,
    Math.round((mealTotals.fat / Math.max(1, profile.fatGoal)) * 100)
  );

  const { bmr, tdee } = calculateGoals({
    sex: profile.sex,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: profile.currentWeightKg,
    activityLevel: profile.activityLevel,
    goalType: profile.goalType,
  });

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
        <KaloLogo size={30} showWordmark wordmarkTone="dark" />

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
            {activeRemindersCount > 0 && <span className="reminder-dot-badge" />}
          </button>
          <button
            id="btn-open-rules"
            type="button"
            className="icon-chip-light"
            onClick={onOpenRules}
            title="Configurar plano TMB/TDEE e regras"
          >
            <SlidersHorizontal size={13} />
            <span>Plano</span>
          </button>
        </div>
      </div>

      <section className="today-section" aria-label="Resumo diário">
        {/* Date & Streak header */}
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
            <span>{profile.streakDays}d</span>
          </div>
        </header>

        {/* Signature Deep Botanical Forest Hero Card */}
        {isWaterMode ? (
          <div className="forest-hero-card water-mode">
            <div className="hero-main-grid">
              <div className="energy-ring-wrap">
                <svg width="112" height="112" viewBox="0 0 112 112" aria-hidden="true">
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(250,247,242,0.12)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="#4FB3F6"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={waterDashOffset}
                    transform="rotate(-90 56 56)"
                  />
                </svg>
                <div className="energy-ring-center">
                  <span className="energy-ring-num mono">
                    {Math.round(waterRatio * 100)}%
                  </span>
                  <span className="energy-ring-lbl">Hidratação</span>
                </div>
              </div>

              <div className="hero-macros-col">
                <div className="hero-consumed-line">
                  <span>Hidratação efetiva</span>
                  <strong className="mono">
                    {drinkTotals.hydrationMl} / {profile.waterGoalMl} ml
                  </strong>
                </div>

                <div className="hero-macro-row">
                  <div className="hero-macro-labels">
                    <span>Ingestão total</span>
                    <span className="mono">
                      <strong>{drinkTotals.intakeMl}</strong> ml ({drinkTotals.count} bebidas)
                    </span>
                  </div>
                  <div className="hero-bar-track">
                    <div
                      className="hero-bar-fill water"
                      style={{ width: `${Math.round(waterRatio * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="hero-macro-row">
                  <div className="hero-macro-labels">
                    <span>Cafeína</span>
                    <span className="mono">
                      <strong>{drinkTotals.caffeineMg}</strong>/{profile.caffeineLimitMg} mg
                    </span>
                  </div>
                  <div className="hero-bar-track">
                    <div
                      className="hero-bar-fill carbs"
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
              </div>
            </div>
          </div>
        ) : (
          <div className="forest-hero-card">
            <div className="hero-main-grid">
              <div className="energy-ring-wrap">
                <svg width="112" height="112" viewBox="0 0 112 112" aria-hidden="true">
                  <defs>
                    <linearGradient id="kaloRingGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#E89B48" />
                      <stop offset="100%" stopColor="#E06D3B" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(250,247,242,0.12)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke={isOver ? "#FF7A6B" : "url(#kaloRingGrad)"}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={kcalDashOffset}
                    transform="rotate(-90 56 56)"
                    style={{ transition: "stroke-dashoffset 0.38s cubic-bezier(0.22,1,0.36,1)" }}
                  />
                </svg>
                <div className="energy-ring-center">
                  <span className={`energy-ring-num mono ${isOver ? "over" : ""}`}>
                    {Math.abs(remainingKcal)}
                  </span>
                  <span className="energy-ring-lbl">
                    {isOver ? "kcal acima" : "restantes"}
                  </span>
                </div>
              </div>

              <div className="hero-macros-col">
                <div className="hero-consumed-line">
                  <span>Consumidas</span>
                  <strong className="mono">
                    {mealTotals.kcal} / {effectiveGoal.total} kcal
                  </strong>
                </div>

                <div className="hero-macro-row">
                  <div className="hero-macro-labels">
                    <span>Proteína</span>
                    <span className="mono">
                      <strong>{mealTotals.protein}</strong>/{profile.proteinGoal}g
                    </span>
                  </div>
                  <div className="hero-bar-track">
                    <div
                      className="hero-bar-fill protein"
                      style={{ width: `${protPct}%` }}
                    />
                  </div>
                </div>

                <div className="hero-macro-row">
                  <div className="hero-macro-labels">
                    <span>Hidratos</span>
                    <span className="mono">
                      <strong>{mealTotals.carbs}</strong>/{profile.carbsGoal}g
                    </span>
                  </div>
                  <div className="hero-bar-track">
                    <div
                      className="hero-bar-fill carbs"
                      style={{ width: `${carbsPct}%` }}
                    />
                  </div>
                </div>

                <div className="hero-macro-row">
                  <div className="hero-macro-labels">
                    <span>Gorduras</span>
                    <span className="mono">
                      <strong>{mealTotals.fat}</strong>/{profile.fatGoal}g
                    </span>
                  </div>
                  <div className="hero-bar-track">
                    <div
                      className="hero-bar-fill fat"
                      style={{ width: `${fatPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="hero-footer-strip mono">
              <span className="hero-bonus-chip">
                TMB {bmr} · TDEE {tdee}
              </span>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {effectiveGoal.rolloverBonus > 0 && (
                  <span className="hero-bonus-chip rollover">
                    +{effectiveGoal.rolloverBonus} ontem
                  </span>
                )}
                {effectiveGoal.workoutBonus > 0 && (
                  <span className="hero-bonus-chip workout">
                    +{effectiveGoal.workoutBonus} treino
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 1-Tap Quick Capture Strip */}
        <div className="quick-capture-strip">
          <button
            id="quick-photo-ia"
            type="button"
            className="quick-capture-pill"
            onClick={() => onOpenAiCapture("camera")}
          >
            <span className="quick-capture-icon terracotta">
              <Camera size={15} />
            </span>
            <span>Foto IA</span>
          </button>

          <button
            id="quick-barcode"
            type="button"
            className="quick-capture-pill"
            onClick={() => onOpenAiCapture("barcode")}
          >
            <span className="quick-capture-icon forest">
              <Barcode size={15} />
            </span>
            <span>Cód. Barras</span>
          </button>

          <button
            id="quick-voice-text"
            type="button"
            className="quick-capture-pill"
            onClick={() => onOpenAiCapture("text")}
          >
            <span className="quick-capture-icon amber">
              <Mic size={15} />
            </span>
            <span>Voz / Texto</span>
          </button>

          <button
            id="quick-water-330"
            type="button"
            className="quick-capture-pill"
            onClick={onQuickWater}
          >
            <span className="quick-capture-icon blue">
              <Droplets size={15} />
            </span>
            <span>+Água</span>
          </button>
        </div>

        {/* Editorial Meals / Drinks Card */}
        <div className="journal-card">
          <div className="journal-card-head">
            <span className="journal-card-title">
              {isWaterMode ? "Bebidas de hoje" : "Refeições de hoje"}
            </span>
            <span className="journal-count mono">
              {isWaterMode ? `${drinks.length} registos` : `${meals.length} registos`}
            </span>
          </div>

          <div className="ledger-list">
            {isWaterMode ? (
              drinks.length === 0 ? (
                <div className="journal-empty">
                  <div className="journal-empty-title">Sem bebidas registadas</div>
                  <p className="journal-empty-desc">
                    Toca em Água, Café, Chá ou Sumo abaixo para acompanhar a tua
                    hidratação e cafeína.
                  </p>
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
                          style={{ color: "#86938C", padding: "2px 4px" }}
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
              <div className="journal-empty">
                <div className="journal-empty-title">O teu diário está pronto</div>
                <p className="journal-empty-desc">
                  Tira foto ao teu prato, lê um código de barras ou testa já com
                  um prato de exemplo.
                </p>
                <div className="journal-empty-actions">
                  <button
                    type="button"
                    className="empty-cta-primary"
                    onClick={() => onOpenAiCapture("camera")}
                  >
                    <Camera size={14} />
                    <span>Tirar primeira foto</span>
                  </button>
                  <button
                    type="button"
                    className="empty-cta-secondary"
                    onClick={onQuickSampleMeal}
                  >
                    <ImageIcon size={14} />
                    <span>Foto exemplo</span>
                  </button>
                </div>
              </div>
            ) : (
              meals.map((meal) => (
                <button
                  key={meal.id}
                  type="button"
                  className="ledger-row"
                  onClick={() => openMealEditor(meal)}
                >
                  {meal.photoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={meal.photoDataUrl}
                      alt={meal.title}
                      className="ledger-photo-thumb"
                    />
                  ) : (
                    <span
                      className="ledger-accent-bar"
                      style={{ background: meal.accentColor }}
                    />
                  )}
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
                        <strong>{meal.carbs}g</strong> H
                      </span>
                      <span>
                        <strong>{meal.fat}g</strong> G
                      </span>
                      <span>
                        <strong>{meal.protein}g</strong> P
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={14} color="#86938C" />
                </button>
              ))
            )}
          </div>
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
                  className="studio-tab"
                  style={{ height: 40, background: "#1A2D26", color: "#FAF7F2" }}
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
                    borderRadius: 10,
                    background: "rgba(214, 75, 69, 0.16)",
                    color: "#ffb4b0",
                    border: "1px solid rgba(214, 75, 69, 0.3)",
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
