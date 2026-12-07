"use client";

import {
  Barcode,
  Bell,
  BookmarkPlus,
  Check,
  ChevronDown,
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
import type { MealEntry, MealIngredient, UserProfile } from "@/types/kalo";
import { AnimatedNumber } from "./AnimatedNumber";
import { IngredientEditorList } from "./IngredientEditorList";
import { KaloLogo } from "./KaloLogo";

const PT_SHORT_DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function getMealTimeIcon(time: string) {
  const hour = parseInt(time.split(":")[0] || "12", 10);
  if (hour < 11) return { Icon: Sunrise, bg: "#FEF3C7", color: "#D97706" };
  if (hour < 15) return { Icon: Sun, bg: "#DCFCE7", color: "#059669" };
  if (hour < 19) return { Icon: Coffee, bg: "#FFE4D9", color: "#E03E1A" };
  return { Icon: Moon, bg: "#DBEAFE", color: "#2563EB" };
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArcFlag = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

interface TodayLedgerCardProps {
  profile: UserProfile;
  selectedDate: string;
  todayKey: string;
  loggedDatesSet: Set<string>;
  onSelectDate: (dateKey: string) => void;
  meals: MealEntry[];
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
  onOpenBodyHydration: () => void;
  onQuickSampleMeal: () => void;
  onUpdateMeal: (meal: MealEntry) => void;
  onDuplicateMeal: (meal: MealEntry) => void;
  onSaveToPantry: (meal: MealEntry) => void;
  onDeleteMeal: (id: string) => void;
}

const EMPTY_MEAL_SLOTS = [
  {
    id: "breakfast",
    title: "Pequeno-almoço",
    sub: "07:00 – 10:30",
    Icon: Sunrise,
    bg: "#FEF3C7",
    color: "#D97706",
  },
  {
    id: "lunch",
    title: "Almoço",
    sub: "12:00 – 14:30",
    Icon: Sun,
    bg: "#DCFCE7",
    color: "#059669",
  },
  {
    id: "snack",
    title: "Lanche / Snack",
    sub: "16:00 – 18:00",
    Icon: Coffee,
    bg: "#FFE4D9",
    color: "#E03E1A",
  },
  {
    id: "dinner",
    title: "Jantar",
    sub: "19:30 – 21:30",
    Icon: Moon,
    bg: "#DBEAFE",
    color: "#2563EB",
  },
] as const;

export function TodayLedgerCard({
  profile,
  selectedDate,
  todayKey,
  loggedDatesSet,
  onSelectDate,
  meals,
  mealTotals,
  drinkTotals,
  effectiveGoal,
  activeRemindersCount,
  onOpenReminders,
  onOpenRules,
  onOpenAiCapture,
  onQuickWater,
  onOpenBodyHydration,
  onQuickSampleMeal,
  onUpdateMeal,
  onDuplicateMeal,
  onSaveToPantry,
  onDeleteMeal,
}: TodayLedgerCardProps) {
  const [editingMeal, setEditingMeal] = useState<MealEntry | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [dialMode, setDialMode] = useState<"remaining" | "consumed" | "plan">(
    "remaining"
  );

  const isToday = selectedDate === todayKey;
  const headingLabel = formatDateHeading(selectedDate, todayKey);

  const remainingKcal = effectiveGoal.total - mealTotals.kcal;
  const isOver = remainingKcal < 0;

  const remainingProtein = Math.max(0, profile.proteinGoal - mealTotals.protein);
  const remainingCarbs = Math.max(0, profile.carbsGoal - mealTotals.carbs);
  const remainingFat = Math.max(0, profile.fatGoal - mealTotals.fat);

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

  // 7-day calendar strip ending on todayKey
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

  // Concise coach pulse pill
  const coachChip = useMemo(() => {
    if (meals.length === 0) {
      return profile.name
        ? `Olá ${profile.name} · pronta a fotografar`
        : "Aponta a câmara à tua 1.ª refeição";
    }
    if (isOver) {
      return `+${Math.abs(remainingKcal)} kcal acima da meta`;
    }
    if (remainingProtein === 0) {
      return "Proteína cumprida · ritmo excelente";
    }
    return `Faltam ${remainingProtein}g de proteína`;
  }, [meals.length, profile.name, isOver, remainingKcal, remainingProtein]);

  // Precision 190° Semi-Circular Horizon Arc Geometry
  const cx = 160;
  const cy = 148;
  const radius = 114;
  const startDeg = 175;
  const sweepDeg = 190;
  const endDeg = startDeg + sweepDeg; // 365
  const arcPath = describeArc(cx, cy, radius, startDeg, endDeg);
  const arcLength = (sweepDeg / 360) * 2 * Math.PI * radius;

  const kcalRatio = Math.min(
    1,
    Math.max(0, mealTotals.kcal / Math.max(1, effectiveGoal.total))
  );
  const kcalPct = Math.round(
    (mealTotals.kcal / Math.max(1, effectiveGoal.total)) * 100
  );
  const arcDashOffset = arcLength * (1 - kcalRatio);
  const tipAngle = startDeg + kcalRatio * sweepDeg;
  const tipPt = polarToCartesian(cx, cy, radius, tipAngle);

  // 29 outer precision instrument ticks
  const dialTicks = useMemo(() => {
    const count = 29;
    return Array.from({ length: count }).map((_, idx) => {
      const frac = idx / (count - 1);
      const deg = startDeg + frac * sweepDeg;
      const isMajor = idx % 7 === 0;
      const inner = polarToCartesian(cx, cy, radius + 12, deg);
      const outer = polarToCartesian(cx, cy, radius + (isMajor ? 20 : 16), deg);
      return { idx, frac, isMajor, inner, outer };
    });
  }, []);

  const waterPct = Math.min(
    100,
    Math.round((drinkTotals.hydrationMl / Math.max(1, profile.waterGoalMl)) * 100)
  );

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

  function cycleDialMode() {
    setDialMode((prev) =>
      prev === "remaining"
        ? "consumed"
        : prev === "consumed"
          ? "plan"
          : "remaining"
    );
  }

  return (
    <>
      {/* Minimal Horizon Top Chrome */}
      <header className="horizon-topbar">
        <KaloLogo size={28} showWordmark wordmarkTone="dark" />

        <button
          id="btn-date-drawer"
          type="button"
          className={`date-dropdown-pill ${calendarOpen ? "open" : ""}`}
          onClick={() => setCalendarOpen((v) => !v)}
          aria-expanded={calendarOpen}
          aria-label="Selecionar data no calendário"
        >
          {!isToday && (
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#FF542E",
              }}
            />
          )}
          <span>{headingLabel}</span>
          <ChevronDown
            size={13}
            style={{
              transform: calendarOpen ? "rotate(180deg)" : "none",
              transition: "transform 0.18s ease",
            }}
          />
        </button>

        <div className="topbar-actions">
          <div className="streak-pill mono" title="Dias consecutivos">
            <Flame size={12} fill="currentColor" />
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
            <Bell size={14} />
            {activeRemindersCount > 0 && <span className="reminder-dot-badge" />}
          </button>
          <button
            id="btn-open-rules"
            type="button"
            className="icon-chip-light"
            onClick={onOpenRules}
            title="Configurar plano TMB/TDEE e regras"
            aria-label="Configurar plano TMB/TDEE e regras"
          >
            <SlidersHorizontal size={14} />
          </button>
        </div>
      </header>

      {/* Collapsible 7-Day Calendar Drawer */}
      {calendarOpen && (
        <div className="week-drawer">
          <div className="week-ribbon" role="tablist" aria-label="Selecionar dia">
            {weekDays.map((d) => (
              <button
                key={d.dateKey}
                type="button"
                role="tab"
                aria-selected={d.isSelected}
                className={`week-day-pill ${d.isSelected ? "selected" : ""}`}
                onClick={() => {
                  onSelectDate(d.dateKey);
                  setCalendarOpen(false);
                }}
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
        </div>
      )}

      <section className="today-section" aria-label="Resumo energético diário">
        {/* SIGNATURE HORIZON COCKPIT: Semi-Circular Arc + 3 Rising Macro Vials */}
        <div className="horizon-cockpit">
          <button
            id="cockpit-arc-toggle"
            type="button"
            className="cockpit-arc-btn"
            onClick={cycleDialMode}
            title="Toca para alternar Restantes / Consumidas / TMB·TDEE"
          >
            <svg
              className="cockpit-arc-svg"
              viewBox="0 0 320 162"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="horizonArcGrad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="56%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#FF542E" />
                </linearGradient>
              </defs>

              {/* Outer calibrated instrument tick marks */}
              {dialTicks.map((t) => {
                const active = t.frac <= kcalRatio && kcalRatio > 0.01;
                return (
                  <line
                    key={t.idx}
                    x1={t.inner.x}
                    y1={t.inner.y}
                    x2={t.outer.x}
                    y2={t.outer.y}
                    stroke={
                      active
                        ? isOver
                          ? "#FF542E"
                          : "#0D0F14"
                        : t.isMajor
                          ? "rgba(13,15,20,0.2)"
                          : "rgba(13,15,20,0.09)"
                    }
                    strokeWidth={t.isMajor ? 2 : 1.3}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Background precision arc track */}
              <path
                d={arcPath}
                fill="none"
                stroke="#ECEEF2"
                strokeWidth="15"
                strokeLinecap="round"
              />

              {/* Active animated energy sweep */}
              <path
                d={arcPath}
                fill="none"
                stroke={isOver ? "#FF542E" : "url(#horizonArcGrad)"}
                strokeWidth="15"
                strokeLinecap="round"
                strokeDasharray={arcLength}
                strokeDashoffset={arcDashOffset}
                style={{
                  transition:
                    "stroke-dashoffset 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              />

              {/* Luminous indicator tip node */}
              {kcalRatio > 0.02 && (
                <g>
                  <circle
                    cx={tipPt.x}
                    cy={tipPt.y}
                    r="10"
                    fill={isOver ? "rgba(255,84,46,0.22)" : "rgba(13,15,20,0.1)"}
                  />
                  <circle
                    cx={tipPt.x}
                    cy={tipPt.y}
                    r="5.5"
                    fill="#FFFFFF"
                    stroke={isOver ? "#FF542E" : "#0D0F14"}
                    strokeWidth="2.8"
                  />
                </g>
              )}
            </svg>

            <div className="cockpit-center-readout">
              {dialMode === "remaining" && (
                <>
                  <span className={`cockpit-big-num mono ${isOver ? "over" : ""}`}>
                    <AnimatedNumber value={Math.abs(remainingKcal)} />
                  </span>
                  <span className="cockpit-unit-lbl">
                    {isOver ? "kcal acima" : "kcal restantes"}
                  </span>
                  <span
                    className="mono"
                    style={{
                      marginTop: 4,
                      fontSize: "0.7rem",
                      fontWeight: 600,
                      color: "#525969",
                    }}
                  >
                    <AnimatedNumber value={mealTotals.kcal} /> / {effectiveGoal.total}
                  </span>
                </>
              )}

              {dialMode === "consumed" && (
                <>
                  <span className="cockpit-big-num mono">
                    <AnimatedNumber value={mealTotals.kcal} />
                  </span>
                  <span className="cockpit-unit-lbl">
                    consumidas ({kcalPct}%)
                  </span>
                  <span
                    className="mono"
                    style={{
                      marginTop: 4,
                      fontSize: "0.7rem",
                      fontWeight: 600,
                      color: "#525969",
                    }}
                  >
                    Meta {effectiveGoal.total} kcal
                  </span>
                </>
              )}

              {dialMode === "plan" && (
                <>
                  <span className="cockpit-big-num mono">{tdee}</span>
                  <span className="cockpit-unit-lbl">TDEE diário</span>
                  <span
                    className="mono"
                    style={{
                      marginTop: 4,
                      fontSize: "0.7rem",
                      fontWeight: 600,
                      color: "#525969",
                    }}
                  >
                    TMB {bmr} · Meta {effectiveGoal.base}
                  </span>
                </>
              )}
            </div>
          </button>

          {/* Context pills */}
          <div className="cockpit-meta-row">
            <span className="cockpit-meta-pill coach">
              <Sparkles
                size={11}
                style={{ display: "inline", verticalAlign: "-1.5px", marginRight: 4 }}
              />
              {coachChip}
            </span>
            {effectiveGoal.rolloverBonus > 0 && (
              <span className="cockpit-meta-pill rollover mono">
                +{effectiveGoal.rolloverBonus} ontem
              </span>
            )}
            {effectiveGoal.workoutBonus > 0 && (
              <span className="cockpit-meta-pill workout mono">
                +{effectiveGoal.workoutBonus} treino
              </span>
            )}
          </div>

          {/* 3 Rising Macro Vials */}
          <div className="macro-vials-grid" aria-label="Macronutrientes de hoje">
            <div className="macro-vial">
              <div
                className="macro-vial-fill protein"
                style={{ height: `${Math.max(4, protPct)}%` }}
              />
              <div className="macro-vial-top">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <i
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: "#10B981",
                      display: "inline-block",
                    }}
                  />
                  Proteína
                </span>
                {protPct >= 100 ? (
                  <Check size={12} color="#059669" strokeWidth={3} />
                ) : (
                  <span className="mono">{protPct}%</span>
                )}
              </div>
              <div className="macro-vial-mid mono">
                <AnimatedNumber value={mealTotals.protein} />
                <span>/{profile.proteinGoal}g</span>
              </div>
              <div className="macro-vial-rem mono">
                {remainingProtein > 0 ? `Faltam ${remainingProtein}g` : "✓ Meta"}
              </div>
            </div>

            <div className="macro-vial">
              <div
                className="macro-vial-fill carbs"
                style={{ height: `${Math.max(4, carbsPct)}%` }}
              />
              <div className="macro-vial-top">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <i
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: "#F59E0B",
                      display: "inline-block",
                    }}
                  />
                  Hidratos
                </span>
                {carbsPct >= 100 ? (
                  <Check size={12} color="#D97706" strokeWidth={3} />
                ) : (
                  <span className="mono">{carbsPct}%</span>
                )}
              </div>
              <div className="macro-vial-mid mono">
                <AnimatedNumber value={mealTotals.carbs} />
                <span>/{profile.carbsGoal}g</span>
              </div>
              <div className="macro-vial-rem mono">
                {remainingCarbs > 0 ? `Faltam ${remainingCarbs}g` : "✓ Meta"}
              </div>
            </div>

            <div className="macro-vial">
              <div
                className="macro-vial-fill fat"
                style={{ height: `${Math.max(4, fatPct)}%` }}
              />
              <div className="macro-vial-top">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <i
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: "#2563EB",
                      display: "inline-block",
                    }}
                  />
                  Gordura
                </span>
                {fatPct >= 100 ? (
                  <Check size={12} color="#2563EB" strokeWidth={3} />
                ) : (
                  <span className="mono">{fatPct}%</span>
                )}
              </div>
              <div className="macro-vial-mid mono">
                <AnimatedNumber value={mealTotals.fat} />
                <span>/{profile.fatGoal}g</span>
              </div>
              <div className="macro-vial-rem mono">
                {remainingFat > 0 ? `Faltam ${remainingFat}g` : "✓ Meta"}
              </div>
            </div>
          </div>
        </div>

        {/* Compact Inline Hydration + Barcode + Voice Strip */}
        <div className="action-hydro-bar">
          <div className="hydro-inline-pill">
            <button
              type="button"
              className="hydro-inline-info"
              onClick={onOpenBodyHydration}
              title="Abrir painel de hidratação e bebidas"
            >
              <Droplets size={16} color="#0EA5E9" style={{ flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <div
                  className="mono"
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "#0D0F14",
                    lineHeight: 1.1,
                  }}
                >
                  <AnimatedNumber value={drinkTotals.hydrationMl} />{" "}
                  <span style={{ color: "#8B92A3", fontWeight: 600 }}>
                    / {profile.waterGoalMl} ml
                  </span>
                </div>
                <div
                  style={{
                    marginTop: 4,
                    width: 86,
                    height: 3.5,
                    borderRadius: 4,
                    background: "rgba(14,165,233,0.15)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${waterPct}%`,
                      height: "100%",
                      background: "#0EA5E9",
                      borderRadius: 4,
                      transition: "width 0.35s ease",
                    }}
                  />
                </div>
              </div>
            </button>

            <button
              id="quick-water-250"
              type="button"
              className="hydro-inline-plus mono"
              onClick={onQuickWater}
            >
              +250ml
            </button>
          </div>

          <button
            id="quick-barcode"
            type="button"
            className="quick-icon-action"
            onClick={() => onOpenAiCapture("barcode")}
            title="Ler código de barras"
            aria-label="Ler código de barras"
          >
            <Barcode size={19} />
          </button>

          <button
            id="quick-voice-text"
            type="button"
            className="quick-icon-action"
            onClick={() => onOpenAiCapture("text")}
            title="Registar por voz ou texto"
            aria-label="Registar por voz ou texto"
          >
            <Mic size={18} />
          </button>
        </div>

        {/* Chronological Meal Timeline Stream */}
        <div className="timeline-section">
          <div className="timeline-head">
            <h2 className="timeline-title">
              {isToday ? "Refeições de hoje" : `Refeições · ${headingLabel}`}
            </h2>
            <span className="timeline-count mono">
              {meals.length === 0
                ? "Sem registos"
                : `${meals.length} ${meals.length === 1 ? "registo" : "registos"}`}
            </span>
          </div>

          {meals.length === 0 ? (
            <>
              <div className="meal-slots-grid">
                {EMPTY_MEAL_SLOTS.map(({ id, title, sub, Icon, bg, color }) => (
                  <button
                    key={id}
                    type="button"
                    className="meal-slot-card"
                    onClick={() => onOpenAiCapture("camera")}
                  >
                    <span
                      className="meal-slot-icon"
                      style={{ background: bg, color }}
                    >
                      <Icon size={17} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="meal-slot-title">{title}</div>
                      <div className="meal-slot-sub mono">{sub}</div>
                    </div>
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="sample-meal-banner"
                onClick={onQuickSampleMeal}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <ImageIcon size={15} color="#FF542E" />
                  <span>Testar IA com prato exemplo (Salmão)</span>
                </span>
                <ChevronRight size={15} color="#929AB0" />
              </button>
            </>
          ) : (
            <div className="timeline-stream">
              {meals.map((meal) => {
                const { Icon: TimeIcon, bg, color } = getMealTimeIcon(meal.time);
                const mSum = Math.max(
                  1,
                  meal.protein * 4 + meal.carbs * 4 + meal.fat * 9
                );
                const pW = Math.round(((meal.protein * 4) / mSum) * 100);
                const cW = Math.round(((meal.carbs * 4) / mSum) * 100);
                const fW = Math.max(0, 100 - pW - cW);

                return (
                  <div key={meal.id} className="timeline-item-wrap">
                    <span className="timeline-node" aria-hidden="true" />
                    <button
                      type="button"
                      className="timeline-card"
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

                      <div className="timeline-card-body">
                        <div className="timeline-card-top">
                          <span className="ledger-item-title">{meal.title}</span>
                          <span className="meal-kcal-pill mono">
                            {meal.kcal} kcal
                          </span>
                        </div>

                        <div className="meal-micro-bar" aria-hidden="true">
                          <span style={{ width: `${pW}%`, background: "#10B981" }} />
                          <span style={{ width: `${cW}%`, background: "#F59E0B" }} />
                          <span style={{ width: `${fW}%`, background: "#2563EB" }} />
                        </div>

                        <div className="ledger-item-sub mono">
                          <span>
                            <strong>{meal.protein}g</strong> P
                          </span>
                          <span>
                            <strong>{meal.carbs}g</strong> H
                          </span>
                          <span>
                            <strong>{meal.fat}g</strong> G
                          </span>
                          <span className="ledger-item-time">{meal.time}</span>
                        </div>
                      </div>

                      <ChevronRight size={14} color="#8B92A3" style={{ flexShrink: 0 }} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Editable Meal Detail Sheet (Obsidian Dark) */}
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
                    background: editingMeal.accentColor || "#FF542E",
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
                <strong>{editingMeal.protein}g</strong> proteína
              </span>
              <span>
                <strong>{editingMeal.carbs}g</strong> hidratos
              </span>
              <span>
                <strong>{editingMeal.fat}g</strong> gordura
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
                  style={{ height: 40, background: "#181B24", color: "#FAFBFC" }}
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
                  style={{ height: 40, background: "#181B24", color: "#FAFBFC" }}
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
                    background: "rgba(239, 68, 68, 0.16)",
                    color: "#fca5a5",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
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
