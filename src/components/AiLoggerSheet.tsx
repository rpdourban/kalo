"use client";

import {
  Barcode,
  Camera,
  Check,
  ChevronRight,
  Loader2,
  Mic,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ensureIngredientDensity, sumIngredients } from "@/lib/nutrition";
import type {
  AiAnalysisResult,
  FoodSearchProduct,
  MealIngredient,
} from "@/types/kalo";
import { IngredientEditorList } from "./IngredientEditorList";
import { LiveCameraPanel } from "./LiveCameraPanel";

function getMealQualityBadge(result: AiAnalysisResult): {
  label: string;
  tone: "protein" | "balanced" | "light" | "energy";
} {
  const protKcal = result.protein * 4;
  const total = Math.max(1, result.kcal);
  const protRatio = protKcal / total;
  if (result.protein >= 26 || protRatio >= 0.28) {
    return { label: "Rico em proteína", tone: "protein" };
  }
  if (result.kcal <= 260) {
    return { label: "Leve & fresco", tone: "light" };
  }
  if (result.carbs * 4 >= total * 0.5) {
    return { label: "Energético", tone: "energy" };
  }
  return { label: "Equilibrado", tone: "balanced" };
}

const SCAN_STAGES = [
  "A identificar alimentos e ingredientes...",
  "A estimar porções em gramas...",
  "A calcular calorias e macronutrientes...",
];

interface AiLoggerSheetProps {
  geminiApiKey?: string;
  initialMode?: "camera" | "barcode" | "text";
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
        const maxDim = 640; // Optimized for fast Gemini vision latency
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
        const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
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
  initialMode = "camera",
  onOpenAccount,
  onClose,
  onConfirmMeal,
}: AiLoggerSheetProps) {
  const [studioTab, setStudioTab] = useState<"camera" | "barcode" | "text">(
    initialMode
  );
  const [promptText, setPromptText] = useState("");
  const [submittedPrompt, setSubmittedPrompt] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | undefined>();
  const [source, setSource] = useState<"photo" | "voice" | "text">("photo");
  const [loading, setLoading] = useState(false);
  const [scanStageIdx, setScanStageIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiAnalysisResult | null>(null);
  const [showIngredients, setShowIngredients] = useState(true);
  const [refinementText, setRefinementText] = useState("");

  useEffect(() => {
    if (!loading) return;
    const t0 = window.setTimeout(() => setScanStageIdx(0), 0);
    const id = window.setInterval(() => {
      setScanStageIdx((prev) => (prev + 1) % SCAN_STAGES.length);
    }, 1200);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(id);
    };
  }, [loading]);

  // Packaged food / barcode search state
  const [productQuery, setProductQuery] = useState("");
  const [productLoading, setProductLoading] = useState(false);
  const [productResults, setProductResults] = useState<FoodSearchProduct[]>([]);
  const [productSearched, setProductSearched] = useState(false);

  const runAnalysis = useCallback(
    async (payload: {
      text?: string;
      imageBase64?: string;
      mimeType?: string;
      isSamplePhoto?: boolean;
      previousResult?: AiAnalysisResult;
      refinement?: string;
    }) => {
      setLoading(true);
      setError(null);
      const t0 = performance.now();
      try {
        const cleanKey = geminiApiKey?.replace(/[^\x21-\x7E]/g, "").trim();
        const res = await fetch("/api/analyze-meal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            ...(cleanKey ? { geminiApiKey: cleanKey } : {}),
          }),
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
        setElapsedSec(((performance.now() - t0) / 1000).toFixed(1));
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
    },
    [geminiApiKey]
  );

  function handleCameraCapture(dataUrl: string, base64: string) {
    setPhotoPreview(dataUrl);
    setSource("photo");
    setSubmittedPrompt("Foto capturada pela câmara");
    void runAnalysis({
      imageBase64: base64,
      mimeType: "image/jpeg",
      text: promptText.trim() || undefined,
    });
  }

  async function handleGalleryFile(file: File) {
    try {
      const compressed = await compressImageFile(file);
      setPhotoPreview(compressed.dataUrl);
      setSource("photo");
      setSubmittedPrompt(promptText.trim() || "Foto da galeria");
      await runAnalysis({
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
        text: promptText.trim() || undefined,
      });
    } catch {
      setError("Não consegui ler a imagem da galeria.");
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

  const handleSelectProduct = useCallback((product: FoodSearchProduct) => {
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
      explanation: `Valores nutricionais exatos (${product.brand}${
        product.barcode ? ` · EAN ${product.barcode}` : ""
      }). Ajusta as gramas abaixo antes de confirmar.`,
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
    setSubmittedPrompt(
      product.barcode ? `Código ${product.barcode}` : product.name
    );
    setElapsedSec("0.4");
    setResult(nextResult);
    setShowIngredients(true);
  }, []);

  const lookupBarcodeOrQuery = useCallback(
    async (q: string, autoPickFirst = false) => {
      const clean = q.trim();
      if (clean.length < 2) return;
      setProductLoading(true);
      setProductSearched(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/food-search?q=${encodeURIComponent(clean)}`
        );
        const data = await res.json();
        const items: FoodSearchProduct[] = Array.isArray(data.products)
          ? data.products
          : [];
        setProductResults(items);
        if (autoPickFirst && items.length > 0) {
          handleSelectProduct(items[0]);
        } else if (autoPickFirst && items.length === 0) {
          setError(
            `Código ${clean} não encontrado na Open Food Facts. Tira foto ao rótulo ou pesquisa pelo nome!`
          );
        }
      } catch {
        setProductResults([]);
      } finally {
        setProductLoading(false);
      }
    },
    [handleSelectProduct]
  );

  const handleBarcodeDetected = useCallback(
    (code: string) => {
      setProductQuery(code);
      void lookupBarcodeOrQuery(code, true);
    },
    [lookupBarcodeOrQuery]
  );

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

  function resetToCapture() {
    setResult(null);
    setPhotoPreview(undefined);
    setSubmittedPrompt("");
    setError(null);
    setElapsedSec(null);
  }

  return (
    <div
      className="sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Registar refeição com IA ou Câmara"
    >
      <div className="ai-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        <div className="sheet-top-bar">
          <div className="sheet-title-badge">
            <Sparkles size={16} color="#5B5FEF" />
            <span>Registar</span>
            <button
              type="button"
              onClick={onOpenAccount}
              className={`status-badge ${geminiApiKey?.trim() ? "cloud" : "local"}`}
              style={{ marginLeft: 4 }}
            >
              {geminiApiKey?.trim() ? "Gemini rápido" : "Adicionar Key"}
            </button>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {result && (
              <button
                type="button"
                className="sheet-close-btn"
                onClick={resetToCapture}
                title="Voltar à câmara"
                aria-label="Voltar à câmara"
              >
                <RotateCcw size={14} />
              </button>
            )}
            <button
              type="button"
              className="sheet-close-btn"
              onClick={onClose}
              aria-label="Fechar"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Studio mode tabs when no result yet */}
        {!result && !loading && (
          <div className="studio-tabs">
            <button
              type="button"
              className={`studio-tab ${studioTab === "camera" ? "active" : ""}`}
              onClick={() => setStudioTab("camera")}
            >
              <Camera size={14} />
              <span>Câmara</span>
            </button>
            <button
              type="button"
              className={`studio-tab ${studioTab === "barcode" ? "active" : ""}`}
              onClick={() => setStudioTab("barcode")}
            >
              <Barcode size={14} />
              <span>Cód. Barras</span>
            </button>
            <button
              type="button"
              className={`studio-tab ${studioTab === "text" ? "active" : ""}`}
              onClick={() => setStudioTab("text")}
            >
              <Mic size={14} />
              <span>Voz / Texto</span>
            </button>
          </div>
        )}

        {/* Embedded Live Camera (Photo or Barcode mode) */}
        {!result && !loading && (studioTab === "camera" || studioTab === "barcode") && (
          <LiveCameraPanel
            mode={studioTab === "barcode" ? "barcode" : "photo"}
            onModeChange={(m) =>
              setStudioTab(m === "barcode" ? "barcode" : "camera")
            }
            onCapturePhoto={handleCameraCapture}
            onSelectGalleryFile={handleGalleryFile}
            onDetectBarcode={handleBarcodeDetected}
            onSamplePhoto={handleSamplePhoto}
            disabled={loading || productLoading}
          />
        )}

        {/* Barcode / Packaged food manual lookup below scanner */}
        {!result && !loading && studioTab === "barcode" && (
          <div className="product-search-box">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void lookupBarcodeOrQuery(productQuery, false);
              }}
              className="product-search-form"
            >
              <input
                className="field-input"
                style={{ height: 38, flex: 1, fontSize: "0.8rem" }}
                placeholder="Ou escreve o código de barras / nome do produto..."
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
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
              <p style={{ fontSize: "0.74rem", color: "#68707D", marginTop: 8 }}>
                Nenhum produto encontrado. Aponta a câmara ao rótulo no modo
                Câmara para análise instantânea por IA.
              </p>
            )}
          </div>
        )}

        {/* Voice & quick prompts tab */}
        {!result && !loading && studioTab === "text" && (
          <>
            <button
              id="btn-voice-log"
              type="button"
              className={`voice-big-btn ${isRecording ? "recording" : ""}`}
              onClick={handleVoiceToggle}
            >
              <Mic size={18} />
              <span>
                {isRecording
                  ? "A ouvir... toca para parar"
                  : "Toca para dizer o que comeste (PT)"}
              </span>
            </button>

            {isRecording && (
              <div className="voice-wave-box">
                <Mic size={16} color="#3B5BFF" />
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
                <span style={{ fontSize: "0.72rem", color: "#68707D" }}>
                  Fala agora
                </span>
              </div>
            )}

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
          </>
        )}

        {/* Photo preview with live AI scanner beam while analyzing */}
        {photoPreview && (loading || result) && (
          <div className={`scan-photo-frame ${loading ? "scanning" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoPreview}
              alt="Pré-visualização da refeição"
              className="sheet-photo-preview"
              style={{ marginBottom: 0 }}
            />
            {loading && (
              <div className="scan-beam-overlay" aria-hidden="true">
                <span className="scan-beam-line" />
              </div>
            )}
          </div>
        )}

        {submittedPrompt && (loading || result) && (
          <div className="user-prompt-bubble">{submittedPrompt}</div>
        )}

        {loading && (
          <div className="ai-scanning-card">
            <div className="ai-scanning-pulse">
              <Loader2 size={16} className="spin" />
            </div>
            <div>
              <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#111318" }}>
                Gemini 3.5 Flash a analisar
              </div>
              <div style={{ fontSize: "0.74rem", color: "#68707D", marginTop: 2 }}>
                {SCAN_STAGES[scanStageIdx]}
              </div>
            </div>
          </div>
        )}

        {error && (
          <p style={{ color: "#DC2626", fontSize: "0.8rem", fontWeight: 600, marginBottom: 10 }}>
            {error}
          </p>
        )}

        {/* AI / Product Result with nutrition badge, macro ratio bar, and inline gram editing */}
        {result && !loading && (() => {
          const quality = getMealQualityBadge(result);
          const totalMacroKcal = Math.max(
            1,
            result.protein * 4 + result.carbs * 4 + result.fat * 9
          );
          const pShare = Math.round(((result.protein * 4) / totalMacroKcal) * 100);
          const cShare = Math.round(((result.carbs * 4) / totalMacroKcal) * 100);
          const fShare = Math.max(0, 100 - pShare - cShare);

          return (
            <div className="ai-result-reveal">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <strong className="display" style={{ fontSize: "1.12rem", fontWeight: 700 }}>
                  {result.title}
                </strong>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                  <span className={`quality-pill ${quality.tone}`}>
                    {quality.label}
                  </span>
                  {elapsedSec && (
                    <span className="elapsed-pill mono">{elapsedSec}s</span>
                  )}
                </div>
              </div>

              <p className="ai-response-block">{result.explanation}</p>

              {/* Result KPI strip + Macro ratio bar */}
              <div className="ai-result-kpi-card">
                <div className="ai-kpi-grid mono">
                  <div>
                    <span className="ai-kpi-lbl">Calorias</span>
                    <strong className="ai-kpi-val accent">{result.kcal}</strong>
                  </div>
                  <div>
                    <span className="ai-kpi-lbl">Proteína</span>
                    <strong className="ai-kpi-val">{result.protein}g</strong>
                  </div>
                  <div>
                    <span className="ai-kpi-lbl">Hidratos</span>
                    <strong className="ai-kpi-val">{result.carbs}g</strong>
                  </div>
                  <div>
                    <span className="ai-kpi-lbl">Gordura</span>
                    <strong className="ai-kpi-val">{result.fat}g</strong>
                  </div>
                </div>
                <div className="ai-ratio-bar">
                  <span style={{ width: `${pShare}%`, background: "#EC4899" }} />
                  <span style={{ width: `${cShare}%`, background: "#8B5CF6" }} />
                  <span style={{ width: `${fShare}%`, background: "#F59E0B" }} />
                </div>
              </div>

              <button
                type="button"
                className="ingredients-pill"
                onClick={() => setShowIngredients((s) => !s)}
              >
                <span>
                  {result.ingredients.length} ingredientes · {result.totalGrams} g · corrigir gramas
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
                {[
                  "Foi cozinhado com 1 colher de azeite",
                  "É leite magro",
                  "Comi só metade",
                ].map((adj) => (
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
                ))}
              </div>

              {/* Clean Indigo confirm CTA */}
              <button
                id="btn-confirm-meal"
                type="button"
                className="primary-cta-btn"
                style={{
                  marginTop: 0,
                  marginBottom: 10,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
                onClick={() => onConfirmMeal(result, source, photoPreview)}
              >
                <Check size={18} strokeWidth={2.6} />
                <span>Adicionar ao diário · {result.kcal} kcal</span>
              </button>
            </div>
          );
        })()}

        {/* Bottom conversational input */}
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
                result
                  ? "Nota curta para recalcular (ex.: 1 c. azeite)..."
                  : "Ou descreve o que comeste..."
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
                color: "#111318",
                display: "inline-flex",
                alignItems: "center",
              }}
              title="Enviar"
            >
              <Send size={15} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
