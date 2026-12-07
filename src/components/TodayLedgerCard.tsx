"use client";

import {
  Barcode,
  BookmarkPlus,
  Check,
  ChefHat,
  ChevronRight,
  Clock,
  Coffee,
  CopyPlus,
  Droplets,
  Flame,
  ImageIcon,
  Layers,
  ListOrdered,
  Mic,
  Moon,
  Plus,
  Sun,
  Sunrise,
  ThumbsUp,
  Trash2,
  Utensils,
  Wheat,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  ensureIngredientDensity,
  formatDateHeading,
  sumIngredients,
} from "@/lib/nutrition";
import type {
  ActivityDay,
  HomeSubTab,
  MealEntry,
  MealIngredient,
  PantryItem,
  RecipeCategory,
  UserProfile,
} from "@/types/kalo";
import { AnimatedNumber } from "./AnimatedNumber";
import { IngredientEditorList } from "./IngredientEditorList";

function getMealTimeIcon(time: string) {
  const hour = parseInt(time.split(":")[0] || "12", 10);
  if (hour < 11) return { Icon: Sunrise, bg: "#FEF4E2", color: "#D97706" };
  if (hour < 15) return { Icon: Sun, bg: "#E6F9EE", color: "#0FA958" };
  if (hour < 19) return { Icon: Coffee, bg: "#ECEEFF", color: "#5B5FEF" };
  return { Icon: Moon, bg: "#E3F4FE", color: "#0284C7" };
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

/* Custom crisp micro-glyphs inspired by Nutrie inline chips */
function KcalGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle
        cx="8"
        cy="8"
        r="5.5"
        stroke="#5B5FEF"
        strokeWidth="1.7"
        strokeDasharray="1.8 1.5"
      />
      <circle cx="8" cy="8" r="3.4" stroke="#5B5FEF" strokeWidth="1.4" />
    </svg>
  );
}

function ProteinDotsGlyph({ color = "#111318" }: { color?: string }) {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="4" r="2.2" fill={color} />
      <circle cx="4" cy="8" r="2.2" fill={color} />
      <circle cx="12" cy="8" r="2.2" fill={color} />
      <circle cx="8" cy="12" r="2.2" fill={color} />
    </svg>
  );
}

function FatOrbGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.6" stroke="#111318" strokeWidth="1.4" />
      <path d="M5 10.5C6.8 9.2 9.2 6.8 11 5" stroke="#111318" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function CarbsHalfGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.6" stroke="#111318" strokeWidth="1.4" />
      <path d="M8 2.4A5.6 5.6 0 0 1 8 13.6Z" fill="#111318" />
    </svg>
  );
}

function ScoreDialGlyph({ color = "#5B5FEF" }: { color?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.8" stroke={color} strokeWidth="1.4" />
      <circle cx="8" cy="5" r="0.9" fill={color} />
      <circle cx="11" cy="8" r="0.9" fill={color} />
      <circle cx="5" cy="8" r="0.9" fill={color} />
      <path d="M8 8L10.2 5.8" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const EMPTY_MEAL_SLOTS = [
  {
    id: "breakfast",
    title: "Pequeno-almoço",
    sub: "07:00 – 10:30",
    Icon: Sunrise,
    bg: "#FEF4E2",
    color: "#D97706",
  },
  {
    id: "lunch",
    title: "Almoço",
    sub: "12:00 – 14:30",
    Icon: Sun,
    bg: "#E6F9EE",
    color: "#0FA958",
  },
  {
    id: "snack",
    title: "Lanche / Snack",
    sub: "16:00 – 18:00",
    Icon: Coffee,
    bg: "#ECEEFF",
    color: "#5B5FEF",
  },
  {
    id: "dinner",
    title: "Jantar",
    sub: "19:30 – 21:30",
    Icon: Moon,
    bg: "#E3F4FE",
    color: "#0284C7",
  },
] as const;

const PLATE_SLOTS: {
  id: RecipeCategory;
  title: string;
  kcalShare: number;
  Icon: typeof Sunrise;
  bg: string;
  color: string;
}[] = [
  { id: "breakfast", title: "Peq. almoço", kcalShare: 0.23, Icon: Sunrise, bg: "#FEF4E2", color: "#D97706" },
  { id: "lunch", title: "Almoço", kcalShare: 0.34, Icon: Sun, bg: "#E6F9EE", color: "#0FA958" },
  { id: "dinner", title: "Jantar", kcalShare: 0.3, Icon: Moon, bg: "#E3F4FE", color: "#0284C7" },
  { id: "snack", title: "Lanche", kcalShare: 0.13, Icon: Coffee, bg: "#ECEEFF", color: "#5B5FEF" },
];

interface TodayLedgerCardProps {
  subTab: HomeSubTab;
  profile: UserProfile;
  selectedDate: string;
  todayKey: string;
  meals: MealEntry[];
  allMeals: MealEntry[];
  pantry: PantryItem[];
  todayActivity: ActivityDay;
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
  onSwitchSubTab: (tab: HomeSubTab) => void;
  onOpenAiCapture: (mode: "camera" | "barcode" | "text") => void;
  onQuickWater: () => void;
  onQuickSampleMeal: () => void;
  onUpdateMeal: (meal: MealEntry) => void;
  onDuplicateMeal: (meal: MealEntry) => void;
  onSaveToPantry: (meal: MealEntry) => void;
  onDeleteMeal: (id: string) => void;
  onAddPantryItem: (item: PantryItem) => void;
  onDeletePantryItem: (id: string) => void;
  onOpenRecipeBuilder: () => void;
  onOpenRecipeDetail: (recipe: PantryItem) => void;
  onOpenPlateBuilder: (mealType: RecipeCategory) => void;
}

export function TodayLedgerCard({
  subTab,
  profile,
  selectedDate,
  todayKey,
  meals,
  allMeals,
  pantry,
  todayActivity,
  mealTotals,
  drinkTotals,
  effectiveGoal,
  onSwitchSubTab,
  onOpenAiCapture,
  onQuickWater,
  onQuickSampleMeal,
  onUpdateMeal,
  onDuplicateMeal,
  onSaveToPantry,
  onDeleteMeal,
  onAddPantryItem,
  onDeletePantryItem,
  onOpenRecipeBuilder,
  onOpenRecipeDetail,
  onOpenPlateBuilder,
}: TodayLedgerCardProps) {
  const [editingMeal, setEditingMeal] = useState<MealEntry | null>(null);

  const isToday = selectedDate === todayKey;
  const headingLabel = formatDateHeading(selectedDate, todayKey);

  const remainingKcal = effectiveGoal.total - mealTotals.kcal;
  const isOver = remainingKcal < 0;

  const kcalPct = Math.round(
    (mealTotals.kcal / Math.max(1, effectiveGoal.total)) * 100
  );
  const clampedKcalPct = Math.min(100, Math.max(0, kcalPct));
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
  const waterPct = Math.min(
    100,
    Math.round((drinkTotals.hydrationMl / Math.max(1, profile.waterGoalMl)) * 100)
  );

  // Live Meal Quality Score (0.0 – 10.0) modeled after Nutrie
  const scoreData = useMemo(() => {
    if (meals.length === 0) {
      return {
        score: 8.5,
        label: "Pronto",
        detail:
          "Regista a tua primeira refeição para avaliar proteína, equilíbrio e calorias.",
      };
    }
    const protDensity =
      mealTotals.kcal > 0 ? (mealTotals.protein * 4) / mealTotals.kcal : 0;
    const protScore = Math.min(4.2, protDensity * 14);
    const calDiffRatio = Math.abs(mealTotals.kcal - effectiveGoal.total) / Math.max(1, effectiveGoal.total);
    const calScore = isOver ? Math.max(1.8, 3.8 - calDiffRatio * 4) : 3.8;
    const hydroBonus = Math.min(1.4, (waterPct / 100) * 1.4);
    const raw = Math.min(9.8, Math.max(5.6, 1.2 + protScore + calScore + hydroBonus));
    const score = Number(raw.toFixed(1));

    if (score >= 8.2) {
      return {
        score,
        label: "Excelente",
        detail: "Bom equilíbrio de proteína, hidratos limpos e calorias controladas.",
      };
    }
    if (score >= 7.0) {
      return {
        score,
        label: "Muito bom",
        detail: "Ritmo consistente. Reforça a proteína e a água nas próximas horas.",
      };
    }
    return {
      score,
      label: "Equilibrar",
      detail: "Aposta numa próxima refeição rica em proteína e legumes frescos.",
    };
  }, [meals.length, mealTotals.kcal, mealTotals.protein, effectiveGoal.total, isOver, waterPct]);

  // Open-bottom green Meal Score arc geometry (250° sweep)
  const scoreArcPath = describeArc(41, 41, 33, 145, 395);
  const scoreArcLen = (250 / 360) * 2 * Math.PI * 33;
  const scoreDashOffset = scoreArcLen * (1 - Math.min(1, scoreData.score / 10));

  // Mini-donut circle helper (r=22, circ=138.23)
  const miniR = 22;
  const miniCirc = 2 * Math.PI * miniR;

  // Rhythm bar score
  const rhythmScore = Math.min(
    99,
    Math.max(
      72,
      Math.round(74 + (meals.length > 0 ? 10 : 0) + waterPct * 0.14)
    )
  );

  // 7-day meal score bars
  const weeklyScoreBars = [7.6, 8.1, 8.8, 7.9, 8.4, 8.2, scoreData.score];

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
      {subTab === "summary" ? (
        <section className="airy-stack" aria-label="Resumo inteligente do dia">
          {/* 1. NUTRIE NARRATIVE SUMMARY CARD */}
          <div className="gallery-card">
            <div className="card-kicker">
              <ScoreDialGlyph color="#5B5FEF" />
              <span>Resumo</span>
            </div>

            {meals.length > 0 ? (
              <p className="nutrie-prose">
                Já consumiste{" "}
                <button
                  type="button"
                  className="inline-chip indigo"
                  onClick={() => onSwitchSubTab("meals")}
                >
                  <span className="inline-chip-glyph">
                    <KcalGlyph />
                  </span>
                  <AnimatedNumber value={mealTotals.kcal} />
                </button>{" "}
                calorias,{" "}
                <span className="inline-chip neutral">
                  <span className="inline-chip-glyph">
                    <ProteinDotsGlyph />
                  </span>
                  <AnimatedNumber value={mealTotals.protein} />g
                </span>{" "}
                de proteína,{" "}
                <span className="inline-chip neutral">
                  <span className="inline-chip-glyph">
                    <FatOrbGlyph />
                  </span>
                  <AnimatedNumber value={mealTotals.fat} />g
                </span>{" "}
                de gordura e{" "}
                <span className="inline-chip neutral">
                  <span className="inline-chip-glyph">
                    <CarbsHalfGlyph />
                  </span>
                  <AnimatedNumber value={mealTotals.carbs} />g
                </span>{" "}
                de hidratos. A qualidade média hoje está em{" "}
                <span className="inline-chip neutral">
                  <span className="inline-chip-glyph">
                    <ScoreDialGlyph color="#111318" />
                  </span>
                  {scoreData.score.toFixed(1)}
                </span>{" "}
                de 10.
              </p>
            ) : (
              <p className="nutrie-prose">
                Hoje tens{" "}
                <button
                  type="button"
                  className="inline-chip indigo"
                  onClick={() => onOpenAiCapture("camera")}
                >
                  <span className="inline-chip-glyph">
                    <KcalGlyph />
                  </span>
                  {effectiveGoal.total}
                </button>{" "}
                calorias planeadas — meta de{" "}
                <span className="inline-chip neutral">
                  <span className="inline-chip-glyph">
                    <ProteinDotsGlyph />
                  </span>
                  {profile.proteinGoal}g
                </span>{" "}
                proteína,{" "}
                <span className="inline-chip neutral">
                  <span className="inline-chip-glyph">
                    <FatOrbGlyph />
                  </span>
                  {profile.fatGoal}g
                </span>{" "}
                gordura e{" "}
                <span className="inline-chip neutral">
                  <span className="inline-chip-glyph">
                    <CarbsHalfGlyph />
                  </span>
                  {profile.carbsGoal}g
                </span>{" "}
                hidratos. Fotografa a tua 1.ª refeição para começar.
              </p>
            )}

            <div className="nutrie-divider" />

            <div className="nutrie-split-grid">
              {/* Big % + vivid sky capsule bar */}
              <div>
                <div className="nutrie-pct-head">
                  <ProteinDotsGlyph color="#68707D" />
                  <span>Calorias</span>
                </div>
                <div className="nutrie-big-pct tabular">
                  <AnimatedNumber value={kcalPct} />
                  <span className="nutrie-big-pct-unit">%</span>
                </div>
                <div className="nutrie-capsule-track">
                  <div
                    className={`nutrie-capsule-fill ${isOver ? "over" : ""}`}
                    style={{ width: `${Math.max(clampedKcalPct, meals.length > 0 ? 8 : 0)}%` }}
                  />
                </div>
              </div>

              {/* 4 clean micro horizontal bars (C, P, G, Á) */}
              <div className="nutrie-mini-bars tabular">
                <div className="nutrie-mini-row">
                  <span className="nutrie-mini-key">H</span>
                  <div className="nutrie-mini-track">
                    <div
                      className="nutrie-mini-fill"
                      style={{ width: `${carbsPct}%`, background: "#00A6FB" }}
                    />
                  </div>
                  <span className="nutrie-mini-val">{carbsPct}%</span>
                </div>

                <div className="nutrie-mini-row">
                  <span className="nutrie-mini-key">P</span>
                  <div className="nutrie-mini-track">
                    <div
                      className="nutrie-mini-fill"
                      style={{ width: `${protPct}%`, background: "#5B5FEF" }}
                    />
                  </div>
                  <span className="nutrie-mini-val">{protPct}%</span>
                </div>

                <div className="nutrie-mini-row">
                  <span className="nutrie-mini-key">G</span>
                  <div className="nutrie-mini-track">
                    <div
                      className="nutrie-mini-fill"
                      style={{ width: `${fatPct}%`, background: "#C4CAD6" }}
                    />
                  </div>
                  <span className="nutrie-mini-val">{fatPct}%</span>
                </div>

                <div className="nutrie-mini-row">
                  <span className="nutrie-mini-key">Á</span>
                  <div className="nutrie-mini-track">
                    <div
                      className="nutrie-mini-fill"
                      style={{ width: `${waterPct}%`, background: "#10C65A" }}
                    />
                  </div>
                  <span className="nutrie-mini-val">{waterPct}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. BRIGHT 2-COLUMN INTAKE & ACTIVITY CARDS */}
          <div className="bright-kpi-grid">
            <button
              type="button"
              className="bright-kpi-card"
              onClick={() => onSwitchSubTab("meals")}
            >
              <div>
                <div className="bright-kpi-label">Ingestão</div>
                <div className="bright-kpi-num tabular">
                  <AnimatedNumber value={mealTotals.kcal} />
                  <small>kcal</small>
                </div>
                <div className="bright-kpi-sub tabular">
                  {isOver
                    ? `+${Math.abs(remainingKcal)} acima`
                    : `${remainingKcal} restantes`}
                </div>
              </div>

              <div className="bright-intake-scale">
                <div className="bright-scale-labels tabular">
                  <span>0</span>
                  <span>{effectiveGoal.total}</span>
                </div>
                <div className="bright-intake-track">
                  <div
                    className="bright-intake-fill"
                    style={{ width: `${clampedKcalPct}%` }}
                  />
                </div>
              </div>
            </button>

            <button
              type="button"
              className="bright-kpi-card"
              onClick={() => onSwitchSubTab("body")}
            >
              <div>
                <div className="bright-kpi-label">Atividade</div>
                <div className="bright-kpi-num coral tabular">
                  <AnimatedNumber value={todayActivity.burnedKcal} />
                  <small>kcal</small>
                </div>
                <div className="bright-kpi-sub tabular">
                  {effectiveGoal.workoutBonus > 0
                    ? `+${effectiveGoal.workoutBonus} bónus meta`
                    : "Regista um treino"}
                </div>
              </div>

              <div className="bright-activity-foot">
                <span className="bright-chevron-pill">
                  <ChevronRight size={13} strokeWidth={2.5} />
                </span>
                <span
                  className="tabular"
                  style={{ fontSize: "0.7rem", fontWeight: 600, color: "#68707D" }}
                >
                  {todayActivity.steps} passos
                </span>
              </div>
            </button>
          </div>

          {/* 3. BRIGHT 3 CIRCULAR MINI-DONUT MACRO RINGS */}
          <div className="bright-rings-card" aria-label="Anéis de macronutrientes">
            <div className="bright-ring-item">
              <div className="bright-ring-wrap">
                <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
                  <circle
                    cx="28"
                    cy="28"
                    r={miniR}
                    fill="none"
                    stroke="#F0EBFE"
                    strokeWidth="6"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r={miniR}
                    fill="none"
                    stroke="#8B5CF6"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={miniCirc}
                    strokeDashoffset={miniCirc * (1 - carbsPct / 100)}
                    transform="rotate(-90 28 28)"
                    style={{ transition: "stroke-dashoffset 0.5s ease" }}
                  />
                </svg>
                <span className="bright-ring-icon">
                  <Wheat size={15} color="#8B5CF6" />
                </span>
              </div>
              <div className="bright-ring-name">Hidratos</div>
              <div className="bright-ring-val tabular">
                {mealTotals.carbs} / {profile.carbsGoal}g
              </div>
            </div>

            <div className="bright-ring-item">
              <div className="bright-ring-wrap">
                <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
                  <circle
                    cx="28"
                    cy="28"
                    r={miniR}
                    fill="none"
                    stroke="#FEF2D8"
                    strokeWidth="6"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r={miniR}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={miniCirc}
                    strokeDashoffset={miniCirc * (1 - fatPct / 100)}
                    transform="rotate(-90 28 28)"
                    style={{ transition: "stroke-dashoffset 0.5s ease" }}
                  />
                </svg>
                <span className="bright-ring-icon">
                  <Layers size={15} color="#F59E0B" />
                </span>
              </div>
              <div className="bright-ring-name">Gorduras</div>
              <div className="bright-ring-val tabular">
                {mealTotals.fat} / {profile.fatGoal}g
              </div>
            </div>

            <div className="bright-ring-item">
              <div className="bright-ring-wrap">
                <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
                  <circle
                    cx="28"
                    cy="28"
                    r={miniR}
                    fill="none"
                    stroke="#FCE7F3"
                    strokeWidth="6"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r={miniR}
                    fill="none"
                    stroke="#EC4899"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={miniCirc}
                    strokeDashoffset={miniCirc * (1 - protPct / 100)}
                    transform="rotate(-90 28 28)"
                    style={{ transition: "stroke-dashoffset 0.5s ease" }}
                  />
                </svg>
                <span className="bright-ring-icon">
                  <Flame size={15} color="#EC4899" />
                </span>
              </div>
              <div className="bright-ring-name">Proteína</div>
              <div className="bright-ring-val tabular">
                {mealTotals.protein} / {profile.proteinGoal}g
              </div>
            </div>
          </div>

          {/* 4. NUTRIE MEAL SCORE CARD */}
          <div className="gallery-card">
            <div className="card-kicker" style={{ marginBottom: 6 }}>
              <ScoreDialGlyph color="#5B5FEF" />
              <span>Qualidade das refeições</span>
            </div>
            <p className="score-sub-desc">
              Avalia automaticamente o perfil nutricional e proteico do teu dia.
            </p>

            <div className="score-main-row">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="score-eyebrow">NOTA DE HOJE</div>
                <div className="score-headline">{scoreData.label}</div>
                <p className="score-detail">{scoreData.detail}</p>
              </div>

              <div className="score-gauge-wrap">
                <svg width="82" height="82" viewBox="0 0 82 82" aria-hidden="true">
                  <path
                    d={scoreArcPath}
                    fill="none"
                    stroke="#EAEDF2"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                  />
                  <path
                    d={scoreArcPath}
                    fill="none"
                    stroke="#10C65A"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    strokeDasharray={scoreArcLen}
                    strokeDashoffset={scoreDashOffset}
                    style={{ transition: "stroke-dashoffset 0.55s ease" }}
                  />
                </svg>
                <div className="score-gauge-center">
                  <span className="score-gauge-num tabular">
                    {scoreData.score.toFixed(1)}
                  </span>
                  <ThumbsUp size={12} fill="#10C65A" color="#10C65A" />
                </div>
              </div>
            </div>

            <div className="score-week-strip">
              <div>
                <div style={{ fontSize: "0.7rem", fontWeight: 600, color: "#9AA1AD" }}>
                  Média 7 dias
                </div>
                <div
                  className="tabular"
                  style={{ fontSize: "0.82rem", fontWeight: 700, color: "#111318" }}
                >
                  {(
                    weeklyScoreBars.reduce((s, n) => s + n, 0) /
                    weeklyScoreBars.length
                  ).toFixed(1)}{" "}
                  <span style={{ color: "#9AA1AD", fontWeight: 500 }}>/ 10</span>
                </div>
              </div>
              <div className="score-week-bars" aria-hidden="true">
                {weeklyScoreBars.map((val, idx) => (
                  <span
                    key={idx}
                    className={`score-week-bar ${
                      idx === weeklyScoreBars.length - 1 ? "today" : ""
                    }`}
                    style={{ height: `${Math.round((val / 10) * 34)}px` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 5. BRIGHT SEGMENTED RHYTHM BAR + QUICK ACTIONS */}
          <div className="gallery-card" style={{ padding: 16 }}>
            <div className="rhythm-head">
              <span
                className="tabular"
                style={{ fontSize: "0.73rem", fontWeight: 600, color: "#68707D" }}
              >
                00:00 – 24:00 · Ritmo & Água
              </span>
              <span className="rhythm-score-pill tabular">
                Score <strong>{rhythmScore}</strong>
              </span>
            </div>

            <div className="rhythm-segmented-bar" aria-hidden="true">
              <span className="rhythm-seg" style={{ flex: 2.2, background: "#4F46E5" }} />
              <span className="rhythm-seg" style={{ flex: 1.4, background: "#6366F1" }} />
              <span className="rhythm-seg" style={{ flex: 0.7, background: "#93C5FD" }} />
              <span className="rhythm-seg" style={{ flex: 1.8, background: "#2563EB" }} />
              <span className="rhythm-seg" style={{ flex: 1.1, background: "#38BDF8" }} />
              <span className="rhythm-seg" style={{ flex: 0.6, background: "#FB7185" }} />
              <span className="rhythm-seg" style={{ flex: 2.4, background: "#3B82F6" }} />
              <span className="rhythm-seg" style={{ flex: 1.2, background: "#0EA5E9" }} />
              <span
                className="rhythm-seg"
                style={{
                  flex: 1.5,
                  background: meals.length > 0 ? "#10C65A" : "#E5E7EB",
                }}
              />
              <span
                className="rhythm-seg"
                style={{
                  flex: 1.6,
                  background: drinkTotals.hydrationMl > 0 ? "#00A6FB" : "#ECEFF4",
                }}
              />
            </div>

            <div className="rhythm-quick-row">
              <button
                id="quick-water-250"
                type="button"
                className="airy-action-btn water tabular"
                onClick={onQuickWater}
              >
                <Droplets size={14} />
                <span>+250ml ({drinkTotals.hydrationMl})</span>
              </button>

              <button
                id="quick-barcode"
                type="button"
                className="airy-action-btn"
                onClick={() => onOpenAiCapture("barcode")}
              >
                <Barcode size={14} />
                <span>Código</span>
              </button>

              <button
                id="quick-voice-text"
                type="button"
                className="airy-action-btn"
                onClick={() => onOpenAiCapture("text")}
              >
                <Mic size={14} />
                <span>Voz</span>
              </button>
            </div>
          </div>

          {/* Quick sample meal teaser if empty */}
          {meals.length === 0 && (
            <button
              type="button"
              className="sample-meal-banner"
              onClick={onQuickSampleMeal}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <ImageIcon size={15} color="#5B5FEF" />
                <span>Testar resumo com prato exemplo (Salmão)</span>
              </span>
              <ChevronRight size={15} color="#9AA1AD" />
            </button>
          )}
        </section>
      ) : (
        /* ==================== REFEIÇÕES TAB (MEALS + DESPENSA) ==================== */
        <section className="airy-stack" aria-label="Refeições e receitas">
          <div className="timeline-head">
            <h2 className="timeline-title">
              {isToday ? "Refeições de hoje" : `Refeições · ${headingLabel}`}
            </h2>
            <span className="timeline-count tabular">
              {meals.length === 0
                ? "Sem registos"
                : `${meals.length} ${meals.length === 1 ? "registo" : "registos"} · ${mealTotals.kcal} kcal`}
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
                      <div className="meal-slot-sub tabular">{sub}</div>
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
                  <ImageIcon size={15} color="#5B5FEF" />
                  <span>Testar IA com prato exemplo (Salmão)</span>
                </span>
                <ChevronRight size={15} color="#9AA1AD" />
              </button>
            </>
          ) : (
            <div className="meal-list-clean">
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
                  <button
                    key={meal.id}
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
                        <span className="meal-kcal-pill tabular">
                          {meal.kcal} kcal
                        </span>
                      </div>

                      <div className="meal-micro-bar" aria-hidden="true">
                        <span style={{ width: `${pW}%`, background: "#EC4899" }} />
                        <span style={{ width: `${cW}%`, background: "#8B5CF6" }} />
                        <span style={{ width: `${fW}%`, background: "#F59E0B" }} />
                      </div>

                      <div className="ledger-item-sub tabular">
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

                    <ChevronRight
                      size={14}
                      color="#9AA1AD"
                      style={{ flexShrink: 0 }}
                    />
                  </button>
                );
              })}
            </div>
          )}

          {/* 1. MONTAR PRATO EQUILIBRADO (Almoço, Jantar, Peq. Almoço, Lanche com gramas) */}
          <div className="deck-panel-light">
            <div className="deck-panel-head">
              <div>
                <span
                  className="deck-panel-title"
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <Utensils size={15} color="#5B5FEF" />
                  <span>Montar Prato com Gramas</span>
                </span>
                <div className="deck-panel-sub">
                  Calcula proteína, hidratos, legumes e gordura para a tua meta
                </div>
              </div>
            </div>

            <div className="plate-launcher-grid">
              {PLATE_SLOTS.map(({ id, title, kcalShare, Icon, bg, color }) => {
                const targetKcal = Math.round(effectiveGoal.total * kcalShare);
                return (
                  <button
                    key={id}
                    id={`btn-plate-${id}`}
                    type="button"
                    className="plate-launcher-btn"
                    onClick={() => onOpenPlateBuilder(id)}
                  >
                    <span
                      className="plate-launcher-icon"
                      style={{ background: bg, color }}
                    >
                      <Icon size={16} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="meal-slot-title">{title}</div>
                      <div className="meal-slot-sub tabular">
                        ~{targetKcal} kcal
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. AS MINHAS RECEITAS (PASSO A PASSO) */}
          {(() => {
            const recipes = pantry.filter((item) => item.isRecipe);
            const favorites = pantry.filter((item) => !item.isRecipe);
            // Build deduplicated recent meals list (last 4 distinct meal titles)
            const seenTitles = new Set<string>();
            const recents: MealEntry[] = [];
            for (let i = allMeals.length - 1; i >= 0 && recents.length < 4; i--) {
              const m = allMeals[i];
              const key = m.title.trim().toLowerCase();
              if (!seenTitles.has(key)) {
                seenTitles.add(key);
                recents.push(m);
              }
            }

            return (
              <>
                <div className="deck-panel-light">
                  <div className="deck-panel-head">
                    <div>
                      <span
                        className="deck-panel-title"
                        style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                      >
                        <ChefHat size={15} color="#10C65A" />
                        <span>As Minhas Receitas</span>
                      </span>
                      <div className="deck-panel-sub">
                        Toca para ver ingredientes e passo a passo
                      </div>
                    </div>
                    <button
                      id="btn-new-recipe"
                      type="button"
                      onClick={onOpenRecipeBuilder}
                      style={{
                        height: 32,
                        padding: "0 11px",
                        borderRadius: 999,
                        background: "#111318",
                        color: "#FFFFFF",
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <Plus size={13} />
                      <span>Criar</span>
                    </button>
                  </div>

                  {recipes.length === 0 ? (
                    <p style={{ fontSize: "0.78rem", color: "#68707D" }}>
                      Cria a tua primeira receita com ingredientes em gramas e
                      passos de preparação.
                    </p>
                  ) : (
                    <div className="recipes-list">
                      {recipes.map((rec) => (
                        <div key={rec.id} className="recipe-item-card">
                          <button
                            type="button"
                            className="recipe-item-main"
                            onClick={() => onOpenRecipeDetail(rec)}
                          >
                            <span className="recipe-item-title">{rec.title}</span>
                            <div className="recipe-item-meta tabular">
                              <span>
                                <strong style={{ color: "#111318" }}>{rec.kcal}</strong> kcal ·{" "}
                                <strong style={{ color: "#111318" }}>{rec.protein}g</strong> P
                              </span>
                              {rec.prepMinutes && (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 3,
                                  }}
                                >
                                  <Clock size={11} />
                                  {rec.prepMinutes}m
                                </span>
                              )}
                              {rec.steps && rec.steps.length > 0 && (
                                <span className="recipe-step-badge">
                                  <ListOrdered size={10} />
                                  {rec.steps.length} passos
                                </span>
                              )}
                            </div>
                          </button>

                          <button
                            type="button"
                            className="recipe-quick-add-btn"
                            onClick={() => onAddPantryItem(rec)}
                            title={`Adicionar ${rec.title} ao diário`}
                            aria-label={`Adicionar ${rec.title} ao diário`}
                          >
                            <Plus size={16} strokeWidth={2.5} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. FAVORITOS & RECENTES (1 TOQUE) */}
                <div className="deck-panel-light">
                  <div className="deck-panel-head">
                    <div>
                      <span className="deck-panel-title">Favoritos & Recentes</span>
                      <div className="deck-panel-sub">Adiciona ao dia em 1 toque</div>
                    </div>
                  </div>

                  {recents.length === 0 && favorites.length === 0 ? (
                    <p style={{ fontSize: "0.78rem", color: "#68707D" }}>
                      As refeições que registares aparecem aqui para repetires
                      rapidamente.
                    </p>
                  ) : (
                    <div className="pantry-grid">
                      {recents.map((meal) => (
                        <div key={`recent-${meal.id}`} className="pantry-card-wrap">
                          <button
                            type="button"
                            className="pantry-btn"
                            style={{ paddingRight: 11 }}
                            onClick={() => onDuplicateMeal(meal)}
                          >
                            <span
                              style={{
                                fontSize: "0.62rem",
                                fontWeight: 700,
                                color: "#5B5FEF",
                                textTransform: "uppercase",
                              }}
                            >
                              Recente
                            </span>
                            <span className="pantry-btn-title">{meal.title}</span>
                            <span
                              className="pantry-btn-meta tabular"
                              style={{
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {meal.kcal} kcal · {meal.protein}g P
                            </span>
                          </button>
                        </div>
                      ))}

                      {favorites.map((item) => (
                        <div key={item.id} className="pantry-card-wrap">
                          <button
                            type="button"
                            className="pantry-btn"
                            onClick={() => onAddPantryItem(item)}
                          >
                            <span
                              style={{
                                fontSize: "0.62rem",
                                fontWeight: 700,
                                color: "#10C65A",
                                textTransform: "uppercase",
                              }}
                            >
                              Favorito
                            </span>
                            <span className="pantry-btn-title">{item.title}</span>
                            <span
                              className="pantry-btn-meta tabular"
                              style={{
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {item.kcal} kcal · {item.protein}g P
                            </span>
                          </button>
                          <button
                            type="button"
                            className="pantry-del-btn"
                            onClick={() => onDeletePantryItem(item.id)}
                            title="Remover favorito"
                            aria-label={`Remover ${item.title}`}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </section>
      )}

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
                    background: editingMeal.accentColor || "#5B5FEF",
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
                  style={{
                    height: 40,
                    background: "#FFFFFF",
                    color: "#111318",
                    border: "1px solid rgba(17,19,24,0.08)",
                  }}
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
                  style={{
                    height: 40,
                    background: "#FFFFFF",
                    color: "#111318",
                    border: "1px solid rgba(17,19,24,0.08)",
                  }}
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
                    background: "#FFECEC",
                    color: "#DC2626",
                    border: "1px solid rgba(255, 77, 79, 0.22)",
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
