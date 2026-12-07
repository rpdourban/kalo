"use client";

import {
  Barcode,
  Bell,
  BookmarkPlus,
  Camera,
  Check,
  ChevronRight,
  Coffee,
  CopyPlus,
  Droplets,
  Flame,
  ImageIcon,
  Mic,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  calculateGoals,
  ensureIngredientDensity,
  formatDateHeading,
  shiftDateKey,
  sumIngredients,
} from "@/lib/nutrition";
import type {
  ActiveDeckTab,
  DrinkLog,
  MealEntry,
  MealIngredient,
  UserProfile,
} from "@/types/kalo";
import { AnimatedNumber } from "./AnimatedNumber";
import { IngredientEditorList } from "./IngredientEditorList";
import { KaloLogo } from "./KaloLogo";

const PT_SHORT_DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function getMealTimeIcon(time: string) {
  const hour = parseInt(time.split(":")[0] || "12", 10);
  if (hour < 11) return { Icon: Sunrise, bg: "#FEF3E2", color: "#C8761A" };
  if (hour < 15) return { Icon: Sun, bg: "#E9F5EC", color: "#2F7D4C" };
  if (hour < 19) return { Icon: Coffee, bg: "#F4ECE4", color: "#8F4F24" };
  return { Icon: Moon, bg: "#ECEFF8", color: "#3C5799" };
}

interface TodayLedgerCardProps {
  profile: UserProfile;
  activeTab: ActiveDeckTab;
  selectedDate: string;
  todayKey: string;
  loggedDatesSet: Set<string>;
  onSelectDate: (dateKey: string) => void;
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
  onDuplicateMeal: (meal: MealEntry) => void;
  onSaveToPantry: (meal: MealEntry) => void;
  onDeleteMeal: (id: string) => void;
  onDeleteDrink: (id: string) => void;
}

export function TodayLedgerCard({
  profile,
  activeTab,
  selectedDate,
  todayKey,
  loggedDatesSet,
  onSelectDate,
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
  onDuplicateMeal,
  onSaveToPantry,
  onDeleteMeal,
  onDeleteDrink,
}: TodayLedgerCardProps) {
  const [editingMeal, setEditingMeal] = useState<MealEntry | null>(null);
  const [ringDisplayMode, setRingDisplayMode] = useState<
    "remaining" | "consumed" | "percent"
  >("remaining");

  const isWaterMode = activeTab === "water";
  const isFastingMode = activeTab === "fasting";
  const isToday = selectedDate === todayKey;
  const headingLabel = formatDateHeading(selectedDate, todayKey);

  const remainingKcal = effectiveGoal.total - mealTotals.kcal;
  const remainingProtein = Math.max(0, profile.proteinGoal - mealTotals.protein);
  const isOver = remainingKcal < 0;

  // Build interactive 7-day calendar strip ending on todayKey
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }).map((_, idx) => {
      const dateKey = shiftDateKey(todayKey, idx - 6);
      const [y, m, d] = dateKey.split("-").map(Number);
      const dow = new Date(y, (m || 1) - 1, d || 1).getDay();
      return {
        dateKey,
        dayName: PT_SHORT_DAYS[dow] || "",
        dayNum: d || 1,
        isToday: dateKey === todayKey,
        isSelected: dateKey === selectedDate,
        hasLogs: loggedDatesSet.has(dateKey),
      };
    });
  }, [todayKey, selectedDate, loggedDatesSet]);

  // Smart coach subtitle
  const coachInsight = useMemo(() => {
    if (isWaterMode) {
      const remMl = Math.max(0, profile.waterGoalMl - drinkTotals.hydrationMl);
      return remMl === 0
        ? "Hidratação diária concluída — excelente ritmo!"
        : `Faltam ${remMl} ml para atingires a tua meta de hidratação.`;
    }
    if (meals.length === 0) {
      return profile.name
        ? `Olá ${profile.name} — fotografa a tua primeira refeição de ${headingLabel.toLowerCase()}.`
        : "Fotografa a tua primeira refeição para começar o dia.";
    }
    if (isOver) {
      return `Ultrapassaste em ${Math.abs(remainingKcal)} kcal — amanhã reequilibramos.`;
    }
    if (remainingProtein === 0 && remainingKcal <= 250) {
      return "Meta de proteína batida e calorias no ponto certo!";
    }
    if (remainingProtein > 0) {
      return `Faltam ${remainingKcal} kcal e ${remainingProtein}g de proteína para fechar o dia.`;
    }
    return `Proteína cumprida! Ainda tens ${remainingKcal} kcal livres hoje.`;
  }, [
    isWaterMode,
    profile.waterGoalMl,
    profile.name,
    drinkTotals.hydrationMl,
    meals.length,
    headingLabel,
    isOver,
    remainingKcal,
    remainingProtein,
  ]);

  // Precision Energy Ring geometry (124x124, r=50)
  const ringRadius = 50;
  const ringCirc = 2 * Math.PI * ringRadius;
  const kcalRatio = Math.min(
    1,
    Math.max(0, mealTotals.kcal / Math.max(1, effectiveGoal.total))
  );
  const kcalPct = Math.round(
    (mealTotals.kcal / Math.max(1, effectiveGoal.total)) * 100
  );
  const kcalDashOffset = ringCirc * (1 - kcalRatio);

  // Tip dot coordinates on the circular arc (starting at -90deg)
  const tipAngleRad = (-90 + kcalRatio * 360) * (Math.PI / 180);
  const tipX = 62 + ringRadius * Math.cos(tipAngleRad);
  const tipY = 62 + ringRadius * Math.sin(tipAngleRad);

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

  // Calorie macro split ribbon
  const macroKcalSum = Math.max(
    1,
    mealTotals.protein * 4 + mealTotals.carbs * 4 + mealTotals.fat * 9
  );
  const protShare = Math.round(((mealTotals.protein * 4) / macroKcalSum) * 100);
  const carbsShare = Math.round(((mealTotals.carbs * 4) / macroKcalSum) * 100);
  const fatShare = Math.max(0, 100 - protShare - carbsShare);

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

  function cycleRingDisplay() {
    setRingDisplayMode((prev) =>
      prev === "remaining"
        ? "consumed"
        : prev === "consumed"
          ? "percent"
          : "remaining"
    );
  }

  return (
    <>
      <div className="kalo-topbar">
        <KaloLogo size={31} showWordmark wordmarkTone="dark" />

        <div className="topbar-actions">
          <div className="streak-pill mono" title="Dias consecutivos">
            <Flame size={13} fill="currentColor" />
            <span>{profile.streakDays}d</span>
          </div>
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
        {/* Editorial Heading + Live Coach Pulse */}
        <header className="editorial-day-head">
          <div className="editorial-title-row">
            <h1 className="ledger-title">{headingLabel}</h1>
            {isWaterMode && <span className="ledger-mode-tag water">Água</span>}
            {isFastingMode && <span className="ledger-mode-tag fasting">Jejum</span>}
            {!isToday && (
              <button
                type="button"
                className="jump-today-pill"
                onClick={() => onSelectDate(todayKey)}
              >
                Voltar a Hoje
              </button>
            )}
          </div>
          <p className="coach-pulse-line">
            <Sparkles size={12} color="#D96838" style={{ flexShrink: 0 }} />
            <span>{coachInsight}</span>
          </p>
        </header>

        {/* Interactive 7-Day Calendar Ribbon */}
        <div className="week-ribbon" role="tablist" aria-label="Selecionar dia">
          {weekDays.map((d) => (
            <button
              key={d.dateKey}
              type="button"
              role="tab"
              aria-selected={d.isSelected}
              className={`week-day-pill ${d.isSelected ? "selected" : ""} ${
                d.isToday ? "is-today" : ""
              }`}
              onClick={() => onSelectDate(d.dateKey)}
            >
              <span className="week-day-name">{d.dayName}</span>
              <span className="week-day-num mono">{d.dayNum}</span>
              <span
                className={`week-day-dot ${d.hasLogs ? "logged" : ""}`}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>

        {/* Flagship Deep Botanical Forest Vitality Card */}
        {isWaterMode ? (
          <div className="forest-hero-card water-mode reveal-stagger-1">
            <div className="hero-ambient-glow water" aria-hidden="true" />
            <div className="hero-main-grid">
              <div className="energy-ring-wrap">
                <svg width="124" height="124" viewBox="0 0 124 124" aria-hidden="true">
                  <circle
                    cx="62"
                    cy="62"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(250,247,242,0.12)"
                    strokeWidth="9.5"
                  />
                  <circle
                    cx="62"
                    cy="62"
                    r={ringRadius}
                    fill="none"
                    stroke="#56BAF8"
                    strokeWidth="9.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={waterDashOffset}
                    transform="rotate(-90 62 62)"
                    style={{ transition: "stroke-dashoffset 0.45s cubic-bezier(0.22,1,0.36,1)" }}
                  />
                </svg>
                <div className="energy-ring-center">
                  <span className="energy-ring-num mono">
                    <AnimatedNumber value={Math.round(waterRatio * 100)} />%
                  </span>
                  <span className="energy-ring-lbl">Hidratação</span>
                </div>
              </div>

              <div className="hero-macros-col">
                <div className="hero-consumed-line">
                  <span>Hidratação efetiva</span>
                  <strong className="mono">
                    <AnimatedNumber value={drinkTotals.hydrationMl} /> /{" "}
                    {profile.waterGoalMl} ml
                  </strong>
                </div>

                <div className="hero-macro-row">
                  <div className="hero-macro-labels">
                    <span>Ingestão total</span>
                    <span className="mono">
                      <strong>
                        <AnimatedNumber value={drinkTotals.intakeMl} />
                      </strong>{" "}
                      ml ({drinkTotals.count})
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
                      <strong>
                        <AnimatedNumber value={drinkTotals.caffeineMg} />
                      </strong>
                      /{profile.caffeineLimitMg} mg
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
          <div className="forest-hero-card reveal-stagger-1">
            <div className="hero-ambient-glow" aria-hidden="true" />
            <div className="hero-main-grid">
              <button
                type="button"
                className="energy-ring-wrap energy-ring-btn"
                onClick={cycleRingDisplay}
                title="Toca para alternar Restantes / Consumidas / %"
              >
                <svg width="124" height="124" viewBox="0 0 124 124" aria-hidden="true">
                  <defs>
                    <linearGradient id="kaloRingGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#F0AE5A" />
                      <stop offset="55%" stopColor="#E06D3B" />
                      <stop offset="100%" stopColor="#D95736" />
                    </linearGradient>
                  </defs>
                  {/* Precision dial ticks */}
                  <circle
                    cx="62"
                    cy="62"
                    r="58"
                    fill="none"
                    stroke="rgba(250,247,242,0.1)"
                    strokeWidth="1.5"
                    strokeDasharray="2 7"
                  />
                  {/* Track */}
                  <circle
                    cx="62"
                    cy="62"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(250,247,242,0.11)"
                    strokeWidth="9.5"
                  />
                  {/* Active Energy Arc */}
                  <circle
                    cx="62"
                    cy="62"
                    r={ringRadius}
                    fill="none"
                    stroke={isOver ? "#FF7B6B" : "url(#kaloRingGrad)"}
                    strokeWidth="9.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={kcalDashOffset}
                    transform="rotate(-90 62 62)"
                    style={{
                      transition:
                        "stroke-dashoffset 0.55s cubic-bezier(0.22,1,0.36,1)",
                    }}
                  />
                  {/* Luminous endpoint dot */}
                  {kcalRatio > 0.03 && (
                    <circle
                      cx={tipX}
                      cy={tipY}
                      r="4.2"
                      fill="#FAF7F2"
                      stroke={isOver ? "#FF7B6B" : "#E06D3B"}
                      strokeWidth="2"
                    />
                  )}
                </svg>

                <div className="energy-ring-center">
                  {ringDisplayMode === "remaining" && (
                    <>
                      <span className={`energy-ring-num mono ${isOver ? "over" : ""}`}>
                        <AnimatedNumber value={Math.abs(remainingKcal)} />
                      </span>
                      <span className="energy-ring-lbl">
                        {isOver ? "kcal acima" : "restantes"}
                      </span>
                    </>
                  )}
                  {ringDisplayMode === "consumed" && (
                    <>
                      <span className="energy-ring-num mono">
                        <AnimatedNumber value={mealTotals.kcal} />
                      </span>
                      <span className="energy-ring-lbl">consumidas</span>
                    </>
                  )}
                  {ringDisplayMode === "percent" && (
                    <>
                      <span className="energy-ring-num mono">
                        <AnimatedNumber value={kcalPct} />%
                      </span>
                      <span className="energy-ring-lbl">da meta</span>
                    </>
                  )}
                </div>
              </button>

              <div className="hero-macros-col">
                <div className="hero-consumed-line">
                  <span>Diário</span>
                  <strong className="mono">
                    <AnimatedNumber value={mealTotals.kcal} /> / {effectiveGoal.total}{" "}
                    kcal
                  </strong>
                </div>

                <div className="hero-macro-row">
                  <div className="hero-macro-labels">
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      Proteína
                      {protPct >= 100 && <Check size={11} color="#68B97F" strokeWidth={3} />}
                    </span>
                    <span className="mono">
                      <strong>
                        <AnimatedNumber value={mealTotals.protein} />
                      </strong>
                      /{profile.proteinGoal}g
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
                      <strong>
                        <AnimatedNumber value={mealTotals.carbs} />
                      </strong>
                      /{profile.carbsGoal}g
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
                      <strong>
                        <AnimatedNumber value={mealTotals.fat} />
                      </strong>
                      /{profile.fatGoal}g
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

            {/* Proportional Energy Split Ribbon when meals exist */}
            {mealTotals.kcal > 0 && (
              <div className="hero-split-wrap" title="Distribuição calórica de hoje">
                <div className="hero-split-bar">
                  <span
                    style={{ width: `${protShare}%`, background: "#68B97F" }}
                  />
                  <span
                    style={{ width: `${carbsShare}%`, background: "#E5A64D" }}
                  />
                  <span
                    style={{ width: `${fatShare}%`, background: "#5CA7E8" }}
                  />
                </div>
                <div className="hero-split-labels mono">
                  <span>{protShare}% P</span>
                  <span>{carbsShare}% H</span>
                  <span>{fatShare}% G</span>
                </div>
              </div>
            )}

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
        <div className="quick-capture-strip reveal-stagger-2">
          <button
            id="quick-photo-ia"
            type="button"
            className="quick-capture-pill"
            onClick={() => onOpenAiCapture("camera")}
          >
            <span className="quick-capture-icon terracotta">
              <Camera size={16} />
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
              <Barcode size={16} />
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
              <Mic size={16} />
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
              <Droplets size={16} />
            </span>
            <span>+Água</span>
          </button>
        </div>

        {/* Editorial Meals / Drinks Card */}
        <div className="journal-card reveal-stagger-3">
          <div className="journal-card-head">
            <span className="journal-card-title">
              {isWaterMode ? "Bebidas de hoje" : "Diário de refeições"}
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
                  Aponta a câmara ao teu prato, lê um código de barras ou testa já
                  com uma refeição de exemplo.
                </p>
                <div className="journal-empty-actions">
                  <button
                    type="button"
                    className="empty-cta-primary"
                    onClick={() => onOpenAiCapture("camera")}
                  >
                    <Camera size={14} />
                    <span>Fotografar refeição</span>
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
              meals.map((meal) => {
                const { Icon: TimeIcon, bg, color } = getMealTimeIcon(meal.time);
                return (
                  <button
                    key={meal.id}
                    type="button"
                    className="ledger-row meal-rich-row"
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
                        className="meal-time-avatar"
                        style={{ background: bg, color }}
                        aria-hidden="true"
                      >
                        <TimeIcon size={18} />
                      </span>
                    )}

                    <div className="ledger-row-body">
                      <div className="ledger-row-top">
                        <span className="ledger-item-title">{meal.title}</span>
                        <span className="meal-kcal-pill mono">{meal.kcal} kcal</span>
                      </div>
                      <div className="ledger-item-sub mono">
                        <span className="macro-dot-chip">
                          <i style={{ background: "#489B66" }} />
                          <strong>{meal.protein}g</strong> P
                        </span>
                        <span className="macro-dot-chip">
                          <i style={{ background: "#E09A3A" }} />
                          <strong>{meal.carbs}g</strong> H
                        </span>
                        <span className="macro-dot-chip">
                          <i style={{ background: "#468AC7" }} />
                          <strong>{meal.fat}g</strong> G
                        </span>
                        <span className="ledger-item-time" style={{ marginLeft: "auto" }}>
                          {meal.time}
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={14} color="#9BA8A1" />
                  </button>
                );
              })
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
                  height: 46,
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

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: 7,
                }}
              >
                <button
                  type="button"
                  className="studio-tab"
                  style={{ height: 40, background: "#1A2D26", color: "#FAF7F2" }}
                  onClick={() => {
                    onDuplicateMeal(editingMeal);
                    setEditingMeal(null);
                  }}
                >
                  <CopyPlus size={13} />
                  <span>Repetir</span>
                </button>

                <button
                  type="button"
                  className="studio-tab"
                  style={{ height: 40, background: "#1A2D26", color: "#FAF7F2" }}
                  onClick={() => {
                    onSaveToPantry(editingMeal);
                  }}
                >
                  <BookmarkPlus size={13} />
                  <span>Despensa</span>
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
                    fontSize: "0.75rem",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 5,
                  }}
                >
                  <Trash2 size={13} />
                  <span>Apagar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
