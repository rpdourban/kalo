"use client";

import {
  Camera,
  Check,
  ChevronRight,
  ImageIcon,
  Loader2,
  Mic,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import type { AiAnalysisResult, MealIngredient } from "@/types/kalo";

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

function compressImageFile(file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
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
  const [showIngredients, setShowIngredients] = useState(false);
  const [refinementText, setRefinementText] = useState("");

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
      setResult(data as AiAnalysisResult);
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
      // Fallback demo voice transcription when browser lacks Web Speech API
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

  function handleRemoveIngredient(id: string) {
    if (!result) return;
    const nextIngredients: MealIngredient[] = result.ingredients.filter(
      (i) => i.id !== id
    );
    const totals = nextIngredients.reduce(
      (acc, item) => ({
        grams: acc.grams + item.grams,
        kcal: acc.kcal + item.kcal,
        carbs: acc.carbs + item.carbs,
        fat: acc.fat + item.fat,
        protein: acc.protein + item.protein,
      }),
      { grams: 0, kcal: 0, carbs: 0, fat: 0, protein: 0 }
    );
    setResult({
      ...result,
      ingredients: nextIngredients,
      totalGrams: totals.grams,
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

        {/* Top quick capture options */}
        <div className="capture-actions">
          <button
            id="btn-take-photo"
            type="button"
            className="capture-btn primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
          >
            <Camera size={18} />
            <span>Tirar foto</span>
          </button>

          <button
            id="btn-sample-photo"
            type="button"
            className="capture-btn"
            onClick={handleSamplePhoto}
            disabled={loading}
          >
            <ImageIcon size={18} />
            <span>Foto exemplo</span>
          </button>

          <button
            id="btn-voice-log"
            type="button"
            className={`capture-btn ${isRecording ? "recording" : ""}`}
            onClick={handleVoiceToggle}
            disabled={loading}
          >
            <Mic size={18} />
            <span>{isRecording ? "A ouvir..." : "Dizer voz"}</span>
          </button>
        </div>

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
        {!result && !loading && (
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

        {/* AI Result */}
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
            </div>

            <button
              type="button"
              className="ingredients-pill"
              onClick={() => setShowIngredients((s) => !s)}
            >
              <span>{result.ingredients.length} ingredientes</span>
              <ChevronRight
                size={14}
                style={{
                  transform: showIngredients ? "rotate(90deg)" : "none",
                  transition: "transform 0.16s ease",
                }}
              />
            </button>

            {showIngredients && (
              <div className="ingredients-list">
                {result.ingredients.map((ing) => (
                  <div key={ing.id} className="ingredient-row">
                    <span className="ingredient-name">{ing.name}</span>
                    <span className="ingredient-grams mono">
                      {ing.grams} g · {ing.kcal} kcal
                    </span>
                    <button
                      type="button"
                      className="ingredient-remove"
                      onClick={() => handleRemoveIngredient(ing.id)}
                      title="Remover ingrediente"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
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
                result
                  ? "Alterar alguma coisa?"
                  : "Escreve o que comeste..."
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
