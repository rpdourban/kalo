"use client";

import {
  ArrowRight,
  Check,
  ChevronLeft,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Footprints,
  KeyRound,
  LogIn,
  RefreshCw,
  Scale,
  Sparkles,
  Target,
} from "lucide-react";
import { useState } from "react";
import { calculateGoals } from "@/lib/nutrition";
import type { ActivityLevel, GoalType, Sex, UserProfile } from "@/types/kalo";
import { KaloLogo } from "./KaloLogo";

interface OnboardingFlowProps {
  initialProfile: UserProfile;
  isAuthenticated: boolean;
  onComplete: (profile: UserProfile) => void;
  onOpenSignIn: () => void;
}

export function OnboardingFlow({
  initialProfile,
  isAuthenticated,
  onComplete,
  onOpenSignIn,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [name, setName] = useState(initialProfile.name || "");
  const [goalType, setGoalType] = useState<GoalType>(initialProfile.goalType);
  const [sex, setSex] = useState<Sex>(initialProfile.sex);
  const [ageInput, setAgeInput] = useState(String(initialProfile.age || 28));
  const [heightInput, setHeightInput] = useState(
    String(initialProfile.heightCm || 177)
  );
  const [weightInput, setWeightInput] = useState(
    String(initialProfile.currentWeightKg || 74.8)
  );
  const [targetWeightInput, setTargetWeightInput] = useState(
    String(initialProfile.targetWeightKg || 71.5)
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    initialProfile.activityLevel || "moderate"
  );
  const [rollover, setRollover] = useState(initialProfile.rolloverUnusedKcal);
  const [addBurned, setAddBurned] = useState(initialProfile.addBurnedKcal);
  const [geminiKey, setGeminiKey] = useState(initialProfile.geminiApiKey || "");
  const [showKey, setShowKey] = useState(false);

  const parseNum = (raw: string, fallback: number, min: number, max: number) => {
    const n = parseFloat(raw.replace(",", "."));
    if (Number.isNaN(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };

  const age = Math.round(parseNum(ageInput, 28, 14, 99));
  const heightCm = Math.round(parseNum(heightInput, 177, 120, 230));
  const weightKg = Number(parseNum(weightInput, 74.8, 35, 240).toFixed(1));
  const targetWeightKg = Number(
    parseNum(targetWeightInput, 71.5, 35, 240).toFixed(1)
  );

  const computed = calculateGoals({
    sex,
    age,
    heightCm,
    weightKg,
    activityLevel,
    goalType,
  });

  const bmi = Number((weightKg / Math.pow(heightCm / 100, 2)).toFixed(1));
  const weightDiff = Number((targetWeightKg - weightKg).toFixed(1));

  function handleFinish() {
    onComplete({
      ...initialProfile,
      name: name.trim() || "Tu",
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
      geminiApiKey: geminiKey.trim(),
      onboardingCompleted: true,
    });
  }

  return (
    <div className="kalo-viewport">
      <div className="kalo-shell onboarding-shell">
        {/* Top bar */}
        <header className="onb-header">
          {step > 1 ? (
            <button
              type="button"
              className="onb-back-btn"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4 | 5) : 1))}
              aria-label="Voltar"
            >
              <ChevronLeft size={18} />
            </button>
          ) : (
            <KaloLogo size={34} showWordmark wordmarkTone="dark" />
          )}

          <div className="onb-progress-wrap">
            <div className="onb-progress-track">
              <div
                className="onb-progress-fill"
                style={{ width: `${(step / 5) * 100}%` }}
              />
            </div>
            <span className="onb-step-num mono">{step}/5</span>
          </div>

          {step === 1 && !isAuthenticated ? (
            <button
              id="btn-onb-signin"
              type="button"
              className="onb-signin-link"
              onClick={onOpenSignIn}
            >
              <LogIn size={13} />
              <span>Entrar</span>
            </button>
          ) : (
            <span style={{ width: 52 }} />
          )}
        </header>

        <div className="onb-body">
          {/* STEP 1: Welcome & Primary Goal */}
          {step === 1 && (
            <div className="onb-stage">
              <div className="onb-hero-badge">
                <KaloLogo size={52} />
              </div>

              <h1 className="onb-title display">Come melhor com clareza.</h1>
              <p className="onb-sub">
                Tira uma foto ao que comes. A Kalo calcula TMB, TDEE, macros e
                guia o teu objetivo diário.
              </p>

              <div className="onb-field-block">
                <label className="onb-label" htmlFor="onb-name">
                  Como te chamas?
                </label>
                <input
                  id="onb-name"
                  className="onb-input"
                  placeholder="O teu primeiro nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="onb-label" style={{ marginBottom: 8 }}>
                Qual é o teu objetivo principal?
              </div>

              <div className="onb-option-stack">
                {(
                  [
                    {
                      id: "lose" as GoalType,
                      title: "Perder gordura",
                      desc: "Défice sustentável sem perder massa magra",
                      badge: "-420 kcal",
                      tone: "terracotta",
                    },
                    {
                      id: "maintain" as GoalType,
                      title: "Manter peso",
                      desc: "Equilíbrio diário e energia estável",
                      badge: "TDEE 0 kcal",
                      tone: "sage",
                    },
                    {
                      id: "gain" as GoalType,
                      title: "Ganhar massa",
                      desc: "Superávit limpo para hipertrofia",
                      badge: "+280 kcal",
                      tone: "blue",
                    },
                  ] as const
                ).map((item) => {
                  const selected = goalType === item.id;
                  return (
                    <button
                      key={item.id}
                      id={`onb-goal-${item.id}`}
                      type="button"
                      className={`onb-select-card ${selected ? "selected" : ""}`}
                      onClick={() => setGoalType(item.id)}
                    >
                      <div className="onb-select-icon">
                        <Target size={18} />
                      </div>
                      <div style={{ flex: 1, textAlign: "left" }}>
                        <div className="onb-select-title">{item.title}</div>
                        <div className="onb-select-desc">{item.desc}</div>
                      </div>
                      <span className={`onb-delta-badge ${item.tone} mono`}>
                        {item.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: Body Biometrics */}
          {step === 2 && (
            <div className="onb-stage">
              <h1 className="onb-title display">Os teus dados corporais</h1>
              <p className="onb-sub">
                Usamos a equação clínica Mifflin-St Jeor para calcular a tua
                Taxa Metabólica Basal (TMB).
              </p>

              <div className="onb-sex-grid">
                <button
                  type="button"
                  className={`onb-sex-card ${sex === "male" ? "selected" : ""}`}
                  onClick={() => setSex("male")}
                >
                  <span className="onb-sex-glyph">♂</span>
                  <span>Masculino</span>
                </button>
                <button
                  type="button"
                  className={`onb-sex-card ${sex === "female" ? "selected" : ""}`}
                  onClick={() => setSex("female")}
                >
                  <span className="onb-sex-glyph">♀</span>
                  <span>Feminino</span>
                </button>
              </div>

              <div className="onb-metrics-grid">
                <label className="onb-metric-box">
                  <span>Idade (anos)</span>
                  <input
                    id="onb-age"
                    type="text"
                    inputMode="numeric"
                    placeholder="28"
                    className="mono"
                    value={ageInput}
                    onChange={(e) =>
                      setAgeInput(e.target.value.replace(/[^\d]/g, "").slice(0, 2))
                    }
                    onBlur={() => {
                      if (!ageInput.trim()) setAgeInput(String(age));
                    }}
                  />
                </label>

                <label className="onb-metric-box">
                  <span>Altura (cm)</span>
                  <input
                    id="onb-height"
                    type="text"
                    inputMode="numeric"
                    placeholder="177"
                    className="mono"
                    value={heightInput}
                    onChange={(e) =>
                      setHeightInput(e.target.value.replace(/[^\d]/g, "").slice(0, 3))
                    }
                    onBlur={() => {
                      if (!heightInput.trim()) setHeightInput(String(heightCm));
                    }}
                  />
                </label>

                <label className="onb-metric-box">
                  <span>Peso atual (kg)</span>
                  <input
                    id="onb-weight"
                    type="text"
                    inputMode="decimal"
                    placeholder="74.8"
                    className="mono"
                    value={weightInput}
                    onChange={(e) =>
                      setWeightInput(
                        e.target.value.replace(/[^\d.,]/g, "").slice(0, 5)
                      )
                    }
                    onBlur={() => {
                      if (!weightInput.trim()) setWeightInput(String(weightKg));
                    }}
                  />
                </label>

                <label className="onb-metric-box">
                  <span>Peso objetivo (kg)</span>
                  <input
                    id="onb-target-weight"
                    type="text"
                    inputMode="decimal"
                    placeholder="71.5"
                    className="mono"
                    value={targetWeightInput}
                    onChange={(e) =>
                      setTargetWeightInput(
                        e.target.value.replace(/[^\d.,]/g, "").slice(0, 5)
                      )
                    }
                    onBlur={() => {
                      if (!targetWeightInput.trim())
                        setTargetWeightInput(String(targetWeightKg));
                    }}
                  />
                </label>
              </div>

              <div className="onb-insight-pill">
                <Scale size={15} />
                <span className="mono">
                  IMC {bmi} ·{" "}
                  {weightDiff === 0
                    ? "Manutenção de peso"
                    : `Objetivo: ${weightDiff > 0 ? `+${weightDiff}` : weightDiff} kg (~0.4 kg/sem)`}
                </span>
              </div>
            </div>
          )}

          {/* STEP 3: Activity Level */}
          {step === 3 && (
            <div className="onb-stage">
              <h1 className="onb-title display">O teu ritmo semanal</h1>
              <p className="onb-sub">
                Multiplicamos a tua TMB pelo teu nível de atividade para encontrar
                o gasto diário real (TDEE).
              </p>

              <div className="onb-option-stack">
                {(
                  [
                    {
                      id: "sedentary" as ActivityLevel,
                      title: "Sedentário",
                      desc: "Trabalho sentado, pouco movimento diário",
                      mult: "×1.2",
                    },
                    {
                      id: "light" as ActivityLevel,
                      title: "Leve",
                      desc: "Caminhadas ou treino 1–3× por semana",
                      mult: "×1.375",
                    },
                    {
                      id: "moderate" as ActivityLevel,
                      title: "Moderado",
                      desc: "Treino regular 3–5× por semana",
                      mult: "×1.55",
                    },
                    {
                      id: "active" as ActivityLevel,
                      title: "Muito ativo",
                      desc: "Treino intenso 6–7× por semana ou trabalho físico",
                      mult: "×1.725",
                    },
                  ] as const
                ).map((item) => {
                  const selected = activityLevel === item.id;
                  return (
                    <button
                      key={item.id}
                      id={`onb-act-${item.id}`}
                      type="button"
                      className={`onb-select-card ${selected ? "selected" : ""}`}
                      onClick={() => setActivityLevel(item.id)}
                    >
                      <div className="onb-select-icon">
                        <Footprints size={18} />
                      </div>
                      <div style={{ flex: 1, textAlign: "left" }}>
                        <div className="onb-select-title">{item.title}</div>
                        <div className="onb-select-desc">{item.desc}</div>
                      </div>
                      <span className="onb-delta-badge sage mono">
                        {item.mult}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: Smart Rules */}
          {step === 4 && (
            <div className="onb-stage">
              <h1 className="onb-title display">Regras inteligentes</h1>
              <p className="onb-sub">
                Personaliza como a tua meta se adapta ao teu dia a dia real.
              </p>

              <div className="onb-rule-card">
                <div className="onb-rule-head">
                  <span className="onb-rule-icon blue">
                    <RefreshCw size={17} />
                  </span>
                  <div style={{ flex: 1 }}>
                    <div className="onb-select-title">
                      Acumular calorias não usadas
                    </div>
                    <div className="onb-select-desc">
                      O que sobra hoje passa para amanhã
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`toggle-switch ${rollover ? "on" : ""}`}
                    onClick={() => setRollover((v) => !v)}
                    aria-label="Alternar acumulação de calorias"
                  >
                    <span className="toggle-thumb" />
                  </button>
                </div>

                <div className="onb-rule-preview">
                  <div className="onb-rule-bars">
                    <div className="onb-bar-base" />
                    {rollover && <div className="onb-bar-bonus blue" />}
                  </div>
                  <span className="mono" style={{ fontSize: "0.72rem" }}>
                    {rollover
                      ? `${computed.baseKcalGoal} base + sobra de ontem`
                      : `${computed.baseKcalGoal} fixas todos os dias`}
                  </span>
                </div>
              </div>

              <div className="onb-rule-card">
                <div className="onb-rule-head">
                  <span className="onb-rule-icon sage">
                    <Flame size={17} />
                  </span>
                  <div style={{ flex: 1 }}>
                    <div className="onb-select-title">
                      Somar calorias de treinos
                    </div>
                    <div className="onb-select-desc">
                      Um treino aumenta a tua meta nesse dia
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`toggle-switch ${addBurned ? "on" : ""}`}
                    onClick={() => setAddBurned((v) => !v)}
                    aria-label="Alternar calorias de treino"
                  >
                    <span className="toggle-thumb" />
                  </button>
                </div>

                <div className="onb-rule-preview">
                  <div className="onb-rule-bars">
                    <div className="onb-bar-base" />
                    {addBurned && <div className="onb-bar-bonus sage" />}
                  </div>
                  <span className="mono" style={{ fontSize: "0.72rem" }}>
                    {addBurned
                      ? `${computed.baseKcalGoal} + calorias queimadas`
                      : "Meta fixa mesmo em dias de treino"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Personalized TMB / TDEE Plan Reveal + Optional Gemini Key */}
          {step === 5 && (
            <div className="onb-stage">
              <div className="onb-reveal-kicker">
                <Sparkles size={13} />
                <span>O teu plano Kalo</span>
              </div>
              <h1 className="onb-title display">
                {name.trim()
                  ? `Pronto para ti, ${name.trim()}.`
                  : "O teu plano personalizado."}
              </h1>

              {/* Signature Deep Botanical Forest Reveal Card */}
              <div className="onb-forest-plan-card">
                <div className="onb-plan-top">
                  <div>
                    <div className="onb-plan-lbl">Meta diária</div>
                    <div className="onb-plan-kcal mono">
                      {computed.baseKcalGoal}
                      <span> kcal</span>
                    </div>
                  </div>
                  <div className="onb-plan-water mono">
                    💧 {computed.waterGoalMl} ml
                  </div>
                </div>

                <div className="onb-tmb-grid mono">
                  <div className="onb-tmb-box">
                    <span>TMB (Basal)</span>
                    <strong>{computed.bmr} kcal</strong>
                  </div>
                  <div className="onb-tmb-box">
                    <span>TDEE (Manut.)</span>
                    <strong>{computed.tdee} kcal</strong>
                  </div>
                </div>

                <div className="onb-plan-macros mono">
                  <div>
                    <i style={{ background: "#68B97F" }} />
                    <span>Proteína</span>
                    <strong>{computed.proteinGoal}g</strong>
                  </div>
                  <div>
                    <i style={{ background: "#E09A3A" }} />
                    <span>Hidratos</span>
                    <strong>{computed.carbsGoal}g</strong>
                  </div>
                  <div>
                    <i style={{ background: "#5DA5E8" }} />
                    <span>Gorduras</span>
                    <strong>{computed.fatGoal}g</strong>
                  </div>
                </div>
              </div>

              {/* Optional Personal Gemini API Key */}
              <div className="onb-key-card">
                <div className="onb-key-head">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <KeyRound size={14} color="#D96838" />
                    <strong>Chave Gemini pessoal (opcional)</strong>
                  </span>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="onb-key-link"
                  >
                    <span>Obter grátis</span>
                    <ExternalLink size={11} />
                  </a>
                </div>

                <div style={{ position: "relative" }}>
                  <input
                    id="onb-gemini-key"
                    className="onb-input mono"
                    type={showKey ? "text" : "password"}
                    placeholder="AIza... (podes adicionar depois em Perfil)"
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    style={{ paddingRight: 40, fontSize: "0.8rem" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    style={{
                      position: "absolute",
                      right: 12,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "#58665F",
                    }}
                    aria-label="Mostrar ou ocultar chave"
                  >
                    {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky footer CTA */}
        <footer className="onb-footer">
          {step < 5 ? (
            <button
              id="btn-onb-next"
              type="button"
              className="onb-cta-btn"
              onClick={() => setStep((s) => ((s + 1) as 1 | 2 | 3 | 4 | 5))}
            >
              <span>Continuar</span>
              <ArrowRight size={18} />
            </button>
          ) : (
            <button
              id="btn-onb-finish"
              type="button"
              className="onb-cta-btn"
              onClick={handleFinish}
            >
              <Check size={18} strokeWidth={2.6} />
              <span>Começar o meu diário</span>
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
