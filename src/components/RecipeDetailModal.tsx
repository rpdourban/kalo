"use client";

import {
  Check,
  ChefHat,
  Clock,
  Edit3,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import type { PantryItem, RecipeCategory } from "@/types/kalo";

interface RecipeDetailModalProps {
  recipe: PantryItem;
  onLogRecipe: (scaledRecipe: PantryItem) => void;
  onEditRecipe: (recipe: PantryItem) => void;
  onDeleteRecipe: (id: string) => void;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<RecipeCategory, string> = {
  breakfast: "Pequeno-almoço",
  lunch: "Almoço",
  dinner: "Jantar",
  snack: "Snack",
};

const MULTIPLIERS = [0.5, 1, 1.5, 2] as const;

export function RecipeDetailModal({
  recipe,
  onLogRecipe,
  onEditRecipe,
  onDeleteRecipe,
  onClose,
}: RecipeDetailModalProps) {
  const [multiplier, setMultiplier] = useState<number>(1);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  const ingredients = recipe.ingredients || [];
  const steps = recipe.steps || [];

  const scaledKcal = Math.round(recipe.kcal * multiplier);
  const scaledProtein = Math.round(recipe.protein * multiplier);
  const scaledCarbs = Math.round(recipe.carbs * multiplier);
  const scaledFat = Math.round(recipe.fat * multiplier);

  const scaledIngredients = ingredients.map((ing) => ({
    ...ing,
    grams: Math.max(1, Math.round(ing.grams * multiplier)),
    kcal: Math.round(ing.kcal * multiplier),
    carbs: Math.round(ing.carbs * multiplier),
    fat: Math.round(ing.fat * multiplier),
    protein: Math.round(ing.protein * multiplier),
  }));

  const doneStepsCount = steps.filter((_, idx) => checkedSteps[idx]).length;

  function handleConfirmLog() {
    onLogRecipe({
      ...recipe,
      kcal: scaledKcal,
      protein: scaledProtein,
      carbs: scaledCarbs,
      fat: scaledFat,
      serving:
        multiplier === 1
          ? recipe.serving
          : `${multiplier}× ${recipe.serving}`,
      ingredients: scaledIngredients,
    });
    onClose();
  }

  return (
    <div
      className="sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={recipe.title}
    >
      <div className="light-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="light-sheet-handle" />

        {/* Header */}
        <div className="sheet-top-bar" style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
            <span className="recipe-cat-pill">
              <ChefHat size={12} />
              <span>
                {recipe.category ? CATEGORY_LABELS[recipe.category] : "Receita"}
              </span>
            </span>
            {recipe.prepMinutes && (
              <span className="recipe-time-pill tabular">
                <Clock size={11} />
                <span>{recipe.prepMinutes} min</span>
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className="light-sheet-icon-btn"
              onClick={() => {
                onClose();
                onEditRecipe(recipe);
              }}
              title="Editar receita"
              aria-label="Editar receita"
            >
              <Edit3 size={14} />
            </button>
            <button
              type="button"
              className="light-sheet-icon-btn"
              onClick={onClose}
              aria-label="Fechar"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <h2
          style={{
            fontSize: "1.28rem",
            fontWeight: 700,
            letterSpacing: "-0.03em",
            lineHeight: 1.2,
            marginBottom: 12,
          }}
        >
          {recipe.title}
        </h2>

        {/* Dose Multiplier + Live Macros Card */}
        <div className="recipe-macros-box">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <span style={{ fontSize: "0.72rem", fontWeight: 600, color: "#68707D" }}>
              Ajustar porção
            </span>
            <div style={{ display: "flex", gap: 4 }}>
              {MULTIPLIERS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`dose-mult-pill tabular ${
                    multiplier === m ? "active" : ""
                  }`}
                  onClick={() => setMultiplier(m)}
                >
                  ×{m}
                </button>
              ))}
            </div>
          </div>

          <div className="recipe-macros-grid tabular">
            <div>
              <span>Calorias</span>
              <strong style={{ color: "#4B4FE4" }}>{scaledKcal}</strong>
            </div>
            <div>
              <span>Proteína</span>
              <strong>{scaledProtein}g</strong>
            </div>
            <div>
              <span>Hidratos</span>
              <strong>{scaledCarbs}g</strong>
            </div>
            <div>
              <span>Gordura</span>
              <strong>{scaledFat}g</strong>
            </div>
          </div>
        </div>

        {/* Ingredients Checklist with Exact Grams */}
        {scaledIngredients.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div className="light-section-label">
              Ingredientes (toca para marcar ao pesar)
            </div>
            <div className="recipe-check-list">
              {scaledIngredients.map((ing) => {
                const checked = Boolean(checkedIngredients[ing.id]);
                return (
                  <button
                    key={ing.id}
                    type="button"
                    className={`recipe-ing-row ${checked ? "done" : ""}`}
                    onClick={() =>
                      setCheckedIngredients((prev) => ({
                        ...prev,
                        [ing.id]: !prev[ing.id],
                      }))
                    }
                  >
                    <span className={`recipe-check-box ${checked ? "checked" : ""}`}>
                      {checked && <Check size={11} strokeWidth={3} />}
                    </span>
                    <span className="recipe-ing-name">{ing.name}</span>
                    <span className="recipe-ing-grams tabular">{ing.grams} g</span>
                    <span className="recipe-ing-kcal tabular">{ing.kcal} kcal</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Interactive Step-by-Step Cooking Instructions */}
        <div style={{ marginBottom: 18 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span className="light-section-label" style={{ marginBottom: 0 }}>
              Modo de preparação (passo a passo)
            </span>
            {steps.length > 0 && (
              <span
                className="tabular"
                style={{ fontSize: "0.7rem", fontWeight: 700, color: "#10C65A" }}
              >
                {doneStepsCount}/{steps.length} feitos
              </span>
            )}
          </div>

          {steps.length === 0 ? (
            <p style={{ fontSize: "0.8rem", color: "#68707D" }}>
              Ainda sem passos escritos. Toca no ícone de editar acima para
              adicionar o passo a passo.
            </p>
          ) : (
            <div className="recipe-steps-list">
              {steps.map((text, idx) => {
                const done = Boolean(checkedSteps[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`recipe-step-card ${done ? "done" : ""}`}
                    onClick={() =>
                      setCheckedSteps((prev) => ({
                        ...prev,
                        [idx]: !prev[idx],
                      }))
                    }
                  >
                    <span className={`recipe-step-num tabular ${done ? "done" : ""}`}>
                      {done ? <Check size={12} strokeWidth={3} /> : idx + 1}
                    </span>
                    <span className="recipe-step-text">{text}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="onb-cta-btn"
            style={{ flex: 1, height: 48 }}
            onClick={handleConfirmLog}
          >
            <Plus size={17} strokeWidth={2.5} />
            <span>Registar no Diário · {scaledKcal} kcal</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onDeleteRecipe(recipe.id);
              onClose();
            }}
            style={{
              width: 48,
              height: 48,
              borderRadius: 15,
              background: "#FFECEC",
              color: "#FF4D4F",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
            title="Apagar receita"
            aria-label="Apagar receita"
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
