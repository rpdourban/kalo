"use client";

import {
  ArrowDown,
  ArrowUp,
  ChefHat,
  Droplets,
  Footprints,
  Moon,
  Package,
  Plus,
  Trash2,
  TrendingUp,
  Utensils,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DRINK_PRESETS } from "@/lib/nutrition";
import type {
  ActiveDeckTab,
  ActivityDay,
  DrinkLog,
  DrinkPreset,
  FastingState,
  PantryItem,
  WeightEntry,
} from "@/types/kalo";

interface BentoDeckProps {
  activeTab: ActiveDeckTab;
  onChangeTab: (tab: ActiveDeckTab) => void;
  weights: WeightEntry[];
  latestWeight: number;
  targetWeightKg: number;
  weightDelta: number;
  activityWeek: ActivityDay[];
  todayActivity: ActivityDay;
  avgSteps: number;
  pantry: PantryItem[];
  fasting: FastingState;
  weeklyCalories: { day: string; kcal: number; goal: number }[];
  todayKcal: number;
  effectiveGoalTotal: number;
  drinks: DrinkLog[];
  drinkTotals: {
    hydrationMl: number;
    intakeMl: number;
    caffeineMg: number;
    count: number;
  };
  waterGoalMl: number;
  caffeineLimitMg: number;
  onLogDrink: (preset: DrinkPreset) => void;
  onDeleteDrink: (id: string) => void;
  onAddPantryItem: (item: PantryItem) => void;
  onDeletePantryItem: (id: string) => void;
  onOpenRecipeBuilder: () => void;
  onToggleFasting: () => void;
  onChangeFastingTarget: (hours: number) => void;
  onLogWeight: (kg: number) => void;
  onLogWorkout: (
    stepsToAdd: number,
    burnedKcal: number,
    workoutName: string
  ) => void;
}

function formatDuration(ms: number) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}:${String(mins).padStart(2, "0")}`;
}

function getFastingStage(elapsedMs: number): { label: string; detail: string } {
  const hrs = elapsedMs / (1000 * 60 * 60);
  if (hrs < 4) return { label: "Digestão", detail: "Energia da última refeição" };
  if (hrs < 12) return { label: "Estabilização", detail: "Insulina em queda" };
  if (hrs < 16) return { label: "Queima de gordura", detail: "Lipólise ativa" };
  return { label: "Autofagia", detail: "Renovação celular" };
}

export function BentoDeck({
  activeTab,
  onChangeTab,
  weights,
  latestWeight,
  targetWeightKg,
  weightDelta,
  activityWeek,
  todayActivity,
  avgSteps,
  pantry,
  fasting,
  weeklyCalories,
  todayKcal,
  effectiveGoalTotal,
  drinks,
  drinkTotals,
  waterGoalMl,
  caffeineLimitMg,
  onLogDrink,
  onDeleteDrink,
  onAddPantryItem,
  onDeletePantryItem,
  onOpenRecipeBuilder,
  onToggleFasting,
  onChangeFastingTarget,
  onLogWeight,
  onLogWorkout,
}: BentoDeckProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [weightInput, setWeightInput] = useState(String(latestWeight));
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [workoutName, setWorkoutName] = useState("Corrida matinal");
  const [workoutKcal, setWorkoutKcal] = useState("280");
  const [extraSteps, setExtraSteps] = useState("3200");

  useEffect(() => {
    const init = window.setTimeout(() => setNowMs(Date.now()), 0);
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(id);
    };
  }, []);

  const targetMs = fasting.targetHours * 60 * 60 * 1000;
  const elapsedMs = fasting.isActive
    ? nowMs !== null
      ? Math.max(0, nowMs - new Date(fasting.startedAtIso).getTime())
      : 5 * 60 * 60 * 1000
    : 0;
  const remainingMs = Math.max(0, targetMs - elapsedMs);
  const fastPct = Math.min(
    100,
    Math.max(12, Math.round((elapsedMs / targetMs) * 100))
  );
  const fastingStage = getFastingStage(elapsedMs);

  const minW = Math.min(...weights.map((w) => w.kg), latestWeight - 0.5);
  const maxW = Math.max(...weights.map((w) => w.kg), latestWeight + 0.5);
  const rangeW = Math.max(0.4, maxW - minW);
  const sparkPoints = weights.map((w, idx) => {
    const x =
      weights.length <= 1 ? 70 : 8 + (idx / (weights.length - 1)) * 124;
    const y = 38 - ((w.kg - minW) / rangeW) * 28;
    return { x, y };
  });
  const linePath = sparkPoints
    .map(
      (pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
    )
    .join(" ");
  const areaPath =
    sparkPoints.length > 0
      ? `${linePath} L ${sparkPoints[sparkPoints.length - 1].x.toFixed(1)} 44 L ${sparkPoints[0].x.toFixed(1)} 44 Z`
      : "";
  const lastPt = sparkPoints[sparkPoints.length - 1] ?? { x: 132, y: 26 };

  const maxSteps = Math.max(...activityWeek.map((a) => a.steps), 10000);

  const liveWeek = weeklyCalories.map((d, idx) =>
    idx === weeklyCalories.length - 1
      ? { ...d, kcal: todayKcal, goal: effectiveGoalTotal }
      : d
  );
  const avgWeeklyKcal = Math.round(
    liveWeek.reduce((s, d) => s + d.kcal, 0) / Math.max(1, liveWeek.length)
  );
  const maxWeekKcal = Math.max(
    ...liveWeek.map((d) => Math.max(d.kcal, d.goal)),
    2200
  );

  const dualWeightPts = liveWeek.map((_, idx) => {
    const wIdx = Math.min(
      weights.length - 1,
      Math.round(
        (idx / Math.max(1, liveWeek.length - 1)) * Math.max(0, weights.length - 1)
      )
    );
    const kg = weights[wIdx]?.kg ?? latestWeight;
    const x = 22 + idx * 46;
    const y = 84 - ((kg - minW) / rangeW) * 58;
    return { x, y, kg };
  });
  const dualWeightPath = dualWeightPts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y.toFixed(1)}`)
    .join(" ");

  const waterPct = Math.min(
    100,
    Math.round((drinkTotals.hydrationMl / Math.max(1, waterGoalMl)) * 100)
  );
  const caffeinePct = Math.min(
    100,
    Math.round((drinkTotals.caffeineMg / Math.max(1, caffeineLimitMg)) * 100)
  );

  const showAll = activeTab === "overview";
  const showChart = showAll || activeTab === "month" || activeTab === "week";
  const showMetrics = showAll || activeTab === "month" || activeTab === "week";
  const showWater = showAll || activeTab === "water";
  const showFasting = showAll || activeTab === "fasting";
  const showPantry = showAll || activeTab === "pantry";

  return (
    <section className="corpo-view" aria-label="Corpo, hidratação, jejum e evolução">
      {/* Header */}
      <header className="corpo-header" style={{ gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <h1 className="corpo-title">Corpo & Ritmo</h1>
          <div style={{ fontSize: "0.74rem", color: "#525969", marginTop: 2 }}>
            Evolução, hidratação, jejum e despensa
          </div>
        </div>
        <span
          className="cockpit-meta-pill mono"
          style={{ whiteSpace: "nowrap", flexShrink: 0 }}
        >
          {latestWeight.toFixed(1)} kg · {waterPct}%
        </span>
      </header>

      {/* Filter Pills */}
      <div className="pill-row" role="tablist" aria-label="Filtrar secções do corpo">
        <button
          id="pill-overview"
          type="button"
          className={`deck-pill ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => onChangeTab("overview")}
        >
          <span>Tudo</span>
        </button>

        <button
          id="pill-water"
          type="button"
          className={`deck-pill ${activeTab === "water" ? "active" : ""}`}
          onClick={() => onChangeTab(activeTab === "water" ? "overview" : "water")}
        >
          <Droplets size={12} color={activeTab === "water" ? "#38BDF8" : "#0EA5E9"} />
          <span>Água</span>
        </button>

        <button
          id="pill-fasting"
          type="button"
          className={`deck-pill ${activeTab === "fasting" ? "active" : ""}`}
          onClick={() =>
            onChangeTab(activeTab === "fasting" ? "overview" : "fasting")
          }
        >
          <Moon size={12} color={activeTab === "fasting" ? "#FCD34D" : "#F59E0B"} />
          <span>Jejum</span>
        </button>

        <button
          id="pill-pantry"
          type="button"
          className={`deck-pill ${activeTab === "pantry" ? "active" : ""}`}
          onClick={() =>
            onChangeTab(activeTab === "pantry" ? "overview" : "pantry")
          }
        >
          <Package size={12} color={activeTab === "pantry" ? "#34D399" : "#10B981"} />
          <span>Despensa</span>
        </button>

        <button
          id="pill-month"
          type="button"
          className={`deck-pill ${
            activeTab === "week" || activeTab === "month" ? "active" : ""
          }`}
          onClick={() =>
            onChangeTab(
              activeTab === "month" || activeTab === "week" ? "overview" : "month"
            )
          }
        >
          <TrendingUp size={12} color={activeTab === "month" || activeTab === "week" ? "#FF8F70" : "#FF542E"} />
          <span>Evolução</span>
        </button>
      </div>

      {/* 1. Obsidian Dual-Axis Chart: Weight vs Average Calories */}
      {showChart && (
        <div className="obsidian-card">
          <div className="deck-panel-head">
            <div style={{ minWidth: 0 }}>
              <span className="deck-panel-title">Peso vs. Média Calórica</span>
              <div className="deck-panel-sub mono">
                Média {avgWeeklyKcal} kcal/dia · {latestWeight.toFixed(1)} kg
              </div>
            </div>
            <span
              className="mono"
              style={{
                fontSize: "0.68rem",
                fontWeight: 700,
                padding: "4px 9px",
                borderRadius: 999,
                background: "rgba(16, 185, 129, 0.18)",
                color: "#6EE7B7",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              Meta {targetWeightKg.toFixed(1)} kg
            </span>
          </div>

          <svg
            viewBox="0 0 320 116"
            width="100%"
            height="120"
            role="img"
            aria-label="Gráfico de evolução do peso versus calorias diárias"
          >
            <line
              x1="6"
              x2="314"
              y1={94 - Math.round((effectiveGoalTotal / maxWeekKcal) * 74)}
              y2={94 - Math.round((effectiveGoalTotal / maxWeekKcal) * 74)}
              stroke="rgba(255,255,255,0.16)"
              strokeDasharray="4 4"
            />

            {liveWeek.map((d, idx) => {
              const barH = Math.max(8, Math.round((d.kcal / maxWeekKcal) * 74));
              const x = 11 + idx * 46;
              const y = 94 - barH;
              const over = d.kcal > d.goal;
              return (
                <g key={`${d.day}-${idx}`}>
                  <rect
                    x={x}
                    y={y}
                    width="22"
                    height={barH}
                    rx="6"
                    fill={
                      over
                        ? "rgba(255, 84, 46, 0.72)"
                        : "rgba(16, 185, 129, 0.52)"
                    }
                  />
                  <text
                    x={x + 11}
                    y="110"
                    textAnchor="middle"
                    fill="#929AB0"
                    fontSize="9.5"
                    fontWeight="600"
                  >
                    {d.day}
                  </text>
                </g>
              );
            })}

            <path
              d={dualWeightPath}
              fill="none"
              stroke="#FF542E"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {dualWeightPts.map((pt, idx) => (
              <circle
                key={idx}
                cx={pt.x}
                cy={pt.y}
                r="3.5"
                fill="#14171F"
                stroke="#FF542E"
                strokeWidth="2.2"
              />
            ))}
          </svg>

          <div className="chart-legend mono">
            <span>
              <i style={{ background: "#10B981" }} /> Calorias (kcal)
            </span>
            <span>
              <i style={{ background: "#FF542E" }} /> Peso (kg)
            </span>
          </div>
        </div>
      )}

      {/* 2. Two-Column Porcelain Bento: Weight + Activity */}
      {showMetrics && (
        <div className="bento-two-col">
          <button
            id="card-weight"
            type="button"
            className="bento-card weight"
            onClick={() => {
              setWeightInput(String(latestWeight));
              setShowWeightModal(true);
            }}
          >
            <div className="bento-card-head">
              <div>
                <div className="bento-card-title">Peso</div>
                <div className="bento-card-sub">Toca para registar</div>
              </div>
              <span className="bento-circle-badge">
                {weightDelta <= 0 ? (
                  <ArrowDown size={15} />
                ) : (
                  <ArrowUp size={15} />
                )}
              </span>
            </div>

            <div className="bento-visual">
              <svg
                viewBox="0 0 140 46"
                width="100%"
                height="46"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF542E" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#FF542E" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {weights.length <= 1 && (
                  <line
                    x1="8"
                    x2="132"
                    y1={lastPt.y}
                    y2={lastPt.y}
                    stroke="rgba(255,84,46,0.28)"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                  />
                )}
                {areaPath && weights.length > 1 && (
                  <path d={areaPath} fill="url(#weightFill)" />
                )}
                {linePath && weights.length > 1 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#FF542E"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                <circle
                  cx={lastPt.x}
                  cy={lastPt.y}
                  r="4.2"
                  fill="#FFFFFF"
                  stroke="#FF542E"
                  strokeWidth="2.4"
                />
              </svg>
            </div>

            <div className="bento-card-footer">
              <div>
                <div className="bento-big-num mono">
                  {latestWeight.toFixed(1)}
                </div>
                <div className="bento-foot-lbl">
                  meta {targetWeightKg.toFixed(1)} kg
                </div>
              </div>
              <div className="bento-right-metric">
                <div className="bento-big-num mono">
                  {weightDelta > 0
                    ? `+${weightDelta.toFixed(1)}`
                    : weightDelta.toFixed(1)}
                </div>
                <div className="bento-foot-lbl">Variação</div>
              </div>
            </div>
          </button>

          <button
            id="card-activity"
            type="button"
            className="bento-card activity"
            onClick={() => setShowActivityModal(true)}
          >
            <div className="bento-card-head">
              <div>
                <div className="bento-card-title">Atividade</div>
                <div className="bento-card-sub mono">
                  {todayActivity.burnedKcal} kcal queimadas
                </div>
              </div>
              <span className="bento-circle-badge">
                <Footprints size={15} />
              </span>
            </div>

            <div className="bento-visual">
              <div className="activity-mini-bars">
                {activityWeek.map((d, idx) => {
                  const pct = Math.max(
                    18,
                    Math.round((d.steps / maxSteps) * 100)
                  );
                  const isToday = idx === activityWeek.length - 1;
                  return (
                    <div
                      key={`${d.dayLabel}-${idx}`}
                      className={`activity-mini-bar ${isToday ? "today" : ""}`}
                      style={{ height: `${pct}%` }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="bento-card-footer">
              <div>
                <div className="bento-big-num mono">{todayActivity.steps}</div>
                <div className="bento-foot-lbl">Passos</div>
              </div>
              <div className="bento-right-metric">
                <div className="bento-big-num mono">{avgSteps}</div>
                <div className="bento-foot-lbl">Média 7d</div>
              </div>
            </div>
          </button>
        </div>
      )}

      {/* 3. Hydration & Caffeine Wave Studio */}
      {showWater && (
        <div className="deck-panel-light">
          <div className="deck-panel-head">
            <div style={{ minWidth: 0 }}>
              <div
                className="deck-panel-title"
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Droplets size={15} color="#0EA5E9" />
                <span>Hidratação & Cafeína</span>
              </div>
              <div className="deck-panel-sub mono">
                {drinkTotals.hydrationMl}/{waterGoalMl} ml · {drinkTotals.caffeineMg}/{caffeineLimitMg} mg caf.
              </div>
            </div>
            <span
              className="mono"
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "#0284C7",
                background: "rgba(14,165,233,0.12)",
                padding: "4px 9px",
                borderRadius: 999,
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {waterPct}%
            </span>
          </div>

          {/* Dual progress tracks */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.6fr 1fr",
              gap: 8,
              marginBottom: 12,
            }}
          >
            <div>
              <div
                style={{
                  height: 6,
                  borderRadius: 6,
                  background: "rgba(14,165,233,0.14)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${waterPct}%`,
                    height: "100%",
                    background: "linear-gradient(90deg, #38BDF8, #0284C7)",
                    borderRadius: 6,
                    transition: "width 0.4s ease",
                  }}
                />
              </div>
            </div>
            <div>
              <div
                style={{
                  height: 6,
                  borderRadius: 6,
                  background: "rgba(245,158,11,0.16)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${caffeinePct}%`,
                    height: "100%",
                    background: "#F59E0B",
                    borderRadius: 6,
                    transition: "width 0.4s ease",
                  }}
                />
              </div>
            </div>
          </div>

          {/* 4 Animated Wave Drink Cards */}
          <div className="drink-cards-grid" aria-label="Registo rápido de bebidas">
            {DRINK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                id={`drink-btn-${preset.id}`}
                type="button"
                className="drink-card"
                style={{ background: preset.bgTint }}
                onClick={() => onLogDrink(preset)}
              >
                <span className="drink-card-label">{preset.label}</span>
                <span className="drink-card-ml mono">{preset.volumeMl} ml</span>
                <div
                  className="drink-liquid"
                  style={{
                    background: preset.liquidColor,
                    height: `${preset.fillPercent + 16}%`,
                  }}
                >
                  <svg
                    className="drink-wave-svg"
                    viewBox="0 0 120 14"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M0 7 Q 30 0, 60 7 T 120 7 L 120 14 L 0 14 Z"
                      fill={preset.liquidColor}
                    />
                  </svg>
                </div>
                <span className="drink-card-plus" aria-hidden="true">
                  <Plus size={12} />
                </span>
              </button>
            ))}
          </div>

          {/* Today's logged drinks */}
          {drinks.length > 0 && (
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid rgba(13,15,20,0.08)",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              {drinks.map((drink) => (
                <div
                  key={drink.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "7px 10px",
                    borderRadius: 12,
                    background: "#F3F4F7",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: drink.color,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontSize: "0.78rem", fontWeight: 700 }}>
                      {drink.name}
                    </span>
                    <span
                      className="mono"
                      style={{ fontSize: "0.7rem", color: "#525969" }}
                    >
                      {drink.volumeMl} ml
                      {drink.caffeineMg > 0 ? ` · ${drink.caffeineMg}mg` : ""}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      className="mono"
                      style={{ fontSize: "0.66rem", color: "#8B92A3" }}
                    >
                      {drink.time}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteDrink(drink.id)}
                      title="Remover bebida"
                      aria-label={`Remover ${drink.name}`}
                      style={{ color: "#8B92A3", padding: 3 }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Obsidian Fasting Instrument */}
      {showFasting && (
        <div className="fasting-card">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <div className="fasting-title">Jejum</div>
              {fasting.isActive && (
                <span className="fasting-phase-badge">
                  <span className="phase-live-dot" />
                  {fastingStage.label}
                </span>
              )}
            </div>
            <div className="fasting-sub mono">
              {fasting.isActive
                ? fastingStage.detail
                : `${fasting.targetHours}:${24 - fasting.targetHours} · Em pausa`}
            </div>

            <div className="fasting-protocol-row">
              {[14, 16, 18, 20].map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  className={`protocol-chip mono ${
                    fasting.targetHours === hrs ? "active" : ""
                  }`}
                  onClick={() => onChangeFastingTarget(hrs)}
                >
                  {hrs}:{24 - hrs}
                </button>
              ))}
            </div>

            <div className="fasting-progress-track">
              <div
                className="fasting-progress-fill"
                style={{ width: `${fasting.isActive ? fastPct : 18}%` }}
              >
                <Utensils size={11} />
              </div>
              <div className="fasting-progress-rem">
                <Moon size={11} />
              </div>
            </div>

            <div className="fasting-stats-row">
              <div>
                <div className="fasting-stat-val mono">
                  {fasting.isActive ? formatDuration(elapsedMs) : "0:00"}
                </div>
                <div className="fasting-stat-lbl">Decorrido</div>
              </div>
              <div>
                <div className="fasting-stat-val mono">
                  {fasting.isActive
                    ? formatDuration(remainingMs)
                    : `${fasting.targetHours}:00`}
                </div>
                <div className="fasting-stat-lbl">Restante</div>
              </div>
            </div>

            <button
              type="button"
              className="fasting-toggle-btn"
              onClick={onToggleFasting}
            >
              {fasting.isActive
                ? "Terminar jejum"
                : `Iniciar jejum ${fasting.targetHours}:${24 - fasting.targetHours}`}
            </button>
          </div>

          <div className="fasting-bars" aria-label="Histórico semanal de jejum">
            {fasting.weeklyHours.map((item, idx) => {
              const pct = Math.min(100, Math.round((item.hours / 18) * 100));
              const isToday = idx === fasting.weeklyHours.length - 1;
              return (
                <div key={`${item.day}-${idx}`} className="fasting-bar-col">
                  <div className="fasting-bar-track">
                    <div
                      className={`fasting-bar-fill ${isToday ? "today" : ""}`}
                      style={{ height: `${Math.max(12, pct)}%` }}
                    />
                  </div>
                  <span className="fasting-day-lbl">{item.day}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Despensa & Receitas */}
      {showPantry && (
        <div className="deck-panel-light">
          <div className="deck-panel-head">
            <div>
              <span className="deck-panel-title">Despensa & Receitas</span>
              <div className="deck-panel-sub">Repete em 1 toque no Diário</div>
            </div>
            <button
              id="btn-new-recipe"
              type="button"
              onClick={onOpenRecipeBuilder}
              style={{
                height: 34,
                padding: "0 12px",
                borderRadius: 999,
                background: "#FF542E",
                color: "#FFFFFF",
                fontSize: "0.73rem",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <ChefHat size={13} />
              <span>Nova receita</span>
            </button>
          </div>
          {pantry.length === 0 ? (
            <p style={{ fontSize: "0.78rem", color: "#525969" }}>
              Sem favoritos ainda. Cria uma receita ou guarda qualquer refeição
              registada.
            </p>
          ) : (
            <div className="pantry-grid">
              {pantry.map((item) => (
                <div key={item.id} className="pantry-card-wrap">
                  <button
                    type="button"
                    className="pantry-btn"
                    onClick={() => onAddPantryItem(item)}
                  >
                    <span className="pantry-btn-title">
                      {item.isRecipe ? "🍳 " : ""}
                      {item.title}
                    </span>
                    <span className="pantry-btn-meta mono">
                      {item.kcal} kcal · {item.protein}g P · {item.serving}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="pantry-del-btn"
                    onClick={() => onDeletePantryItem(item.id)}
                    title="Remover da Despensa"
                    aria-label={`Remover ${item.title}`}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Weight Modal (Obsidian Dark) */}
      {showWeightModal && (
        <div
          className="sheet-backdrop"
          onClick={() => setShowWeightModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="ai-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-top-bar">
              <span className="sheet-title-badge">Peso & Evolução</span>
              <button
                type="button"
                className="sheet-close-btn"
                onClick={() => setShowWeightModal(false)}
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>

            <div
              className="mono"
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 8,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  background: "#181B24",
                  borderRadius: 14,
                  padding: 10,
                }}
              >
                <div style={{ fontSize: "0.66rem", color: "#929AB0" }}>Atual</div>
                <div style={{ fontSize: "1rem", fontWeight: 700 }}>
                  {latestWeight.toFixed(1)} kg
                </div>
              </div>
              <div
                style={{
                  background: "#181B24",
                  borderRadius: 14,
                  padding: 10,
                }}
              >
                <div style={{ fontSize: "0.66rem", color: "#929AB0" }}>Objetivo</div>
                <div style={{ fontSize: "1rem", fontWeight: 700 }}>
                  {targetWeightKg.toFixed(1)} kg
                </div>
              </div>
              <div
                style={{
                  background: "#181B24",
                  borderRadius: 14,
                  padding: 10,
                }}
              >
                <div style={{ fontSize: "0.66rem", color: "#929AB0" }}>Média/dia</div>
                <div style={{ fontSize: "1rem", fontWeight: 700 }}>
                  {avgWeeklyKcal}
                </div>
              </div>
            </div>

            <div className="field-group" style={{ marginBottom: 14 }}>
              <label className="field-label" htmlFor="weight-kg-input">
                Registar novo peso (kg)
              </label>
              <input
                id="weight-kg-input"
                className="field-input mono"
                type="text"
                inputMode="decimal"
                placeholder="74.5"
                value={weightInput}
                onChange={(e) =>
                  setWeightInput(
                    e.target.value.replace(/[^\d.,]/g, "").slice(0, 5)
                  )
                }
              />
            </div>
            <button
              type="button"
              className="primary-cta-btn"
              onClick={() => {
                const parsed = parseFloat(weightInput.replace(",", "."));
                if (!Number.isNaN(parsed) && parsed > 30 && parsed < 250) {
                  onLogWeight(Number(parsed.toFixed(1)));
                  setShowWeightModal(false);
                }
              }}
            >
              Guardar peso
            </button>
          </div>
        </div>
      )}

      {/* Activity Modal (Obsidian Dark) */}
      {showActivityModal && (
        <div
          className="sheet-backdrop"
          onClick={() => setShowActivityModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="ai-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-top-bar">
              <span className="sheet-title-badge">Adicionar treino ou passos</span>
              <button
                type="button"
                className="sheet-close-btn"
                onClick={() => setShowActivityModal(false)}
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>
            <div className="field-group" style={{ marginBottom: 10 }}>
              <label className="field-label" htmlFor="workout-name-input">
                Atividade
              </label>
              <input
                id="workout-name-input"
                className="field-input"
                value={workoutName}
                onChange={(e) => setWorkoutName(e.target.value)}
                placeholder="Ex.: Corrida matinal, Ginásio"
              />
            </div>
            <div className="form-grid">
              <div className="field-group">
                <label className="field-label" htmlFor="workout-kcal-input">
                  Calorias queimadas
                </label>
                <input
                  id="workout-kcal-input"
                  className="field-input mono"
                  type="text"
                  inputMode="numeric"
                  value={workoutKcal}
                  onChange={(e) =>
                    setWorkoutKcal(e.target.value.replace(/[^\d]/g, "").slice(0, 4))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="workout-steps-input">
                  Passos adicionais
                </label>
                <input
                  id="workout-steps-input"
                  className="field-input mono"
                  type="text"
                  inputMode="numeric"
                  value={extraSteps}
                  onChange={(e) =>
                    setExtraSteps(e.target.value.replace(/[^\d]/g, "").slice(0, 5))
                  }
                />
              </div>
            </div>
            <button
              type="button"
              className="primary-cta-btn"
              onClick={() => {
                onLogWorkout(
                  Math.max(0, parseInt(extraSteps, 10) || 0),
                  Math.max(0, parseInt(workoutKcal, 10) || 0),
                  workoutName.trim() || "Treino"
                );
                setShowActivityModal(false);
              }}
            >
              Registar atividade
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
