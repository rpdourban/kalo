"use client";

import {
  Barcode,
  Camera,
  Check,
  ChevronRight,
  ImageIcon,
  Loader2,
  Mic,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { ensureIngredientDensity, sumIngredients } from "@/lib/nutrition";
import type {
  AiAnalysisResult,
  FoodSearchProduct,
  MealIngredient,
} from "@/types/kalo";
import { IngredientEditorList } from "./IngredientEditorList";

interface AiLoggerSheetProps {
  geminiApiKey?: string;
  onOpenAccount: () => void;
  onClose: () => void;
  onConfirmMeal: (
    result: AiAnalysisResult,
    source: "photo" | "voice" | "text",
    photoDataUrl?: string
  ) => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function compressImageFile(
  file: File
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
        const base64 = dataUrl.split(",")[1] || "";
        resolve({ dataUrl, base64, mimeType: "image/jpeg" });
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function AiLoggerSheet({
  geminiApiKey,
  onOpenAccount,
  onClose,
  onConfirmMeal,
}: AiLoggerSheetProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [promptText, setPromptText] = useState("");
  const [submittedPrompt, setSubmittedPrompt] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | undefined>();
  const [source, setSource] = useState<"photo" | "voice" | "text">("text");
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiAnalysisResult | null>(null);
  const [showIngredients, setShowIngredients] = useState(true);
  const [refinementText, setRefinementText] = useState("");

  // Packaged food / barcode search state (Open Food Facts)
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [productQuery, setProductQuery] = useState("");
  const [productLoading, setProductLoading] = useState(false);
  const [productResults, setProductResults] = useState<FoodSearchProduct[]>([]);
  const [productSearched, setProductSearched] = useState(false);

  async function runAnalysis(payload: {
    text?: string;
    imageBase64?: string;
    mimeType?: string;
    isSamplePhoto?: boolean;
    previousResult?: AiAnalysisResult;
    refinement?: string;
  }) {
    setLoading(true);
    setError(null);
    setShowProductSearch(false);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (geminiApiKey?.trim()) {
        headers["x-gemini-api-key"] = geminiApiKey.trim();
      }
      const res = await fetch("/api/analyze-meal", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Erro ao analisar");
      }
      const normalized: AiAnalysisResult = {
        ...(data as AiAnalysisResult),
        ingredients: (data.ingredients || []).map((ing: MealIngredient) =>
          ensureIngredientDensity(ing)
        ),
      };
      setResult(normalized);
      setShowIngredients(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível analisar agora. Tenta novamente."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setPhotoPreview(compressed.dataUrl);
      setSource("photo");
      setSubmittedPrompt(promptText.trim() || "Foto da refeição");
      await runAnalysis({
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
        text: promptText.trim() || undefined,
      });
    } catch {
      setError("Não consegui ler a imagem selecionada.");
    }
  }

  async function handleSamplePhoto() {
    setPhotoPreview("/samples/salmao.jpg");
    setSource("photo");
    setSubmittedPrompt("Foto de exemplo: prato de salmão");
    await runAnalysis({
      isSamplePhoto: true,
      text: "Salmão grelhado com arroz e brócolos",
    });
  }

  function handleVoiceToggle() {
    if (isRecording) {
      setIsRecording(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRecognitionCtor =
      win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      const demoTranscript =
        "Dois ovos estrelados, uma torrada com manteiga e um flat white";
      setSource("voice");
      setSubmittedPrompt(demoTranscript);
      void runAnalysis({ text: demoTranscript });
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "pt-PT";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setIsRecording(true);
    setSource("voice");

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      setIsRecording(false);
      if (transcript) {
        setSubmittedPrompt(transcript);
        void runAnalysis({ text: transcript });
      }
    };
    recognition.onerror = () => {
      setIsRecording(false);
      setError("Microfone indisponível. Podes escrever ou tirar foto.");
    };
    recognition.onend = () => {
      setIsRecording(false);
    };
    recognition.start();
  }

  async function handleProductSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = productQuery.trim();
    if (q.length < 2) return;
    setProductLoading(true);
    setProductSearched(true);
    try {
      const res = await fetch(`/api/food-search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setProductResults(Array.isArray(data.products) ? data.products : []);
    } catch {
      setProductResults([]);
    } finally {
      setProductLoading(false);
    }
  }

  function handleSelectProduct(product: FoodSearchProduct) {
    const grams = product.servingGrams || 100;
    const factor = grams / 100;
    const ing: MealIngredient = {
      id: `off-${product.id}`,
      name: product.brand ? `${product.name} (${product.brand})` : product.name,
      grams,
      kcal: Math.round(product.kcalPer100g * factor),
      carbs: Math.round(product.carbsPer100g * factor),
      fat: Math.round(product.fatPer100g * factor),
      protein: Math.round(product.proteinPer100g * factor),
      per100g: {
        kcal: product.kcalPer100g,
        carbs: product.carbsPer100g,
        fat: product.fatPer100g,
        protein: product.proteinPer100g,
      },
    };

    const nextResult: AiAnalysisResult = {
      title: product.name,
      explanation: `Valores nutricionais oficiais (Open Food Facts · ${product.brand}). Ajusta as gramas exatas abaixo antes de confirmar.`,
      totalGrams: grams,
      kcal: ing.kcal,
      carbs: ing.carbs,
      fat: ing.fat,
      protein: ing.protein,
      accentColor: "#2ba4f4",
      confidence: "alta",
      source: "openfoodfacts",
      ingredients: [ing],
    };

    setSource("text");
    setSubmittedPrompt(product.name);
    setResult(nextResult);
    setShowProductSearch(false);
    setShowIngredients(true);
  }

  async function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (result) {
      const ref = refinementText.trim();
      if (!ref) return;
      setRefinementText("");
      await runAnalysis({ previousResult: result, refinement: ref });
      return;
    }

    const text = promptText.trim();
    if (!text) return;
    setSource("text");
    setSubmittedPrompt(text);
    setPromptText("");
    await runAnalysis({ text });
  }

  function handleIngredientsUpdate(nextIngredients: MealIngredient[]) {
    if (!result) return;
    const totals = sumIngredients(nextIngredients);
    setResult({
      ...result,
      ingredients: nextIngredients,
      totalGrams: totals.totalGrams,
      kcal: totals.kcal,
      carbs: totals.carbs,
      fat: totals.fat,
      protein: totals.protein,
    });
  }

  return (
    <div
      className="sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Registar refeição com IA"
    >
      <div className="ai-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        <div className="sheet-top-bar">
          <div className="sheet-title-badge">
            <Sparkles size={16} color="#e87d1e" />
            <span>Registo com IA</span>
            <button
              type="button"
              onClick={onOpenAccount}
              className={`status-badge ${geminiApiKey?.trim() ? "cloud" : "local"}`}
              style={{ marginLeft: 4 }}
            >
              {geminiApiKey?.trim() ? "Gemini pessoal" : "Adicionar Key"}
            </button>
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

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileSelect}
          style={{ display: "none" }}
        />

        {/* Top quick capture options (4-column grid) */}
        <div className="capture-actions-4">
          <button
            id="btn-take-photo"
            type="button"
            className="capture-btn primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
          >
            <Camera size={17} />
            <span>Foto</span>
          </button>

          <button
            id="btn-voice-log"
            type="button"
            className={`capture-btn ${isRecording ? "recording" : ""}`}
            onClick={handleVoiceToggle}
            disabled={loading}
          >
            <Mic size={17} />
            <span>{isRecording ? "A ouvir" : "Voz"}</span>
          </button>

          <button
            id="btn-barcode-search"
            type="button"
            className={`capture-btn ${showProductSearch ? "active-blue" : ""}`}
            onClick={() => setShowProductSearch((v) => !v)}
            disabled={loading}
          >
            <Barcode size={17} />
            <span>Embalado</span>
          </button>

          <button
            id="btn-sample-photo"
            type="button"
            className="capture-btn"
            onClick={handleSamplePhoto}
            disabled={loading}
          >
            <ImageIcon size={17} />
            <span>Exemplo</span>
          </button>
        </div>

        {/* Packaged food / barcode lookup (Open Food Facts) */}
        {showProductSearch && (
          <div className="product-search-box">
            <form onSubmit={handleProductSearch} className="product-search-form">
              <input
                className="field-input"
                style={{ height: 38, flex: 1, fontSize: "0.82rem" }}
                placeholder="Nome ou código de barras (ex.: Iogurte Mimosa)"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                autoFocus
              />
              <button
                type="submit"
                className="product-search-submit"
                disabled={productLoading}
              >
                {productLoading ? (
                  <Loader2 size={15} className="spin" />
                ) : (
                  <Search size={15} />
                )}
              </button>
            </form>

            {productResults.length > 0 && (
              <div className="product-results-list">
                {productResults.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    className="product-result-item"
                    onClick={() => handleSelectProduct(prod)}
                  >
                    <div style={{ minWidth: 0, textAlign: "left" }}>
                      <div className="product-result-name">{prod.name}</div>
                      <div className="product-result-brand">{prod.brand}</div>
                    </div>
                    <div className="product-result-kcal mono">
                      {prod.kcalPer100g} kcal/100g
                    </div>
                  </button>
                ))}
              </div>
            )}

            {productSearched && !productLoading && productResults.length === 0 && (
              <p style={{ fontSize: "0.75rem", color: "#989da6", marginTop: 8 }}>
                Nenhum produto encontrado. Tenta outro termo ou código de barras.
              </p>
            )}
          </div>
        )}

        {/* Voice waveform indicator */}
        {isRecording && (
          <div className="voice-wave-box">
            <Mic size={16} color="#7da6ff" />
            <div className="wave-bars" aria-hidden="true">
              {Array.from({ length: 18 }).map((_, idx) => (
                <span
                  key={idx}
                  className="wave-bar"
                  style={{
                    height: `${8 + ((idx * 7) % 16)}px`,
                    animationDelay: `${idx * 0.06}s`,
                  }}
                />
              ))}
            </div>
            <span style={{ fontSize: "0.72rem", color: "#989da6" }}>Fala agora</span>
          </div>
        )}

        {/* Quick examples before first analysis */}
        {!result && !loading && !showProductSearch && (
          <div className="quick-examples">
            {[
              "Dois ovos estrelados, uma torrada com manteiga e um flat white",
              "Peito de frango com arroz e legumes",
              "Iogurte grego com aveia e mirtilos",
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                className="example-chip"
                onClick={() => {
                  setSource("text");
                  setSubmittedPrompt(sample);
                  void runAnalysis({ text: sample });
                }}
              >
                “{sample}”
              </button>
            ))}
          </div>
        )}

        {/* Photo preview */}
        {photoPreview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoPreview}
            alt="Pré-visualização da refeição"
            className="sheet-photo-preview"
          />
        )}

        {/* User bubble */}
        {submittedPrompt && (
          <div className="user-prompt-bubble">{submittedPrompt}</div>
        )}

        {/* Loading state */}
        {loading && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "14px 4px",
              color: "#b7bcc5",
              fontSize: "0.86rem",
            }}
          >
            <Loader2 size={17} className="spin" />
            <span>A identificar alimentos, porções e macronutrientes...</span>
          </div>
        )}

        {error && (
          <p style={{ color: "#ff9b9b", fontSize: "0.82rem", marginBottom: 10 }}>
            {error}
          </p>
        )}

        {/* AI / Product Result with direct inline gram editing */}
        {result && !loading && (
          <div>
            <p className="ai-response-block">{result.explanation}</p>

            <div className="ai-macros-summary mono">
              <span>
                <strong>{result.kcal}</strong> kcal
              </span>
              <span>
                <strong>{result.carbs}g</strong> hidratos
              </span>
              <span>
                <strong>{result.fat}g</strong> gordura
              </span>
              <span>
                <strong>{result.protein}g</strong> proteína
              </span>
              <span style={{ color: "#7f8590" }}>({result.totalGrams} g)</span>
            </div>

            <button
              type="button"
              className="ingredients-pill"
              onClick={() => setShowIngredients((s) => !s)}
            >
              <span>
                {result.ingredients.length} ingredientes · editar gramas
              </span>
              <ChevronRight
                size={14}
                style={{
                  transform: showIngredients ? "rotate(90deg)" : "none",
                  transition: "transform 0.16s ease",
                }}
              />
            </button>

            {showIngredients && (
              <IngredientEditorList
                ingredients={result.ingredients}
                onChange={handleIngredientsUpdate}
              />
            )}

            <div className="quick-examples">
              {["Comi só metade", "+1 colher de azeite", "Sem manteiga"].map(
                (adj) => (
                  <button
                    key={adj}
                    type="button"
                    className="example-chip"
                    onClick={() =>
                      void runAnalysis({ previousResult: result, refinement: adj })
                    }
                  >
                    {adj}
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {/* Bottom conversational input + confirm check */}
        <form className="sheet-input-bar" onSubmit={handleTextSubmit}>
          <div className="sheet-input-wrap">
            <input
              id="ai-meal-input"
              className="sheet-input"
              value={result ? refinementText : promptText}
              onChange={(e) =>
                result
                  ? setRefinementText(e.target.value)
                  : setPromptText(e.target.value)
              }
              placeholder={
                result ? "Alterar alguma coisa?" : "Escreve o que comeste..."
              }
              disabled={loading}
            />
            <button
              type="submit"
              disabled={
                loading || !(result ? refinementText.trim() : promptText.trim())
              }
              style={{
                padding: 7,
                color: "#c2c7d0",
                display: "inline-flex",
                alignItems: "center",
              }}
              title="Enviar"
            >
              <Send size={15} />
            </button>
          </div>

          <button
            id="btn-confirm-meal"
            type="button"
            className="sheet-confirm-btn"
            disabled={!result || loading}
            onClick={() => {
              if (result) {
                onConfirmMeal(result, source, photoPreview);
              }
            }}
            title="Confirmar e guardar no diário"
          >
            <Check size={20} strokeWidth={2.5} />
          </button>
        </form>
      </div>
    </div>
  );
}
