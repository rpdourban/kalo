"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Footprints,
  Minus,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { calculateGoals } from "@/lib/nutrition";
import type { ActivityLevel, GoalType, Sex, UserProfile } from "@/types/kalo";

interface RulesOnboardingModalProps {
  profile: UserProfile;
  initialStep?: 1 | 2 | 3;
  onSave: (updated: UserProfile) => void;
  onClose: () => void;
}

export function RulesOnboardingModal({
  profile,
  initialStep = 1,
  onSave,
  onClose,
}: RulesOnboardingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [name, setName] = useState(profile.name);
  const [sex, setSex] = useState<Sex>(profile.sex);
  const [ageInput, setAgeInput] = useState(String(profile.age));
  const [heightInput, setHeightInput] = useState(String(profile.heightCm));
  const [weightInput, setWeightInput] = useState(
    String(profile.currentWeightKg)
  );
  const [targetWeightInput, setTargetWeightInput] = useState(
    String(profile.targetWeightKg)
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile.activityLevel
  );
  const [goalType, setGoalType] = useState<GoalType>(profile.goalType);
  const [rollover, setRollover] = useState(profile.rolloverUnusedKcal);
  const [addBurned, setAddBurned] = useState(profile.addBurnedKcal);

  const parseNum = (raw: string, fallback: number, min: number, max: number) => {
    const n = parseFloat(raw.replace(",", "."));
    if (Number.isNaN(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };

  const age = Math.round(parseNum(ageInput, profile.age || 28, 14, 99));
  const heightCm = Math.round(
    parseNum(heightInput, profile.heightCm || 177, 120, 230)
  );
  const weightKg = Number(
    parseNum(weightInput, profile.currentWeightKg || 74.8, 35, 240).toFixed(1)
  );
  const targetWeightKg = Number(
    parseNum(targetWeightInput, profile.targetWeightKg || 71.5, 35, 240).toFixed(1)
  );

  const computed = calculateGoals({
    sex,
    age,
    heightCm,
    weightKg,
    activityLevel,
    goalType,
  });

  const simBase = computed.baseKcalGoal;
  const simUnused = profile.yesterdayUnusedKcal || 169;
  const simWorkout = 280;

  function finish() {
    onSave({
      ...profile,
      name: name.trim() || profile.name,
      sex,
      age,
      heightCm,
      currentWeightKg: weightKg,
      targetWeightKg,
      activityLevel,
      goalType,
      baseKcalGoal: computed.baseKcalGoal,
      carbsGoal: computed.carbsGoal,
      proteinGoal: computed.proteinGoal,
      fatGoal: computed.fatGoal,
      waterGoalMl: computed.waterGoalMl,
      rolloverUnusedKcal: rollover,
      addBurnedKcal: addBurned,
      onboardingCompleted: true,
    });
    onClose();
  }

  return (
    <div
      className="sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Configurar objetivo e metas"
    >
      <div className="rules-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rules-progress-bar">
          <button
            type="button"
            className="sheet-close-btn"
            onClick={() => {
              if (step === 1) onClose();
              else setStep((s) => (s === 3 ? 2 : 1));
            }}
            aria-label="Voltar"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="rules-track">
            <div
              className="rules-track-fill"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>

          <button
            type="button"
            onClick={() => setStep(step === 1 ? 2 : step === 2 ? 3 : 1)}
            style={{ fontSize: "0.74rem", color: "#68707D", fontWeight: 600 }}
          >
            {step}/3
          </button>
        </div>

        {/* STEP 1: Complete Onboarding & TMB/TDEE Calculator */}
        {step === 1 && (
          <>
            <h2 className="rules-heading">O teu plano e objetivo</h2>
            <p className="rules-subtitle">
              Calculamos TMB, TDEE e a tua meta diária de calorias e macros.
            </p>

            <div className="sim-card" style={{ padding: 14, marginBottom: 14 }}>
              <div className="sim-goal-row" style={{ marginBottom: 6 }}>
                <span className="sim-big-kcal mono">
                  {computed.baseKcalGoal}{" "}
                  <small style={{ fontSize: "0.86rem", color: "#68707D" }}>
                    kcal/dia
                  </small>
                </span>
                <span className="sim-bonus-pill green mono">
                  {computed.proteinGoal}g prot
                </span>
              </div>

              <div
                className="mono"
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 6,
                  fontSize: "0.72rem",
                  color: "#4B5563",
                  paddingBottom: 8,
                  marginBottom: 8,
                  borderBottom: "1px solid rgba(17,19,24,0.07)",
                }}
              >
                <span>
                  TMB (basal): <strong style={{ color: "#111318" }}>{computed.bmr} kcal</strong>
                </span>
                <span>
                  TDEE (manut.): <strong style={{ color: "#111318" }}>{computed.tdee} kcal</strong>
                </span>
              </div>

              <div className="mono" style={{ fontSize: "0.72rem", color: "#68707D" }}>
                Hidratos {computed.carbsGoal}g · Gorduras {computed.fatGoal}g · Água{" "}
                {computed.waterGoalMl} ml
              </div>
            </div>

            <div className="field-group" style={{ marginBottom: 10 }}>
              <label className="field-label" htmlFor="prof-name">
                O teu nome
              </label>
              <input
                id="prof-name"
                className="field-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Tomás"
              />
            </div>

            <div className="form-grid">
              <div className="field-group">
                <label className="field-label" htmlFor="prof-sex">
                  Sexo
                </label>
                <select
                  id="prof-sex"
                  className="field-input"
                  value={sex}
                  onChange={(e) => setSex(e.target.value as Sex)}
                >
                  <option value="male">Masculino</option>
                  <option value="female">Feminino</option>
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="prof-age">
                  Idade (anos)
                </label>
                <input
                  id="prof-age"
                  className="field-input mono"
                  type="text"
                  inputMode="numeric"
                  value={ageInput}
                  onChange={(e) =>
                    setAgeInput(e.target.value.replace(/[^\d]/g, "").slice(0, 2))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="prof-height">
                  Altura (cm)
                </label>
                <input
                  id="prof-height"
                  className="field-input mono"
                  type="text"
                  inputMode="numeric"
                  value={heightInput}
                  onChange={(e) =>
                    setHeightInput(e.target.value.replace(/[^\d]/g, "").slice(0, 3))
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="prof-weight">
                  Peso atual (kg)
                </label>
                <input
                  id="prof-weight"
                  className="field-input mono"
                  type="text"
                  inputMode="decimal"
                  value={weightInput}
                  onChange={(e) =>
                    setWeightInput(
                      e.target.value.replace(/[^\d.,]/g, "").slice(0, 5)
                    )
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="prof-target-weight">
                  Peso objetivo (kg)
                </label>
                <input
                  id="prof-target-weight"
                  className="field-input mono"
                  type="text"
                  inputMode="decimal"
                  value={targetWeightInput}
                  onChange={(e) =>
                    setTargetWeightInput(
                      e.target.value.replace(/[^\d.,]/g, "").slice(0, 5)
                    )
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="prof-act">
                  Atividade
                </label>
                <select
                  id="prof-act"
                  className="field-input"
                  value={activityLevel}
                  onChange={(e) =>
                    setActivityLevel(e.target.value as ActivityLevel)
                  }
                >
                  <option value="sedentary">Sedentário</option>
                  <option value="light">Leve (1-3x/sem)</option>
                  <option value="moderate">Moderado (3-5x/sem)</option>
                  <option value="active">Ativo (6-7x/sem)</option>
                </select>
              </div>
            </div>

            <div className="field-group" style={{ marginBottom: 10 }}>
              <label className="field-label">Objetivo principal</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
                {(
                  [
                    { id: "lose", label: "Perder gordura" },
                    { id: "maintain", label: "Manter" },
                    { id: "gain", label: "Ganhar massa" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGoalType(opt.id)}
                    style={{
                      height: 38,
                      borderRadius: 11,
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      border:
                        goalType === opt.id
                          ? "1.5px solid #111318"
                          : "1px solid rgba(17,19,24,0.1)",
                      background:
                        goalType === opt.id
                          ? "#111318"
                          : "#FFFFFF",
                      color: goalType === opt.id ? "#FFFFFF" : "#68707D",
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="primary-cta-btn"
              style={{ marginTop: "auto" }}
              onClick={() => setStep(2)}
            >
              Continuar para regras
            </button>
          </>
        )}

        {/* STEP 2: Rollover Unused Calories */}
        {step === 2 && (
          <>
            <h2 className="rules-heading">Acumular calorias não usadas?</h2>
            <p className="rules-subtitle">O que sobra hoje passa para amanhã.</p>

            <div className="sim-card">
              <div className="sim-top-row">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="sim-icon-box blue">
                    <RefreshCw size={17} />
                  </span>
                  <div style={{ fontSize: "0.86rem", fontWeight: 700 }}>
                    Ontem{" "}
                    <span
                      className="mono"
                      style={{ color: "#68707D", fontWeight: 500 }}
                    >
                      {simBase - simUnused} de {simBase}
                    </span>
                  </div>
                </div>
                <span
                  className="mono"
                  style={{ fontSize: "0.78rem", color: "#2563EB", fontWeight: 700 }}
                >
                  {simUnused} kcal restantes
                </span>
              </div>

              <div style={{ fontSize: "0.76rem", color: "#68707D", marginBottom: 6 }}>
                Meta de hoje
              </div>

              <div className="sim-goal-row">
                <span className="sim-big-kcal mono">
                  {rollover ? simBase + simUnused : simBase}{" "}
                  <small style={{ fontSize: "0.9rem", color: "#68707D" }}>kcal</small>
                </span>
                {rollover && (
                  <span className="sim-bonus-pill blue mono">+{simUnused}</span>
                )}
              </div>

              <div className="sim-bar-wrap">
                <div className="sim-bar-base" />
                {rollover && <div className="sim-bar-extra blue" />}
              </div>

              <div
                className="mono"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.72rem",
                  color: "#68707D",
                  paddingBottom: 12,
                  borderBottom: "1px solid rgba(17,19,24,0.07)",
                  marginBottom: 12,
                }}
              >
                <span>● {simBase} base</span>
                <span style={{ color: "#2563EB" }}>● +{simUnused} de ontem</span>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.78rem",
                  color: "#68707D",
                }}
              >
                <span>Sem acumular</span>
                <span className="mono" style={{ color: "#111318", fontWeight: 700 }}>
                  {simBase} kcal
                </span>
              </div>
              <div className="sim-bar-muted" />
            </div>

            <div className="choice-stack">
              <button
                type="button"
                className={`choice-card ${rollover ? "selected-blue" : ""}`}
                onClick={() => setRollover(true)}
              >
                <span className="sim-icon-box blue">
                  <RefreshCw size={17} />
                </span>
                <div style={{ flex: 1 }}>
                  <div className="choice-title">Sim, acumular</div>
                  <div className="choice-desc">
                    Come menos hoje, tens mais amanhã
                  </div>
                </div>
                {rollover ? (
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      background: "#00A6FB",
                      color: "#FFFFFF",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Check size={14} strokeWidth={3} />
                  </span>
                ) : (
                  <ChevronRight size={16} color="#9AA1AD" />
                )}
              </button>

              <button
                type="button"
                className={`choice-card ${!rollover ? "selected-neutral" : ""}`}
                onClick={() => setRollover(false)}
              >
                <span
                  className="sim-icon-box"
                  style={{ background: "#ECEFF4", color: "#111318" }}
                >
                  <Minus size={17} />
                </span>
                <div style={{ flex: 1 }}>
                  <div className="choice-title">Não, recomeçar todos os dias</div>
                  <div className="choice-desc">Cada dia começa do zero</div>
                </div>
                {!rollover ? (
                  <Check size={16} color="#111318" />
                ) : (
                  <ChevronRight size={16} color="#9AA1AD" />
                )}
              </button>

              <button
                type="button"
                className="primary-cta-btn"
                onClick={() => setStep(3)}
              >
                Seguinte
              </button>
            </div>
          </>
        )}

        {/* STEP 3: Add Burned Calories */}
        {step === 3 && (
          <>
            <h2 className="rules-heading">
              Adicionar calorias queimadas à sua meta?
            </h2>
            <p className="rules-subtitle">Um treino aumenta a meta desse dia.</p>

            <div className="sim-card">
              <div className="sim-top-row">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="sim-icon-box green">
                    <Footprints size={17} />
                  </span>
                  <div>
                    <div style={{ fontSize: "0.86rem", fontWeight: 700 }}>
                      Corrida matinal{" "}
                      <span
                        className="mono"
                        style={{ color: "#68707D", fontWeight: 500 }}
                      >
                        30 min
                      </span>
                    </div>
                    <div
                      className="mono"
                      style={{
                        fontSize: "0.75rem",
                        color: "#0B9A45",
                        fontWeight: 700,
                      }}
                    >
                      {simWorkout} kcal queimadas
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ fontSize: "0.76rem", color: "#68707D", marginBottom: 6 }}>
                Meta de hoje
              </div>

              <div className="sim-goal-row">
                <span className="sim-big-kcal mono">
                  {addBurned ? simBase + simWorkout : simBase}{" "}
                  <small style={{ fontSize: "0.9rem", color: "#68707D" }}>kcal</small>
                </span>
                {addBurned && (
                  <span className="sim-bonus-pill green mono">+{simWorkout}</span>
                )}
              </div>

              <div className="sim-bar-wrap">
                <div className="sim-bar-base" />
                {addBurned && <div className="sim-bar-extra green" />}
              </div>

              <div
                className="mono"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.72rem",
                  color: "#68707D",
                  paddingBottom: 12,
                  borderBottom: "1px solid #F0F2F5",
                  marginBottom: 12,
                }}
              >
                <span>● {simBase} base</span>
                <span style={{ color: "#0B9A45" }}>
                  ● +{simWorkout} da tua corrida
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.78rem",
                  color: "#68707D",
                }}
              >
                <span>Dia de descanso</span>
                <span className="mono" style={{ color: "#111318", fontWeight: 700 }}>
                  {simBase} kcal
                </span>
              </div>
              <div className="sim-bar-muted" />
            </div>

            <div className="choice-stack">
              <button
                type="button"
                className={`choice-card ${addBurned ? "selected-green" : ""}`}
                onClick={() => setAddBurned(true)}
              >
                <span className="sim-icon-box green">
                  <Flame size={17} />
                </span>
                <div style={{ flex: 1 }}>
                  <div className="choice-title">Sim, adicionar</div>
                  <div className="choice-desc">A meta cresce a cada treino</div>
                </div>
                {addBurned ? (
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      background: "#10C65A",
                      color: "#FFFFFF",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Check size={14} strokeWidth={3} />
                  </span>
                ) : (
                  <ChevronRight size={16} color="#9AA1AD" />
                )}
              </button>

              <button
                type="button"
                className={`choice-card ${!addBurned ? "selected-neutral" : ""}`}
                onClick={() => setAddBurned(false)}
              >
                <span
                  className="sim-icon-box"
                  style={{ background: "#ECEFF4", color: "#111318" }}
                >
                  <Minus size={17} />
                </span>
                <div style={{ flex: 1 }}>
                  <div className="choice-title">Não, manter fixa</div>
                  <div className="choice-desc">A mesma meta todos os dias</div>
                </div>
                {!addBurned ? (
                  <Check size={16} color="#111318" />
                ) : (
                  <ChevronRight size={16} color="#9AA1AD" />
                )}
              </button>

              <button
                id="btn-save-rules"
                type="button"
                className="primary-cta-btn"
                onClick={finish}
              >
                Aplicar plano e regras
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
