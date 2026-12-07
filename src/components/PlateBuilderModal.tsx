"use client";

import {
  BookmarkPlus,
  Check,
  Minus,
  Plus,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import type {
  MealIngredient,
  PantryItem,
  RecipeCategory,
  UserProfile,
} from "@/types/kalo";

interface PlateFoodOption {
  id: string;
  name: string;
  kcal100: number;
  protein100: number;
  carbs100: number;
  fat100: number;
  defaultGrams: number;
  step: number;
}

const PROTEIN_OPTIONS: PlateFoodOption[] = [
  { id: "frango", name: "Peito de frango grelhado", kcal100: 165, protein100: 31, carbs100: 0, fat100: 3.6, defaultGrams: 150, step: 15 },
  { id: "peru", name: "Bife de peru grelhado", kcal100: 135, protein100: 29, carbs100: 0, fat100: 1.8, defaultGrams: 150, step: 15 },
  { id: "salmao", name: "Salmão grelhado", kcal100: 194, protein100: 22.5, carbs100: 0, fat100: 11, defaultGrams: 150, step: 15 },
  { id: "pescada", name: "Pescada / Bacalhau cozido", kcal100: 95, protein100: 21, carbs100: 0, fat100: 1, defaultGrams: 180, step: 20 },
  { id: "atum", name: "Atum ao natural", kcal100: 112, protein100: 25, carbs100: 0, fat100: 1, defaultGrams: 120, step: 15 },
  { id: "ovos", name: "Ovos (cozidos / mexidos)", kcal100: 145, protein100: 12.6, carbs100: 1, fat100: 10, defaultGrams: 150, step: 25 },
  { id: "skyr", name: "Iogurte Skyr / Grego magro", kcal100: 66, protein100: 11, carbs100: 4, fat100: 0.4, defaultGrams: 200, step: 25 },
  { id: "tofu", name: "Tofu grelhado", kcal100: 144, protein100: 15.5, carbs100: 3, fat100: 8.5, defaultGrams: 150, step: 15 },
];

const CARB_OPTIONS: PlateFoodOption[] = [
  { id: "arroz", name: "Arroz basmati cozido", kcal100: 108, protein100: 2.2, carbs100: 24, fat100: 0.4, defaultGrams: 160, step: 20 },
  { id: "batata-doce", name: "Batata-doce assada", kcal100: 90, protein100: 2, carbs100: 21, fat100: 0.2, defaultGrams: 180, step: 20 },
  { id: "batata", name: "Batata cozida", kcal100: 82, protein100: 1.9, carbs100: 18.5, fat100: 0.1, defaultGrams: 190, step: 20 },
  { id: "massa", name: "Massa integral cozida", kcal100: 124, protein100: 5, carbs100: 25, fat100: 0.9, defaultGrams: 150, step: 20 },
  { id: "quinoa", name: "Quinoa cozida", kcal100: 120, protein100: 4.4, carbs100: 21, fat100: 1.9, defaultGrams: 150, step: 20 },
  { id: "aveia", name: "Flocos de aveia", kcal100: 370, protein100: 14, carbs100: 64, fat100: 6.5, defaultGrams: 50, step: 10 },
  { id: "pao", name: "Pão integral / mistura", kcal100: 250, protein100: 9, carbs100: 47, fat100: 2.5, defaultGrams: 60, step: 15 },
];

const VEGGIE_OPTIONS: PlateFoodOption[] = [
  { id: "brocolos", name: "Brócolos a vapor", kcal100: 34, protein100: 2.8, carbs100: 6.6, fat100: 0.4, defaultGrams: 130, step: 20 },
  { id: "salada", name: "Salada mista (alface, tomate, pepino)", kcal100: 20, protein100: 1.2, carbs100: 3.5, fat100: 0.2, defaultGrams: 140, step: 20 },
  { id: "feijao-verde", name: "Feijão verde cozido", kcal100: 31, protein100: 1.8, carbs100: 7, fat100: 0.2, defaultGrams: 130, step: 20 },
  { id: "curgete", name: "Curgete & cenoura salteadas", kcal100: 32, protein100: 1.4, carbs100: 6.2, fat100: 0.3, defaultGrams: 140, step: 20 },
  { id: "espinafres", name: "Espinafres salteados", kcal100: 24, protein100: 2.9, carbs100: 3.6, fat100: 0.4, defaultGrams: 120, step: 20 },
  { id: "fruta", name: "Fruta fresca (frutos vermelhos / banana)", kcal100: 62, protein100: 0.9, carbs100: 15, fat100: 0.2, defaultGrams: 100, step: 20 },
];

const FAT_OPTIONS: PlateFoodOption[] = [
  { id: "azeite", name: "Azeite virgem extra", kcal100: 884, protein100: 0, carbs100: 0, fat100: 100, defaultGrams: 8, step: 2 },
  { id: "abacate", name: "Abacate", kcal100: 160, protein100: 2, carbs100: 8.5, fat100: 14.7, defaultGrams: 45, step: 10 },
  { id: "frutos-secos", name: "Nozes / Amêndoas", kcal100: 610, protein100: 18, carbs100: 15, fat100: 54, defaultGrams: 15, step: 5 },
  { id: "manteiga-amendoim", name: "Manteiga de amendoim", kcal100: 590, protein100: 25, carbs100: 16, fat100: 50, defaultGrams: 15, step: 5 },
  { id: "sem-gordura", name: "Sem gordura extra", kcal100: 0, protein100: 0, carbs100: 0, fat100: 0, defaultGrams: 0, step: 5 },
];

const MEAL_CONFIGS: Record<
  RecipeCategory,
  {
    label: string;
    kcalShare: number;
    protShare: number;
    defaults: { p: string; c: string; v: string; f: string };
  }
> = {
  breakfast: {
    label: "Pequeno-almoço",
    kcalShare: 0.23,
    protShare: 0.24,
    defaults: { p: "skyr", c: "aveia", v: "fruta", f: "manteiga-amendoim" },
  },
  lunch: {
    label: "Almoço",
    kcalShare: 0.34,
    protShare: 0.34,
    defaults: { p: "frango", c: "arroz", v: "brocolos", f: "azeite" },
  },
  dinner: {
    label: "Jantar",
    kcalShare: 0.3,
    protShare: 0.3,
    defaults: { p: "salmao", c: "batata-doce", v: "salada", f: "azeite" },
  },
  snack: {
    label: "Lanche",
    kcalShare: 0.13,
    protShare: 0.14,
    defaults: { p: "skyr", c: "pao", v: "fruta", f: "frutos-secos" },
  },
};

interface PlateBuilderModalProps {
  initialMealType?: RecipeCategory;
  profile: UserProfile;
  effectiveGoalTotal: number;
  remainingKcalToday: number;
  onLogPlate: (plate: PantryItem) => void;
  onSavePlateAsRecipe: (recipe: PantryItem) => void;
  onClose: () => void;
}

function calcMacro(opt: PlateFoodOption, grams: number) {
  const f = Math.max(0, grams) / 100;
  return {
    kcal: Math.round(opt.kcal100 * f),
    protein: Math.round(opt.protein100 * f),
    carbs: Math.round(opt.carbs100 * f),
    fat: Math.round(opt.fat100 * f),
  };
}

function computeAutoGrams(
  mealType: RecipeCategory,
  pOpt: PlateFoodOption,
  cOpt: PlateFoodOption,
  vOpt: PlateFoodOption,
  fOpt: PlateFoodOption,
  goalKcal: number,
  goalProtein: number
) {
  const cfg = MEAL_CONFIGS[mealType];
  const targetKcal = Math.round(goalKcal * cfg.kcalShare);
  const targetProt = Math.round(goalProtein * cfg.protShare);

  // 1. Veggies fixed healthy portion
  const vGrams = mealType === "snack" ? 90 : 140;
  const vMacros = calcMacro(vOpt, vGrams);

  // 2. Protein sized to hit ~85% of meal's protein target
  const neededProt = Math.max(12, targetProt - vMacros.protein - 4);
  const rawPGrams = pOpt.protein100 > 0 ? (neededProt / pOpt.protein100) * 100 : pOpt.defaultGrams;
  const pGrams = Math.max(
    40,
    Math.min(260, Math.round(rawPGrams / 5) * 5)
  );
  const pMacros = calcMacro(pOpt, pGrams);

  // 3. Healthy fat (lighter if protein is fatty like salmon/eggs)
  let fGrams = 0;
  if (fOpt.id !== "sem-gordura" && fOpt.kcal100 > 0) {
    const fatTargetKcal = pMacros.fat >= 12 ? targetKcal * 0.08 : targetKcal * 0.16;
    const rawF = (fatTargetKcal / fOpt.kcal100) * 100;
    fGrams = Math.max(
      fOpt.step,
      Math.min(fOpt.id === "abacate" ? 80 : 25, Math.round(rawF / fOpt.step) * fOpt.step)
    );
  }
  const fMacros = calcMacro(fOpt, fGrams);

  // 4. Carbs fill the remaining calorie budget cleanly
  const usedKcal = pMacros.kcal + vMacros.kcal + fMacros.kcal;
  const remForCarbs = Math.max(60, targetKcal - usedKcal);
  const rawCGrams = cOpt.kcal100 > 0 ? (remForCarbs / cOpt.kcal100) * 100 : cOpt.defaultGrams;
  const maxC = cOpt.kcal100 > 220 ? 110 : 280;
  const cGrams = Math.max(
    25,
    Math.min(maxC, Math.round(rawCGrams / 5) * 5)
  );

  return { pGrams, cGrams, vGrams, fGrams };
}

export function PlateBuilderModal({
  initialMealType = "lunch",
  profile,
  effectiveGoalTotal,
  remainingKcalToday,
  onLogPlate,
  onSavePlateAsRecipe,
  onClose,
}: PlateBuilderModalProps) {
  const initCfg = MEAL_CONFIGS[initialMealType];
  const initP = PROTEIN_OPTIONS.find((o) => o.id === initCfg.defaults.p) || PROTEIN_OPTIONS[0];
  const initC = CARB_OPTIONS.find((o) => o.id === initCfg.defaults.c) || CARB_OPTIONS[0];
  const initV = VEGGIE_OPTIONS.find((o) => o.id === initCfg.defaults.v) || VEGGIE_OPTIONS[0];
  const initF = FAT_OPTIONS.find((o) => o.id === initCfg.defaults.f) || FAT_OPTIONS[0];
  const initGrams = computeAutoGrams(
    initialMealType,
    initP,
    initC,
    initV,
    initF,
    effectiveGoalTotal,
    profile.proteinGoal
  );

  const [mealType, setMealType] = useState<RecipeCategory>(initialMealType);
  const [proteinId, setProteinId] = useState(initP.id);
  const [carbId, setCarbId] = useState(initC.id);
  const [veggieId, setVeggieId] = useState(initV.id);
  const [fatId, setFatId] = useState(initF.id);

  const [pGrams, setPGrams] = useState(initGrams.pGrams);
  const [cGrams, setCGrams] = useState(initGrams.cGrams);
  const [vGrams, setVGrams] = useState(initGrams.vGrams);
  const [fGrams, setFGrams] = useState(initGrams.fGrams);

  const pOpt = PROTEIN_OPTIONS.find((o) => o.id === proteinId) || PROTEIN_OPTIONS[0];
  const cOpt = CARB_OPTIONS.find((o) => o.id === carbId) || CARB_OPTIONS[0];
  const vOpt = VEGGIE_OPTIONS.find((o) => o.id === veggieId) || VEGGIE_OPTIONS[0];
  const fOpt = FAT_OPTIONS.find((o) => o.id === fatId) || FAT_OPTIONS[0];

  const mealTargetKcal = Math.round(
    effectiveGoalTotal * MEAL_CONFIGS[mealType].kcalShare
  );
  const mealTargetProt = Math.round(
    profile.proteinGoal * MEAL_CONFIGS[mealType].protShare
  );

  function switchMealType(nextType: RecipeCategory) {
    setMealType(nextType);
    const cfg = MEAL_CONFIGS[nextType];
    const nextP = PROTEIN_OPTIONS.find((o) => o.id === cfg.defaults.p) || PROTEIN_OPTIONS[0];
    const nextC = CARB_OPTIONS.find((o) => o.id === cfg.defaults.c) || CARB_OPTIONS[0];
    const nextV = VEGGIE_OPTIONS.find((o) => o.id === cfg.defaults.v) || VEGGIE_OPTIONS[0];
    const nextF = FAT_OPTIONS.find((o) => o.id === cfg.defaults.f) || FAT_OPTIONS[0];
    setProteinId(nextP.id);
    setCarbId(nextC.id);
    setVeggieId(nextV.id);
    setFatId(nextF.id);
    const auto = computeAutoGrams(
      nextType,
      nextP,
      nextC,
      nextV,
      nextF,
      effectiveGoalTotal,
      profile.proteinGoal
    );
    setPGrams(auto.pGrams);
    setCGrams(auto.cGrams);
    setVGrams(auto.vGrams);
    setFGrams(auto.fGrams);
  }

  function handleAutoCalculate() {
    const auto = computeAutoGrams(
      mealType,
      pOpt,
      cOpt,
      vOpt,
      fOpt,
      effectiveGoalTotal,
      profile.proteinGoal
    );
    setPGrams(auto.pGrams);
    setCGrams(auto.cGrams);
    setVGrams(auto.vGrams);
    setFGrams(auto.fGrams);
  }

  const pM = calcMacro(pOpt, pGrams);
  const cM = calcMacro(cOpt, cGrams);
  const vM = calcMacro(vOpt, vGrams);
  const fM = calcMacro(fOpt, fGrams);

  const totals = useMemo(
    () => ({
      grams: pGrams + cGrams + vGrams + fGrams,
      kcal: pM.kcal + cM.kcal + vM.kcal + fM.kcal,
      protein: pM.protein + cM.protein + vM.protein + fM.protein,
      carbs: pM.carbs + cM.carbs + vM.carbs + fM.carbs,
      fat: pM.fat + cM.fat + vM.fat + fM.fat,
    }),
    [pGrams, cGrams, vGrams, fGrams, pM, cM, vM, fM]
  );

  // Plate ring visual segments by weight share
  const safeWeight = Math.max(1, totals.grams);
  const ringR = 38;
  const ringCirc = 2 * Math.PI * ringR;
  const pFrac = pGrams / safeWeight;
  const cFrac = cGrams / safeWeight;
  const vFrac = vGrams / safeWeight;
  const fFrac = Math.max(0, 1 - pFrac - cFrac - vFrac);

  function buildPlateItem(asRecipe: boolean): PantryItem {
    const list: MealIngredient[] = [];
    const pushItem = (opt: PlateFoodOption, grams: number, m: ReturnType<typeof calcMacro>, tag: string) => {
      if (grams <= 0 || opt.id === "sem-gordura") return;
      list.push({
        id: `plate-${tag}-${Date.now()}`,
        name: opt.name,
        grams,
        kcal: m.kcal,
        carbs: m.carbs,
        fat: m.fat,
        protein: m.protein,
        per100g: {
          kcal: opt.kcal100,
          carbs: opt.carbs100,
          fat: opt.fat100,
          protein: opt.protein100,
        },
      });
    };
    pushItem(pOpt, pGrams, pM, "p");
    pushItem(cOpt, cGrams, cM, "c");
    pushItem(vOpt, vGrams, vM, "v");
    pushItem(fOpt, fGrams, fM, "f");

    const shortName = (n: string) => {
      const word = n
        .replace(/^Peito de /i, "")
        .replace(/^Bife de /i, "")
        .replace(/^Flocos de /i, "")
        .replace(/^Iogurte /i, "")
        .split(" ")[0];
      return word ? word.charAt(0).toUpperCase() + word.slice(1) : n;
    };
    const title = `${MEAL_CONFIGS[mealType].label}: ${shortName(pOpt.name)} & ${shortName(cOpt.name)}`;
    const autoSteps: string[] = [
      pGrams > 0 ? `Prepara ${pGrams}g de ${pOpt.name.toLowerCase()} (fonte principal de proteína).` : "",
      cGrams > 0 ? `Pesa ${cGrams}g de ${cOpt.name.toLowerCase()} para os hidratos do prato.` : "",
      vGrams > 0 ? `Preenche metade visual do prato com ${vGrams}g de ${vOpt.name.toLowerCase()}.` : "",
      fGrams > 0 && fOpt.id !== "sem-gordura"
        ? `Finaliza com ${fGrams}g de ${fOpt.name.toLowerCase()} para gorduras saudáveis.`
        : "",
    ].filter(Boolean);

    return {
      id: `rec-plate-${Date.now()}`,
      title,
      kcal: totals.kcal,
      protein: totals.protein,
      carbs: totals.carbs,
      fat: totals.fat,
      accentColor: "#5B5FEF",
      serving: `1 prato (${totals.grams} g)`,
      servings: 1,
      isRecipe: asRecipe,
      category: mealType,
      prepMinutes: mealType === "breakfast" || mealType === "snack" ? 10 : 20,
      steps: asRecipe ? autoSteps : undefined,
      ingredients: list,
    };
  }

  const sections = [
    {
      key: "protein",
      title: "Proteína",
      color: "#EC4899",
      bg: "#FCEBF4",
      options: PROTEIN_OPTIONS,
      selectedId: proteinId,
      onSelect: (opt: PlateFoodOption) => {
        setProteinId(opt.id);
        setPGrams(opt.defaultGrams);
      },
      grams: pGrams,
      setGrams: setPGrams,
      opt: pOpt,
      macros: pM,
    },
    {
      key: "carbs",
      title: "Hidratos",
      color: "#8B5CF6",
      bg: "#F3EEFF",
      options: CARB_OPTIONS,
      selectedId: carbId,
      onSelect: (opt: PlateFoodOption) => {
        setCarbId(opt.id);
        setCGrams(opt.defaultGrams);
      },
      grams: cGrams,
      setGrams: setCGrams,
      opt: cOpt,
      macros: cM,
    },
    {
      key: "veggies",
      title: "Legumes / Fibra",
      color: "#10C65A",
      bg: "#E6F9EE",
      options: VEGGIE_OPTIONS,
      selectedId: veggieId,
      onSelect: (opt: PlateFoodOption) => {
        setVeggieId(opt.id);
        setVGrams(opt.defaultGrams);
      },
      grams: vGrams,
      setGrams: setVGrams,
      opt: vOpt,
      macros: vM,
    },
    {
      key: "fat",
      title: "Gordura Boa",
      color: "#F59E0B",
      bg: "#FEF4E2",
      options: FAT_OPTIONS,
      selectedId: fatId,
      onSelect: (opt: PlateFoodOption) => {
        setFatId(opt.id);
        setFGrams(opt.defaultGrams);
      },
      grams: fGrams,
      setGrams: setFGrams,
      opt: fOpt,
      macros: fM,
    },
  ];

  return (
    <div
      className="sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Montar prato equilibrado com gramas"
    >
      <div className="light-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="light-sheet-handle" />

        <div className="sheet-top-bar" style={{ marginBottom: 10 }}>
          <div className="sheet-title-badge" style={{ color: "#111318" }}>
            <Utensils size={16} color="#5B5FEF" />
            <span>Montar Prato</span>
          </div>
          <button
            type="button"
            className="light-sheet-icon-btn"
            onClick={onClose}
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </div>

        {/* Meal Type Selector */}
        <div className="plate-meal-tabs">
          {(["breakfast", "lunch", "dinner", "snack"] as RecipeCategory[]).map(
            (key) => (
              <button
                key={key}
                type="button"
                className={`plate-meal-tab ${mealType === key ? "active" : ""}`}
                onClick={() => switchMealType(key)}
              >
                {key === "breakfast" ? "Peq. almoço" : MEAL_CONFIGS[key].label}
              </button>
            )
          )}
        </div>

        {/* Visual Balanced Plate Summary + Auto-Gram Button */}
        <div className="plate-hero-box">
          <div className="plate-visual-wrap">
            <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
              <circle cx="46" cy="46" r={ringR} fill="#FFFFFF" stroke="#ECEFF4" strokeWidth="9" />
              {/* Veggies (green) */}
              <circle
                cx="46"
                cy="46"
                r={ringR}
                fill="none"
                stroke="#10C65A"
                strokeWidth="9"
                strokeDasharray={`${vFrac * ringCirc} ${ringCirc}`}
                strokeDashoffset={0}
                transform="rotate(-90 46 46)"
              />
              {/* Protein (pink) */}
              <circle
                cx="46"
                cy="46"
                r={ringR}
                fill="none"
                stroke="#EC4899"
                strokeWidth="9"
                strokeDasharray={`${pFrac * ringCirc} ${ringCirc}`}
                strokeDashoffset={-vFrac * ringCirc}
                transform="rotate(-90 46 46)"
              />
              {/* Carbs (purple) */}
              <circle
                cx="46"
                cy="46"
                r={ringR}
                fill="none"
                stroke="#8B5CF6"
                strokeWidth="9"
                strokeDasharray={`${cFrac * ringCirc} ${ringCirc}`}
                strokeDashoffset={-(vFrac + pFrac) * ringCirc}
                transform="rotate(-90 46 46)"
              />
              {/* Fat (amber) */}
              <circle
                cx="46"
                cy="46"
                r={ringR}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="9"
                strokeDasharray={`${fFrac * ringCirc} ${ringCirc}`}
                strokeDashoffset={-(vFrac + pFrac + cFrac) * ringCirc}
                transform="rotate(-90 46 46)"
              />
            </svg>
            <div className="plate-visual-center tabular">
              <strong>{totals.kcal}</strong>
              <span>kcal</span>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: "0.71rem", fontWeight: 600, color: "#68707D" }}>
              Meta ideal p/ {MEAL_CONFIGS[mealType].label.toLowerCase()}
            </div>
            <div
              className="tabular"
              style={{ fontSize: "0.86rem", fontWeight: 700, color: "#111318", margin: "2px 0 6px" }}
            >
              ~{mealTargetKcal} kcal · {mealTargetProt}g P
              {remainingKcalToday > 0 && remainingKcalToday < mealTargetKcal && (
                <span style={{ color: "#5B5FEF", fontWeight: 600 }}>
                  {" "}
                  ({remainingKcalToday} rest.)
                </span>
              )}
            </div>

            <div
              className="tabular"
              style={{
                display: "flex",
                gap: 8,
                fontSize: "0.72rem",
                fontWeight: 600,
                color: "#68707D",
                marginBottom: 8,
              }}
            >
              <span>
                <strong style={{ color: "#EC4899" }}>{totals.protein}g</strong> P
              </span>
              <span>
                <strong style={{ color: "#8B5CF6" }}>{totals.carbs}g</strong> H
              </span>
              <span>
                <strong style={{ color: "#F59E0B" }}>{totals.fat}g</strong> G
              </span>
              <span>
                <strong>{totals.grams}g</strong>
              </span>
            </div>

            <button
              type="button"
              className="plate-auto-btn"
              onClick={handleAutoCalculate}
            >
              <Sparkles size={12} />
              <span>Calcular gramas ideais</span>
            </button>
          </div>
        </div>

        {/* 4 Interactive Component Sections with Grams */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
          {sections.map((sec) => (
            <div key={sec.key} className="plate-slot-box">
              <div className="plate-slot-head">
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "#111318",
                  }}
                >
                  <i
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: sec.color,
                      display: "inline-block",
                    }}
                  />
                  {sec.title}
                </span>

                {/* Gram stepper */}
                <div className="light-gram-stepper">
                  <button
                    type="button"
                    className="light-gram-btn"
                    onClick={() => sec.setGrams((g) => Math.max(0, g - sec.opt.step))}
                    aria-label={`Diminuir ${sec.title}`}
                  >
                    <Minus size={11} />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="light-gram-input tabular"
                    value={sec.grams === 0 ? "0" : String(sec.grams)}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/[^\d]/g, "").slice(0, 4);
                      sec.setGrams(clean === "" ? 0 : parseInt(clean, 10));
                    }}
                    aria-label={`Gramas de ${sec.title}`}
                  />
                  <span style={{ fontSize: "0.7rem", color: "#68707D", fontWeight: 600 }}>
                    g
                  </span>
                  <button
                    type="button"
                    className="light-gram-btn"
                    onClick={() => sec.setGrams((g) => Math.min(800, g + sec.opt.step))}
                    aria-label={`Aumentar ${sec.title}`}
                  >
                    <Plus size={11} />
                  </button>
                </div>
              </div>

              {/* Food choices horizontal strip */}
              <div className="plate-chips-row">
                {sec.options.map((opt) => {
                  const active = opt.id === sec.selectedId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`plate-food-chip ${active ? "active" : ""}`}
                      style={
                        active
                          ? {
                              background: sec.bg,
                              color: "#111318",
                              borderColor: sec.color,
                            }
                          : undefined
                      }
                      onClick={() => sec.onSelect(opt)}
                    >
                      {opt.name}
                    </button>
                  );
                })}
              </div>

              <div
                className="tabular"
                style={{
                  fontSize: "0.69rem",
                  color: "#68707D",
                  marginTop: 6,
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>{sec.opt.name}</span>
                <span>
                  <strong style={{ color: "#111318" }}>{sec.macros.kcal} kcal</strong> ·{" "}
                  {sec.macros.protein}g P · {sec.macros.carbs}g H · {sec.macros.fat}g G
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <button
            id="btn-confirm-plate"
            type="button"
            className="onb-cta-btn"
            style={{ height: 48 }}
            disabled={totals.grams === 0}
            onClick={() => {
              onLogPlate(buildPlateItem(false));
              onClose();
            }}
          >
            <Check size={17} strokeWidth={2.5} />
            <span>Adicionar prato ao Diário · {totals.kcal} kcal</span>
          </button>

          <button
            type="button"
            className="airy-action-btn"
            style={{ height: 42, borderRadius: 14, width: "100%" }}
            disabled={totals.grams === 0}
            onClick={() => {
              onSavePlateAsRecipe(buildPlateItem(true));
              onClose();
            }}
          >
            <BookmarkPlus size={15} color="#5B5FEF" />
            <span>Guardar este prato como Receita passo a passo</span>
          </button>
        </div>
      </div>
    </div>
  );
}
