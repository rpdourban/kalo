"use client";

import { ChefHat, Loader2, Plus, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { sumIngredients } from "@/lib/nutrition";
import type {
  FoodSearchProduct,
  MealIngredient,
  PantryItem,
} from "@/types/kalo";
import { IngredientEditorList } from "./IngredientEditorList";

interface RecipeBuilderModalProps {
  onSaveRecipe: (item: PantryItem) => void;
  onClose: () => void;
}

export function RecipeBuilderModal({
  onSaveRecipe,
  onClose,
}: RecipeBuilderModalProps) {
  const [title, setTitle] = useState("");
  const [servings, setServings] = useState(1);
  const [ingredients, setIngredients] = useState<MealIngredient[]>([
    {
      id: "r-init-1",
      name: "Flocos de aveia",
      grams: 50,
      kcal: 185,
      carbs: 32,
      fat: 3,
      protein: 7,
      per100g: { kcal: 370, carbs: 64, fat: 6, protein: 14 },
    },
    {
      id: "r-init-2",
      name: "Ovos (2 unidades)",
      grams: 110,
      kcal: 155,
      carbs: 1,
      fat: 11,
      protein: 13,
      per100g: { kcal: 141, carbs: 1, fat: 10, protein: 12 },
    },
  ]);

  const idCounterRef = useRef(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<FoodSearchProduct[]>([]);

  const totals = sumIngredients(ingredients);
  const safeServings = Math.max(1, servings);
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

    const recipe: PantryItem = {
      id: `rec-${Date.now()}`,
      title: cleanTitle,
      kcal: perServing.kcal,
      carbs: perServing.carbs,
      fat: perServing.fat,
      protein: perServing.protein,
      accentColor: "#6dbe56",
      serving:
        safeServings > 1
          ? `1/${safeServings} receita (${perServing.grams} g)`
          : `${perServing.grams} g`,
      servings: safeServings,
      isRecipe: true,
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
      aria-label="Criar nova receita"
    >
      <div className="ai-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-top-bar">
          <div className="sheet-title-badge">
            <ChefHat size={17} color="#6cc255" />
            <span>Nova receita</span>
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

        <div className="form-grid" style={{ gridTemplateColumns: "1.8fr 1fr" }}>
          <div className="field-group">
            <label className="field-label" htmlFor="rec-title">
              Nome da receita
            </label>
            <input
              id="rec-title"
              className="field-input"
              placeholder="Ex.: Panquecas proteicas"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="rec-servings">
              Doses
            </label>
            <input
              id="rec-servings"
              type="number"
              min={1}
              max={20}
              className="field-input mono"
              value={servings}
              onChange={(e) =>
                setServings(Math.max(1, parseInt(e.target.value, 10) || 1))
              }
            />
          </div>
        </div>

        {/* Live per-serving summary */}
        <div
          style={{
            background: "#191c22",
            borderRadius: 14,
            padding: "10px 12px",
            marginBottom: 12,
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div style={{ fontSize: "0.7rem", color: "#989da6", marginBottom: 4 }}>
            Por dose ({perServing.grams} g)
          </div>
          <div className="ai-macros-summary mono" style={{ marginBottom: 0 }}>
            <span>
              <strong>{perServing.kcal}</strong> kcal
            </span>
            <span>
              <strong>{perServing.carbs}g</strong> hidratos
            </span>
            <span>
              <strong>{perServing.fat}g</strong> gordura
            </span>
            <span>
              <strong>{perServing.protein}g</strong> proteína
            </span>
          </div>
        </div>

        {/* Quick Open Food Facts search to add ingredients */}
        <form
          onSubmit={handleSearch}
          className="product-search-form"
          style={{ marginBottom: 10 }}
        >
          <input
            className="field-input"
            style={{ height: 38, flex: 1, fontSize: "0.8rem" }}
            placeholder="Procurar ingrediente embalado (Open Food Facts)..."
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

        <button
          type="button"
          className="primary-cta-btn"
          disabled={ingredients.length === 0}
          onClick={handleSave}
        >
          Guardar receita na Despensa
        </button>
      </div>
    </div>
  );
}
