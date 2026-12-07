"use client";

import {
  ArrowDown,
  ArrowUp,
  Droplets,
  Footprints,
  Moon,
  Package,
  Plus,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DRINK_PRESETS } from "@/lib/nutrition";
import type {
  ActiveDeckTab,
  ActivityDay,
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
  weightDelta: number;
  activityWeek: ActivityDay[];
  todayActivity: ActivityDay;
  avgSteps: number;
  pantry: PantryItem[];
  fasting: FastingState;
  weeklyCalories: { day: string; kcal: number; goal: number }[];
  todayKcal: number;
  effectiveGoalTotal: number;
  hydrationRatio: number;
  caffeineRatio: number;
  onLogDrink: (preset: DrinkPreset) => void;
  onAddPantryItem: (item: PantryItem) => void;
  onDeletePantryItem: (id: string) => void;
  onToggleFasting: () => void;
  onChangeFastingTarget: (hours: number) => void;
  onLogWeight: (kg: number) => void;
  onLogWorkout: (stepsToAdd: number, burnedKcal: number, workoutName: string) => void;
}

function formatDuration(ms: number) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}:${String(mins).padStart(2, "0")}`;
}

export function BentoDeck({
  activeTab,
  onChangeTab,
  weights,
  latestWeight,
  weightDelta,
  activityWeek,
  todayActivity,
  avgSteps,
  pantry,
  fasting,
  weeklyCalories,
  todayKcal,
  effectiveGoalTotal,
  hydrationRatio,
  caffeineRatio,
  onLogDrink,
  onAddPantryItem,
  onDeletePantryItem,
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
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const targetMs = fasting.targetHours * 60 * 60 * 1000;
  const elapsedMs = fasting.isActive
    ? nowMs !== null
      ? Math.max(0, nowMs - new Date(fasting.startedAtIso).getTime())
      : 5 * 60 * 60 * 1000
    : 0;
  const remainingMs = Math.max(0, targetMs - elapsedMs);
  const fastPct = Math.min(100, Math.max(12, Math.round((elapsedMs / targetMs) * 100)));

  const minW = Math.min(...weights.map((w) => w.kg), latestWeight - 0.5);
  const maxW = Math.max(...weights.map((w) => w.kg), latestWeight + 0.5);
  const rangeW = Math.max(0.4, maxW - minW);
  const sparkPoints = weights.map((w, idx) => {
    const x = weights.length <= 1 ? 70 : 8 + (idx / (weights.length - 1)) * 124;
    const y = 38 - ((w.kg - minW) / rangeW) * 28;
    return { x, y };
  });
  const linePath = sparkPoints
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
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
  const maxWeekKcal = Math.max(
    ...liveWeek.map((d) => Math.max(d.kcal, d.goal)),
    2200
  );

  const totalSlots = 8;
  const filledHydrationSlots = Math.min(
    totalSlots,
    Math.round(hydrationRatio * totalSlots)
  );
  const caffeineSlots = Math.min(2, Math.round(caffeineRatio * 2));

  return (
    <div className="bento-deck">
      <div className="pill-row" role="tablist" aria-label="Secções rápidas">
        <button
          id="pill-water"
          type="button"
          className={`deck-pill ${activeTab === "water" ? "active" : ""}`}
          onClick={() => onChangeTab(activeTab === "water" ? "overview" : "water")}
        >
          <span className="pill-dot-icon blue">
            <Droplets size={12} />
          </span>
          <span>Água</span>
        </button>

        <button
          id="pill-fasting"
          type="button"
          className={`deck-pill ${activeTab === "fasting" ? "active" : ""}`}
          onClick={() => onChangeTab(activeTab === "fasting" ? "overview" : "fasting")}
        >
          <span className="pill-dot-icon amber">
            <Moon size={12} />
          </span>
          <span>Jejum</span>
        </button>

        <button
          id="pill-pantry"
          type="button"
          className={`deck-pill ${activeTab === "pantry" ? "active" : ""}`}
          onClick={() => onChangeTab(activeTab === "pantry" ? "overview" : "pantry")}
        >
          <span className="pill-dot-icon green">
            <Package size={12} />
          </span>
          <span>Despensa</span>
        </button>

        <button
          id="pill-week"
          type="button"
          className={`deck-pill ${activeTab === "week" ? "active" : ""}`}
          onClick={() => onChangeTab(activeTab === "week" ? "overview" : "week")}
        >
          <span>Semana</span>
        </button>

        <button
          id="pill-month"
          type="button"
          className={`deck-pill ${activeTab === "month" ? "active" : ""}`}
          onClick={() => onChangeTab(activeTab === "month" ? "overview" : "month")}
        >
          <span>Mês</span>
        </button>
      </div>

      {activeTab === "water" && (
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
              />
              <span className="drink-card-plus" aria-hidden="true">
                <Plus size={12} />
              </span>
            </button>
          ))}
        </div>
      )}

      {activeTab === "fasting" && (
        <div className="fasting-card">
          <div>
            <div className="fasting-head">
              <div>
                <div className="fasting-title">Jejum</div>
                <div className="fasting-sub mono">
                  {fasting.targetHours}:{24 - fasting.targetHours} ·{" "}
                  {fasting.isActive ? "Ativo agora" : "Em pausa"}
                </div>
              </div>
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

      {activeTab === "pantry" && (
        <div className="deck-panel">
          <div className="deck-panel-head">
            <span className="deck-panel-title">Despensa rápida</span>
            <span className="deck-panel-sub">1 toque para registar</span>
          </div>
          {pantry.length === 0 ? (
            <p style={{ fontSize: "0.78rem", color: "#989da6" }}>
              Sem favoritos ainda. Toca em qualquer refeição registada e escolhe
              “Guardar Despensa”.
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
                    <span className="pantry-btn-title">{item.title}</span>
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

      {(activeTab === "week" || activeTab === "month") && (
        <div className="deck-panel">
          <div className="deck-panel-head">
            <span className="deck-panel-title">
              {activeTab === "week" ? "Últimos 7 dias" : "Tendência mensal"}
            </span>
            <span className="deck-panel-sub mono">
              Meta {effectiveGoalTotal} kcal/dia
            </span>
          </div>
          <div className="week-chart-bars">
            {liveWeek.map((d) => {
              const pct = Math.min(100, Math.round((d.kcal / maxWeekKcal) * 100));
              const over = d.kcal > d.goal;
              return (
                <div key={d.day} className="week-bar-col">
                  <span className="week-bar-val mono">{d.kcal}</span>
                  <div
                    className={`week-bar-pill ${over ? "over" : ""}`}
                    style={{ height: `${Math.max(10, pct)}%` }}
                  />
                  <span className="week-bar-day">{d.day}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bento 2-column Peso + Atividade */}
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
            <span className="bento-card-title">Peso</span>
            <span className="bento-circle-badge">
              {weightDelta <= 0 ? <ArrowDown size={15} /> : <ArrowUp size={15} />}
            </span>
          </div>

          <div className="bento-visual">
            <svg viewBox="0 0 140 46" width="100%" height="46" aria-hidden="true">
              <defs>
                <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d48024" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#d48024" stopOpacity="0" />
                </linearGradient>
              </defs>
              {areaPath && <path d={areaPath} fill="url(#weightFill)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#cf761d"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              <circle
                cx={lastPt.x}
                cy={lastPt.y}
                r="4"
                fill="#ecd39c"
                stroke="#cf761d"
                strokeWidth="2.2"
              />
            </svg>
          </div>

          <div className="bento-card-footer">
            <div>
              <div className="bento-big-num mono">{latestWeight.toFixed(1)}</div>
              <div className="bento-foot-lbl">kg</div>
            </div>
            <div className="bento-right-metric">
              <div className="bento-big-num mono">
                {weightDelta > 0 ? `+${weightDelta}` : weightDelta.toFixed(1)}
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
                {todayActivity.steps} passos
              </div>
            </div>
            <span className="bento-circle-badge">
              <Footprints size={15} />
            </span>
          </div>

          <div className="bento-visual">
            <div className="activity-mini-bars">
              {activityWeek.map((d, idx) => {
                const pct = Math.max(18, Math.round((d.steps / maxSteps) * 100));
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
              <div className="bento-foot-lbl">Média</div>
            </div>
          </div>
        </button>
      </div>

      {/* Bottom Hydration Segment Bar */}
      <div className="hydration-mini-strip">
        <div className="hydration-segments" aria-label="Progresso de hidratação">
          {Array.from({ length: totalSlots }).map((_, idx) => {
            const isCaf = idx < caffeineSlots;
            const isHyd = idx >= caffeineSlots && idx < filledHydrationSlots;
            return (
              <span
                key={idx}
                className={`hydration-seg ${
                  isCaf ? "caffeine" : isHyd ? "filled" : ""
                }`}
              />
            );
          })}
        </div>
        <button
          type="button"
          className="hydration-quick-btn"
          onClick={() => onLogDrink(DRINK_PRESETS[0])}
          title="Adicionar 330 ml de água"
        >
          <Droplets size={16} />
        </button>
      </div>

      {/* Weight Quick Log Modal */}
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
              <span className="sheet-title-badge">Registar peso de hoje</span>
              <button
                type="button"
                className="sheet-close-btn"
                onClick={() => setShowWeightModal(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="field-group" style={{ marginBottom: 14 }}>
              <label className="field-label" htmlFor="weight-kg-input">
                Peso atual (kg)
              </label>
              <input
                id="weight-kg-input"
                className="field-input mono"
                type="number"
                step="0.1"
                min="35"
                max="220"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="primary-cta-btn"
              onClick={() => {
                const parsed = parseFloat(weightInput);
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

      {/* Activity / Workout Quick Log Modal */}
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
                  type="number"
                  min="0"
                  max="2000"
                  value={workoutKcal}
                  onChange={(e) => setWorkoutKcal(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="workout-steps-input">
                  Passos adicionais
                </label>
                <input
                  id="workout-steps-input"
                  className="field-input mono"
                  type="number"
                  min="0"
                  max="40000"
                  value={extraSteps}
                  onChange={(e) => setExtraSteps(e.target.value)}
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
    </div>
  );
}
