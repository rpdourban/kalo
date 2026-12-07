"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { scaleIngredientGrams } from "@/lib/nutrition";
import type { MealIngredient } from "@/types/kalo";

interface IngredientEditorListProps {
  ingredients: MealIngredient[];
  onChange: (next: MealIngredient[]) => void;
}

export function IngredientEditorList({
  ingredients,
  onChange,
}: IngredientEditorListProps) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newGrams, setNewGrams] = useState("100");
  const [newKcal, setNewKcal] = useState("120");
  const [newProtein, setNewProtein] = useState("8");
  const [newCarbs, setNewCarbs] = useState("10");
  const [newFat, setNewFat] = useState("4");

  function handleGramsChange(id: string, grams: number) {
    const safeGrams = Number.isNaN(grams) ? 0 : Math.max(0, Math.min(5000, grams));
    onChange(
      ingredients.map((item) =>
        item.id === id ? scaleIngredientGrams(item, safeGrams) : item
      )
    );
  }

  function handleRemove(id: string) {
    onChange(ingredients.filter((item) => item.id !== id));
  }

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = newName.trim();
    if (!cleanName) return;
    const grams = Math.max(1, parseInt(newGrams, 10) || 100);
    const kcal = Math.max(0, parseInt(newKcal, 10) || 0);
    const protein = Math.max(0, parseInt(newProtein, 10) || 0);
    const carbs = Math.max(0, parseInt(newCarbs, 10) || 0);
    const fat = Math.max(0, parseInt(newFat, 10) || 0);

    const added: MealIngredient = {
      id: `ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      grams,
      kcal,
      carbs,
      fat,
      protein,
      per100g: {
        kcal: (kcal / grams) * 100,
        carbs: (carbs / grams) * 100,
        fat: (fat / grams) * 100,
        protein: (protein / grams) * 100,
      },
    };

    onChange([...ingredients, added]);
    setNewName("");
    setNewGrams("100");
    setNewKcal("120");
    setAdding(false);
  }

  return (
    <div className="ingredients-list">
      {ingredients.map((ing) => (
        <div key={ing.id} className="ingredient-editor-row">
          <div className="ingredient-editor-top">
            <span className="ingredient-name">{ing.name}</span>
            <span className="ingredient-kcal-badge mono">{ing.kcal} kcal</span>
            <button
              type="button"
              className="ingredient-remove"
              onClick={() => handleRemove(ing.id)}
              title="Remover ingrediente"
              aria-label={`Remover ${ing.name}`}
            >
              <Trash2 size={13} />
            </button>
          </div>

          <div className="ingredient-editor-controls">
            <div className="gram-stepper">
              <button
                type="button"
                className="gram-step-btn"
                onClick={() =>
                  handleGramsChange(
                    ing.id,
                    Math.max(0, ing.grams - (ing.grams <= 30 ? 5 : 10))
                  )
                }
                aria-label={`Diminuir gramas de ${ing.name}`}
              >
                <Minus size={12} />
              </button>

              <div className="gram-input-box">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={5000}
                  className="gram-direct-input mono"
                  value={ing.grams === 0 ? "" : ing.grams}
                  placeholder="0"
                  onChange={(e) => {
                    const val =
                      e.target.value === "" ? 0 : parseInt(e.target.value, 10);
                    handleGramsChange(ing.id, val);
                  }}
                  aria-label={`Gramas de ${ing.name}`}
                />
                <span className="gram-unit mono">g</span>
              </div>

              <button
                type="button"
                className="gram-step-btn"
                onClick={() =>
                  handleGramsChange(
                    ing.id,
                    ing.grams + (ing.grams < 30 ? 5 : 10)
                  )
                }
                aria-label={`Aumentar gramas de ${ing.name}`}
              >
                <Plus size={12} />
              </button>
            </div>

            <span className="ingredient-micro-macros mono">
              {ing.carbs}g H · {ing.fat}g G · {ing.protein}g P
            </span>
          </div>
        </div>
      ))}

      {adding ? (
        <form onSubmit={handleAddSubmit} className="add-ingredient-form">
          <input
            className="field-input"
            style={{ height: 36, fontSize: "0.8rem" }}
            placeholder="Nome (ex.: Azeite, Queijo, Ovo)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            autoFocus
            required
          />
          <div className="add-ingredient-grid">
            <label className="mini-field">
              <span>Gramas</span>
              <input
                type="number"
                className="field-input mono"
                style={{ height: 34, fontSize: "0.78rem", padding: "0 8px" }}
                value={newGrams}
                onChange={(e) => setNewGrams(e.target.value)}
              />
            </label>
            <label className="mini-field">
              <span>Kcal</span>
              <input
                type="number"
                className="field-input mono"
                style={{ height: 34, fontSize: "0.78rem", padding: "0 8px" }}
                value={newKcal}
                onChange={(e) => setNewKcal(e.target.value)}
              />
            </label>
            <label className="mini-field">
              <span>Prot (g)</span>
              <input
                type="number"
                className="field-input mono"
                style={{ height: 34, fontSize: "0.78rem", padding: "0 8px" }}
                value={newProtein}
                onChange={(e) => setNewProtein(e.target.value)}
              />
            </label>
            <label className="mini-field">
              <span>Hidr / Gord</span>
              <div style={{ display: "flex", gap: 4 }}>
                <input
                  type="number"
                  className="field-input mono"
                  style={{ height: 34, fontSize: "0.76rem", padding: "0 6px", width: "50%" }}
                  value={newCarbs}
                  onChange={(e) => setNewCarbs(e.target.value)}
                  title="Hidratos (g)"
                />
                <input
                  type="number"
                  className="field-input mono"
                  style={{ height: 34, fontSize: "0.76rem", padding: "0 6px", width: "50%" }}
                  value={newFat}
                  onChange={(e) => setNewFat(e.target.value)}
                  title="Gorduras (g)"
                />
              </div>
            </label>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="submit"
              className="primary-cta-btn"
              style={{ marginTop: 0, height: 36, fontSize: "0.78rem" }}
            >
              Adicionar
            </button>
            <button
              type="button"
              className="studio-tab"
              style={{
                height: 36,
                padding: "0 14px",
                background: "#FFFFFF",
                color: "#111318",
                border: "1px solid rgba(17,19,24,0.1)",
              }}
              onClick={() => setAdding(false)}
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className="add-ingredient-trigger"
          onClick={() => setAdding(true)}
        >
          <Plus size={13} />
          <span>Adicionar ingrediente</span>
        </button>
      )}
    </div>
  );
}
