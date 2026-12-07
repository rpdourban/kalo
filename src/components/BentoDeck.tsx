"use client";

import {
  ArrowDown,
  ArrowUp,
  Droplets,
  Footprints,
  Moon,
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
  if (hrs < 16) return { label: "Lipólise", detail: "Queima de gordura ativa" };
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

  const showAll = activeTab === "overview" || activeTab === "pantry";
  const showChart = showAll || activeTab === "month" || activeTab === "week";
  const showMetrics = showAll || activeTab === "month" || activeTab === "week";
  const showWater = showAll || activeTab === "water";
  const showFasting = showAll || activeTab === "fasting";

  return (
    <section
      className="airy-stack"
      aria-label="Corpo, hidratação, jejum e evolução"
    >
      {/* Clean 4-pill Filter Row */}
      <div className="pill-row" role="tablist" aria-label="Filtrar secções do corpo">
        <button
          id="pill-overview"
          type="button"
          className={`deck-pill ${showAll ? "active" : ""}`}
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
          <Droplets size={12} color={activeTab === "water" ? "#7DD3FC" : "#00A6FB"} />
          <span>Hidratação</span>
        </button>

        <button
          id="pill-fasting"
          type="button"
          className={`deck-pill ${activeTab === "fasting" ? "active" : ""}`}
          onClick={() =>
            onChangeTab(activeTab === "fasting" ? "overview" : "fasting")
          }
        >
          <Moon size={12} color={activeTab === "fasting" ? "#C7CBFF" : "#5B5FEF"} />
          <span>Jejum</span>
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
          <TrendingUp
            size={12}
            color={
              activeTab === "month" || activeTab === "week" ? "#6EE7B7" : "#10C65A"
            }
          />
          <span>Evolução</span>
        </button>
      </div>

      {/* 1. Pure White Gallery Chart: Weight vs Average Calories */}
      {showChart && (
        <div className="deck-panel-light">
          <div className="deck-panel-head">
            <div style={{ minWidth: 0 }}>
              <span className="deck-panel-title">Peso vs. Média Calórica</span>
              <div className="deck-panel-sub tabular">
                Média {avgWeeklyKcal} kcal/dia · {latestWeight.toFixed(1)} kg
              </div>
            </div>
            <span
              className="tabular"
              style={{
                fontSize: "0.69rem",
                fontWeight: 700,
                padding: "4px 9px",
                borderRadius: 999,
                background: "#E6F9EE",
                color: "#0B9A45",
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
              stroke="#E5E8F0"
              strokeDasharray="4 4"
            />

            {liveWeek.map((d, idx) => {
              const barH = Math.max(8, Math.round((d.kcal / maxWeekKcal) * 74));
              const x = 11 + idx * 46;
              const y = 94 - barH;
              const over = d.kcal > d.goal;
              const isTodayBar = idx === liveWeek.length - 1;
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
                        ? "rgba(255, 77, 79, 0.78)"
                        : isTodayBar
                          ? "#00A6FB"
                          : "#DCEAFE"
                    }
                  />
                  <text
                    x={x + 11}
                    y="110"
                    textAnchor="middle"
                    fill={isTodayBar ? "#111318" : "#9AA1AD"}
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
              stroke="#5B5FEF"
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
                fill="#FFFFFF"
                stroke="#5B5FEF"
                strokeWidth="2.2"
              />
            ))}
          </svg>

          <div className="chart-legend tabular">
            <span>
              <i style={{ background: "#00A6FB" }} /> Calorias (kcal)
            </span>
            <span>
              <i style={{ background: "#5B5FEF" }} /> Peso (kg)
            </span>
          </div>
        </div>
      )}

      {/* 2. Two-Column Gallery White Bento: Weight + Activity */}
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
                  <ArrowDown size={14} />
                ) : (
                  <ArrowUp size={14} />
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
                    <stop offset="0%" stopColor="#FF4D4F" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#FF4D4F" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {weights.length <= 1 && (
                  <line
                    x1="8"
                    x2="132"
                    y1={lastPt.y}
                    y2={lastPt.y}
                    stroke="rgba(255,77,79,0.28)"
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
                    stroke="#FF4D4F"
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
                  stroke="#FF4D4F"
                  strokeWidth="2.4"
                />
              </svg>
            </div>

            <div className="bento-card-footer">
              <div>
                <div className="bento-big-num tabular">
                  {latestWeight.toFixed(1)}
                </div>
                <div className="bento-foot-lbl">
                  meta {targetWeightKg.toFixed(1)} kg
                </div>
              </div>
              <div className="bento-right-metric">
                <div className="bento-big-num tabular">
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
                <div className="bento-card-sub tabular">
                  {todayActivity.burnedKcal} kcal queimadas
                </div>
              </div>
              <span className="bento-circle-badge">
                <Footprints size={14} />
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
                <div className="bento-big-num tabular">{todayActivity.steps}</div>
                <div className="bento-foot-lbl">Passos</div>
              </div>
              <div className="bento-right-metric">
                <div className="bento-big-num tabular">{avgSteps}</div>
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
                <Droplets size={15} color="#00A6FB" />
                <span>Hidratação & Cafeína</span>
              </div>
              <div className="deck-panel-sub tabular">
                {drinkTotals.hydrationMl}/{waterGoalMl} ml ·{" "}
                {drinkTotals.caffeineMg}/{caffeineLimitMg} mg caf.
              </div>
            </div>
            <span
              className="tabular"
              style={{
                fontSize: "0.74rem",
                fontWeight: 700,
                color: "#0284C7",
                background: "#E3F4FE",
                padding: "4px 9px",
                borderRadius: 999,
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {waterPct}%
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.6fr 1fr",
              gap: 8,
              marginBottom: 12,
            }}
          >
            <div
              style={{
                height: 6,
                borderRadius: 6,
                background: "#E3F4FE",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${waterPct}%`,
                  height: "100%",
                  background: "#00A6FB",
                  borderRadius: 6,
                  transition: "width 0.4s ease",
                }}
              />
            </div>
            <div
              style={{
                height: 6,
                borderRadius: 6,
                background: "#FEF4E2",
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
                <span className="drink-card-ml tabular">{preset.volumeMl} ml</span>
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

          {drinks.length > 0 && (
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid #F0F2F5",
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
                    background: "#F5F6F8",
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
                    <span style={{ fontSize: "0.78rem", fontWeight: 600 }}>
                      {drink.name}
                    </span>
                    <span
                      className="tabular"
                      style={{ fontSize: "0.7rem", color: "#68707D" }}
                    >
                      {drink.volumeMl} ml
                      {drink.caffeineMg > 0 ? ` · ${drink.caffeineMg}mg` : ""}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      className="tabular"
                      style={{ fontSize: "0.66rem", color: "#9AA1AD" }}
                    >
                      {drink.time}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteDrink(drink.id)}
                      title="Remover bebida"
                      aria-label={`Remover ${drink.name}`}
                      style={{ color: "#9AA1AD", padding: 3 }}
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

      {/* 4. Airy White Fasting Card */}
      {showFasting && (
        <div className="fasting-card-airy">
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
            <div className="fasting-sub tabular">
              {fasting.isActive
                ? fastingStage.detail
                : `${fasting.targetHours}:${24 - fasting.targetHours} · Em pausa`}
            </div>

            <div className="fasting-protocol-row">
              {[14, 16, 18, 20].map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  className={`protocol-chip tabular ${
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
                <Utensils size={10} />
              </div>
              <div className="fasting-progress-rem">
                <Moon size={10} />
              </div>
            </div>

            <div className="fasting-stats-row">
              <div>
                <div className="fasting-stat-val tabular">
                  {fasting.isActive ? formatDuration(elapsedMs) : "0:00"}
                </div>
                <div className="fasting-stat-lbl">Decorrido</div>
              </div>
              <div>
                <div className="fasting-stat-val tabular">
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

      {/* Weight Modal */}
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
              <div style={{ background: "#FFFFFF", border: "1px solid rgba(17,19,24,0.08)", borderRadius: 14, padding: 10 }}>
                <div style={{ fontSize: "0.66rem", color: "#68707D" }}>Atual</div>
                <div style={{ fontSize: "1rem", fontWeight: 700 }}>
                  {latestWeight.toFixed(1)} kg
                </div>
              </div>
              <div style={{ background: "#FFFFFF", border: "1px solid rgba(17,19,24,0.08)", borderRadius: 14, padding: 10 }}>
                <div style={{ fontSize: "0.66rem", color: "#68707D" }}>Objetivo</div>
                <div style={{ fontSize: "1rem", fontWeight: 700 }}>
                  {targetWeightKg.toFixed(1)} kg
                </div>
              </div>
              <div style={{ background: "#FFFFFF", border: "1px solid rgba(17,19,24,0.08)", borderRadius: 14, padding: 10 }}>
                <div style={{ fontSize: "0.66rem", color: "#68707D" }}>Média/dia</div>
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

      {/* Activity Modal */}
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
