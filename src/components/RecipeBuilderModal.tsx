"use client";

import {
  ChefHat,
  Clock,
  ListOrdered,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { ensureIngredientDensity, sumIngredients } from "@/lib/nutrition";
import type {
  FoodSearchProduct,
  MealIngredient,
  PantryItem,
  RecipeCategory,
} from "@/types/kalo";
import { IngredientEditorList } from "./IngredientEditorList";

interface RecipeBuilderModalProps {
  editingRecipe?: PantryItem | null;
  onSaveRecipe: (item: PantryItem) => void;
  onClose: () => void;
}

const CATEGORIES: { id: RecipeCategory; label: string }[] = [
  { id: "breakfast", label: "Peq. almoço" },
  { id: "lunch", label: "Almoço" },
  { id: "dinner", label: "Jantar" },
  { id: "snack", label: "Snack" },
];

export function RecipeBuilderModal({
  editingRecipe,
  onSaveRecipe,
  onClose,
}: RecipeBuilderModalProps) {
  const [title, setTitle] = useState(editingRecipe?.title || "");
  const [category, setCategory] = useState<RecipeCategory>(
    editingRecipe?.category || "lunch"
  );
  const [servingsInput, setServingsInput] = useState(
    String(editingRecipe?.servings || 1)
  );
  const [prepMinInput, setPrepMinInput] = useState(
    String(editingRecipe?.prepMinutes || 15)
  );
  const [ingredients, setIngredients] = useState<MealIngredient[]>(() => {
    if (editingRecipe?.ingredients?.length) {
      const mult = editingRecipe.servings || 1;
      return editingRecipe.ingredients.map((i) =>
        ensureIngredientDensity({
          ...i,
          grams: Math.round(i.grams * mult),
          kcal: Math.round(i.kcal * mult),
          carbs: Math.round(i.carbs * mult),
          fat: Math.round(i.fat * mult),
          protein: Math.round(i.protein * mult),
        })
      );
    }
    return [
      {
        id: "r-init-1",
        name: "Peito de frango",
        grams: 150,
        kcal: 248,
        carbs: 0,
        fat: 5,
        protein: 47,
        per100g: { kcal: 165, carbs: 0, fat: 3.6, protein: 31 },
      },
      {
        id: "r-init-2",
        name: "Arroz basmati cozido",
        grams: 160,
        kcal: 173,
        carbs: 38,
        fat: 1,
        protein: 3,
        per100g: { kcal: 108, carbs: 24, fat: 0.5, protein: 2 },
      },
    ];
  });

  const [steps, setSteps] = useState<string[]>(() =>
    editingRecipe?.steps && editingRecipe.steps.length > 0
      ? editingRecipe.steps
      : [
          "Tempera e prepara os ingredientes com as gramas indicadas.",
          "Cozinha em lume médio até ficar no ponto.",
          "Emprata e serve.",
        ]
  );

  const idCounterRef = useRef(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<FoodSearchProduct[]>([]);

  const safeServings = Math.max(1, Math.min(20, parseInt(servingsInput, 10) || 1));
  const prepMinutes = Math.max(1, Math.min(240, parseInt(prepMinInput, 10) || 15));
  const totals = sumIngredients(ingredients);
  const perServing = {
    grams: Math.round(totals.totalGrams / safeServings),
    kcal: Math.round(totals.kcal / safeServings),
    carbs: Math.round(totals.carbs / safeServings),
    fat: Math.round(totals.fat / safeServings),
    protein: Math.round(totals.protein / safeServings),
  };

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim().length < 2) return;
    setSearching(true);
    try {
      const res = await fetch(
        `/api/food-search?q=${encodeURIComponent(searchQuery.trim())}`
      );
      const data = await res.json();
      setSearchResults(Array.isArray(data.products) ? data.products : []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }

  function addProductToRecipe(prod: FoodSearchProduct) {
    const grams = prod.servingGrams || 100;
    const factor = grams / 100;
    const nextNum = idCounterRef.current++;
    const ing: MealIngredient = {
      id: `ring-${prod.id}-${nextNum}`,
      name: prod.name,
      grams,
      kcal: Math.round(prod.kcalPer100g * factor),
      carbs: Math.round(prod.carbsPer100g * factor),
      fat: Math.round(prod.fatPer100g * factor),
      protein: Math.round(prod.proteinPer100g * factor),
      per100g: {
        kcal: prod.kcalPer100g,
        carbs: prod.carbsPer100g,
        fat: prod.fatPer100g,
        protein: prod.proteinPer100g,
      },
    };
    setIngredients((prev) => [...prev, ing]);
    setSearchResults([]);
    setSearchQuery("");
  }

  function handleSave() {
    const cleanTitle = title.trim() || "Receita personalizada";
    const scaledIngredients = ingredients.map((i) => ({
      ...i,
      grams: Math.max(1, Math.round(i.grams / safeServings)),
      kcal: Math.round(i.kcal / safeServings),
      carbs: Math.round(i.carbs / safeServings),
      fat: Math.round(i.fat / safeServings),
      protein: Math.round(i.protein / safeServings),
    }));
    const cleanSteps = steps.map((s) => s.trim()).filter(Boolean);

    const recipe: PantryItem = {
      id: editingRecipe?.id || `rec-${Date.now()}`,
      title: cleanTitle,
      kcal: perServing.kcal,
      carbs: perServing.carbs,
      fat: perServing.fat,
      protein: perServing.protein,
      accentColor: editingRecipe?.accentColor || "#5B5FEF",
      serving:
        safeServings > 1
          ? `1/${safeServings} receita (${perServing.grams} g)`
          : `${perServing.grams} g`,
      servings: safeServings,
      isRecipe: true,
      category,
      prepMinutes,
      steps: cleanSteps,
      ingredients: scaledIngredients,
    };

    onSaveRecipe(recipe);
    onClose();
  }

  return (
    <div
      className="sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={editingRecipe ? "Editar receita" : "Criar nova receita"}
    >
      <div className="ai-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-top-bar">
          <div className="sheet-title-badge">
            <ChefHat size={17} color="#10C65A" />
            <span>{editingRecipe ? "Editar receita" : "Nova receita"}</span>
          </div>
          <button
            type="button"
            className="sheet-close-btn"
            onClick={onClose}
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </div>

        {/* Name */}
        <div className="field-group" style={{ marginBottom: 10 }}>
          <label className="field-label" htmlFor="rec-title">
            Nome da receita
          </label>
          <input
            id="rec-title"
            className="field-input"
            placeholder="Ex.: Panquecas proteicas, Bowl de salmão..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {/* Category selector */}
        <div className="field-group" style={{ marginBottom: 10 }}>
          <span className="field-label">Tipo de refeição</span>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 6,
            }}
          >
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  style={{
                    height: 34,
                    borderRadius: 10,
                    fontSize: "0.71rem",
                    fontWeight: 700,
                    background: active ? "#FFFFFF" : "#1A1D25",
                    color: active ? "#111318" : "#9AA1B2",
                    border: active
                      ? "1px solid #FFFFFF"
                      : "1px solid rgba(255,255,255,0.1)",
                  }}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Servings & Prep time */}
        <div className="form-grid">
          <div className="field-group">
            <label className="field-label" htmlFor="rec-servings">
              Doses
            </label>
            <input
              id="rec-servings"
              type="text"
              inputMode="numeric"
              className="field-input mono"
              value={servingsInput}
              onChange={(e) =>
                setServingsInput(e.target.value.replace(/[^\d]/g, "").slice(0, 2))
              }
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="rec-time">
              Tempo (min)
            </label>
            <div style={{ position: "relative" }}>
              <input
                id="rec-time"
                type="text"
                inputMode="numeric"
                className="field-input mono"
                style={{ width: "100%", paddingLeft: 32 }}
                value={prepMinInput}
                onChange={(e) =>
                  setPrepMinInput(e.target.value.replace(/[^\d]/g, "").slice(0, 3))
                }
              />
              <Clock
                size={14}
                color="#9AA1B2"
                style={{
                  position: "absolute",
                  left: 11,
                  top: "50%",
                  transform: "translateY(-50%)",
                }}
              />
            </div>
          </div>
        </div>

        {/* Live per-serving summary */}
        <div
          style={{
            background: "#1A1D25",
            borderRadius: 14,
            padding: "10px 12px",
            marginBottom: 12,
            border: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          <div style={{ fontSize: "0.7rem", color: "#9AA1B2", marginBottom: 4 }}>
            Por dose ({perServing.grams} g)
          </div>
          <div className="ai-macros-summary mono" style={{ marginBottom: 0 }}>
            <span>
              <strong>{perServing.kcal}</strong> kcal
            </span>
            <span>
              <strong>{perServing.protein}g</strong> P
            </span>
            <span>
              <strong>{perServing.carbs}g</strong> H
            </span>
            <span>
              <strong>{perServing.fat}g</strong> G
            </span>
          </div>
        </div>

        {/* Ingredients + Open Food Facts search */}
        <div className="field-label" style={{ marginBottom: 6 }}>
          Ingredientes e gramas
        </div>
        <form
          onSubmit={handleSearch}
          className="product-search-form"
          style={{ marginBottom: 10 }}
        >
          <input
            className="field-input"
            style={{ height: 38, flex: 1, fontSize: "0.8rem" }}
            placeholder="Procurar produto embalado (Open Food Facts)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            type="submit"
            className="product-search-submit"
            disabled={searching}
          >
            {searching ? (
              <Loader2 size={15} className="spin" />
            ) : (
              <Search size={15} />
            )}
          </button>
        </form>

        {searchResults.length > 0 && (
          <div
            className="product-results-list"
            style={{ marginTop: 0, marginBottom: 10 }}
          >
            {searchResults.map((p) => (
              <button
                key={p.id}
                type="button"
                className="product-result-item"
                onClick={() => addProductToRecipe(p)}
              >
                <div style={{ minWidth: 0, textAlign: "left" }}>
                  <div className="product-result-name">{p.name}</div>
                  <div className="product-result-brand">{p.brand}</div>
                </div>
                <span
                  className="product-result-kcal mono"
                  style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  <Plus size={12} /> {p.kcalPer100g} kcal/100g
                </span>
              </button>
            ))}
          </div>
        )}

        <IngredientEditorList
          ingredients={ingredients}
          onChange={setIngredients}
        />

        {/* Step-by-step preparation editor */}
        <div style={{ marginTop: 6, marginBottom: 12 }}>
          <div
            className="field-label"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              marginBottom: 8,
            }}
          >
            <ListOrdered size={14} color="#7DD3FC" />
            <span>Modo de preparação (passo a passo)</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {steps.map((stepText, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                  background: "#1A1D25",
                  border: "1px solid rgba(255,255,255,0.09)",
                  borderRadius: 12,
                  padding: "8px 9px",
                }}
              >
                <span
                  className="mono"
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: "rgba(91, 95, 239, 0.25)",
                    color: "#C7CBFF",
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: 2,
                  }}
                >
                  {idx + 1}
                </span>
                <textarea
                  rows={2}
                  value={stepText}
                  placeholder={`Descreve o passo ${idx + 1}...`}
                  onChange={(e) =>
                    setSteps((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  style={{
                    flex: 1,
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    color: "#FFFFFF",
                    fontSize: "0.8rem",
                    lineHeight: 1.4,
                    resize: "vertical",
                  }}
                />
                {steps.length > 1 && (
                  <button
                    type="button"
                    className="ingredient-remove"
                    onClick={() =>
                      setSteps((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={`Remover passo ${idx + 1}`}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="add-ingredient-trigger"
            style={{ width: "100%", marginTop: 8 }}
            onClick={() => setSteps((prev) => [...prev, ""])}
          >
            <Plus size={13} />
            <span>Adicionar passo</span>
          </button>
        </div>

        <button
          type="button"
          className="primary-cta-btn"
          style={{ marginTop: 4 }}
          disabled={ingredients.length === 0}
          onClick={handleSave}
        >
          {editingRecipe ? "Guardar alterações da receita" : "Guardar receita passo a passo"}
        </button>
      </div>
    </div>
  );
}
