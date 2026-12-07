import { NextResponse } from "next/server";
import type { AiAnalysisResult, MealIngredient } from "@/types/kalo";

interface AnalyzeRequest {
  text?: string;
  imageBase64?: string;
  mimeType?: string;
  isSamplePhoto?: boolean;
  previousResult?: AiAnalysisResult;
  refinement?: string;
  geminiApiKey?: string;
}

const ACCENT_PALETTE = ["#e69c35", "#6dbe56", "#2ba4f4", "#a855c9", "#ef6c57"];

function pickAccent(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 1000;
  }
  return ACCENT_PALETTE[Math.abs(hash) % ACCENT_PALETTE.length];
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

interface ModelAttemptResult {
  ok: boolean;
  status: number;
  rawText?: string;
  errorMessage?: string;
}

async function callGeminiModel(
  model: string,
  parts: Array<Record<string, unknown>>,
  apiKey: string,
  disableThinking: boolean,
  timeoutMs = 5500
): Promise<ModelAttemptResult> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.15,
    maxOutputTokens: 700,
    responseMimeType: "application/json",
  };

  if (disableThinking) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig,
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const msg =
        data?.error?.message || `Erro HTTP ${res.status} ao contactar ${model}`;
      // If thinkingConfig isn't supported by this model, retry once quickly without it
      if (
        disableThinking &&
        res.status === 400 &&
        String(msg).toLowerCase().includes("thinking")
      ) {
        return callGeminiModel(model, parts, apiKey, false, timeoutMs);
      }
      return { ok: false, status: res.status, errorMessage: msg };
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return {
        ok: false,
        status: 502,
        errorMessage: "O modelo não devolveu resposta.",
      };
    }

    return { ok: true, status: 200, rawText };
  } catch {
    return {
      ok: false,
      status: 504,
      errorMessage: `Tempo limite excedido (${model}).`,
    };
  }
}

function parseGeminiResponse(rawText: string): AiAnalysisResult {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned);

  const ingredients: MealIngredient[] = Array.isArray(parsed.ingredients)
    ? parsed.ingredients.map((item: Partial<MealIngredient>) => ({
        id: uid("ing"),
        name: String(item.name || "Ingrediente"),
        grams: Math.max(1, Math.round(Number(item.grams) || 50)),
        kcal: Math.max(0, Math.round(Number(item.kcal) || 0)),
        carbs: Math.max(0, Math.round(Number(item.carbs) || 0)),
        fat: Math.max(0, Math.round(Number(item.fat) || 0)),
        protein: Math.max(0, Math.round(Number(item.protein) || 0)),
      }))
    : [];

  return {
    title: String(parsed.title || "Refeição analisada"),
    explanation: String(
      parsed.explanation || "Estimativa nutricional calculada por IA."
    ),
    totalGrams: Math.max(1, Math.round(Number(parsed.totalGrams) || 250)),
    kcal: Math.max(0, Math.round(Number(parsed.kcal) || 0)),
    carbs: Math.max(0, Math.round(Number(parsed.carbs) || 0)),
    fat: Math.max(0, Math.round(Number(parsed.fat) || 0)),
    protein: Math.max(0, Math.round(Number(parsed.protein) || 0)),
    accentColor:
      typeof parsed.accentColor === "string" && parsed.accentColor.startsWith("#")
        ? parsed.accentColor
        : pickAccent(String(parsed.title || "meal")),
    confidence: parsed.confidence === "média" ? "média" : "alta",
    source: "gemini",
    ingredients,
    detectedDrink: parsed.detectedDrink || undefined,
  };
}

async function analyzeWithGeminiFast(
  body: AnalyzeRequest,
  apiKey: string
): Promise<{
  result: AiAnalysisResult | null;
  errorMessage?: string;
  isAuthError?: boolean;
}> {
  const parts: Array<Record<string, unknown>> = [];

  // Tight, minimal prompt -> much lower token latency
  const systemPrompt = `Nutricionista IA (PT-PT). Devolve APENAS JSON válido:
{"title":"Nome curto","explanation":"1-2 frases concisas em PT-PT com peso total. Se houver bebida indica ml, % hidratação e mg cafeína.","totalGrams":350,"kcal":450,"carbs":35,"fat":18,"protein":32,"accentColor":"#e69c35","confidence":"alta","ingredients":[{"name":"Ingrediente","grams":150,"kcal":240,"carbs":0,"fat":6,"protein":35}],"detectedDrink":null}
Se houver bebida: "detectedDrink":{"name":"Café","volumeMl":160,"hydrationEfficiency":0.95,"caffeineMg":63,"color":"#8b3d17"}. Soma dos ingredientes = totais.`;

  parts.push({ text: systemPrompt });

  if (body.previousResult && body.refinement) {
    parts.push({
      text: `Anterior: ${JSON.stringify({
        title: body.previousResult.title,
        ingredients: body.previousResult.ingredients.map((i) => ({
          name: i.name,
          grams: i.grams,
          kcal: i.kcal,
          carbs: i.carbs,
          fat: i.fat,
          protein: i.protein,
        })),
      })}\nAlteração: "${body.refinement}". Recalcula JSON.`,
    });
  } else {
    if (body.text) {
      parts.push({ text: `Refeição: "${body.text}"` });
    }
    if (body.imageBase64) {
      parts.push({
        inlineData: {
          mimeType: body.mimeType || "image/jpeg",
          data: body.imageBase64,
        },
      });
      parts.push({
        text: "Identifica alimentos/bebidas na foto, estima gramas, calorias e macros.",
      });
    }
  }

  // Race the fastest models in parallel with thinking disabled for 1-2s latency!
  const raceConfigs = [
    { model: "gemini-2.5-flash-lite", disableThinking: true },
    { model: "gemini-2.5-flash", disableThinking: true },
    { model: "gemini-3.8-flash", disableThinking: true },
  ];

  const failures: ModelAttemptResult[] = [];

  try {
    const winner = await Promise.any(
      raceConfigs.map(async (cfg) => {
        const res = await callGeminiModel(
          cfg.model,
          parts,
          apiKey,
          cfg.disableThinking,
          6500
        );
        if (!res.ok || !res.rawText) {
          failures.push(res);
          throw new Error(res.errorMessage || "Failed");
        }
        return parseGeminiResponse(res.rawText);
      })
    );
    return { result: winner };
  } catch {
    const authFailure = failures.find(
      (f) => f.status === 401 || f.status === 403
    );
    if (authFailure) {
      return {
        result: null,
        errorMessage: authFailure.errorMessage,
        isAuthError: true,
      };
    }

    return {
      result: null,
      errorMessage:
        failures[0]?.errorMessage || "Servidores Gemini temporariamente ocupados.",
      isAuthError: false,
    };
  }
}

function applyLocalRefinement(
  prev: AiAnalysisResult,
  refinement: string
): AiAnalysisResult {
  const lower = refinement.toLowerCase();
  let ingredients = prev.ingredients.map((i) => ({ ...i }));
  let note = "";

  if (lower.includes("metade") || lower.includes("meia") || lower.includes("50%")) {
    ingredients = ingredients.map((i) => ({
      ...i,
      grams: Math.max(1, Math.round(i.grams * 0.5)),
      kcal: Math.round(i.kcal * 0.5),
      carbs: Math.round(i.carbs * 0.5),
      fat: Math.round(i.fat * 0.5),
      protein: Math.round(i.protein * 0.5),
    }));
    note = "Ajustado para metade da porção.";
  } else if (lower.includes("dobro") || lower.includes("2x")) {
    ingredients = ingredients.map((i) => ({
      ...i,
      grams: Math.round(i.grams * 2),
      kcal: Math.round(i.kcal * 2),
      carbs: Math.round(i.carbs * 2),
      fat: Math.round(i.fat * 2),
      protein: Math.round(i.protein * 2),
    }));
    note = "Ajustado para o dobro da porção.";
  } else if (lower.includes("azeite")) {
    ingredients.push({
      id: uid("ing"),
      name: "Azeite virgem extra (1 c. sopa)",
      grams: 12,
      kcal: 106,
      carbs: 0,
      fat: 12,
      protein: 0,
    });
    note = "Adicionada 1 c. sopa de azeite (+106 kcal, +12 g gordura).";
  } else if (lower.includes("sem manteiga")) {
    ingredients = ingredients.filter(
      (i) => !i.name.toLowerCase().includes("manteiga")
    );
    note = "Manteiga removida.";
  } else if (lower.includes("leite magro") || lower.includes("magro")) {
    ingredients = ingredients.map((i) =>
      i.name.toLowerCase().includes("leite") ||
      i.name.toLowerCase().includes("flat white")
        ? {
            ...i,
            name: `${i.name} (magro)`,
            kcal: Math.max(20, i.kcal - 38),
            fat: Math.max(0, i.fat - 4),
          }
        : i
    );
    note = "Atualizado para leite magro (-38 kcal, -4 g gordura).";
  } else if (lower.includes("ovo") || lower.includes("ovos")) {
    ingredients.push({
      id: uid("ing"),
      name: "Ovo extra",
      grams: 55,
      kcal: 78,
      carbs: 1,
      fat: 5,
      protein: 6,
    });
    note = "Adicionado 1 ovo extra (+78 kcal, +6 g proteína).";
  } else {
    ingredients.push({
      id: uid("ing"),
      name: refinement.trim().slice(0, 36),
      grams: 45,
      kcal: 75,
      carbs: 8,
      fat: 3,
      protein: 4,
    });
    note = `Ajuste aplicado: "${refinement.trim()}".`;
  }

  const totals = ingredients.reduce(
    (acc, item) => ({
      grams: acc.grams + item.grams,
      kcal: acc.kcal + item.kcal,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
      protein: acc.protein + item.protein,
    }),
    { grams: 0, kcal: 0, carbs: 0, fat: 0, protein: 0 }
  );

  return {
    ...prev,
    explanation: `${prev.explanation} ${note}`,
    totalGrams: totals.grams,
    kcal: totals.kcal,
    carbs: totals.carbs,
    fat: totals.fat,
    protein: totals.protein,
    ingredients,
  };
}

function estimateLocally(body: AnalyzeRequest): AiAnalysisResult {
  if (body.previousResult && body.refinement) {
    return applyLocalRefinement(body.previousResult, body.refinement);
  }

  const rawText = (body.text || "").trim();
  const lower = rawText.toLowerCase();

  if (body.isSamplePhoto || lower.includes("salmão") || lower.includes("salmao")) {
    return {
      title: "Salmão grelhado com arroz e brócolos",
      explanation:
        "Estimado como lombo de salmão grelhado (155 g), arroz basmati cozido (160 g) e brócolos assados (110 g), cerca de 425 g no total.",
      totalGrams: 425,
      kcal: 535,
      carbs: 50,
      fat: 15,
      protein: 39,
      accentColor: "#e69c35",
      confidence: "alta",
      source: "local-estimator",
      ingredients: [
        { id: uid("ing"), name: "Lombo de salmão grelhado", grams: 155, kcal: 285, carbs: 0, fat: 14, protein: 33 },
        { id: uid("ing"), name: "Arroz basmati cozido", grams: 160, kcal: 208, carbs: 45, fat: 0, protein: 4 },
        { id: uid("ing"), name: "Brócolos assados", grams: 110, kcal: 42, carbs: 5, fat: 1, protein: 2 },
      ],
    };
  }

  if (
    (lower.includes("ovo") &&
      (lower.includes("torrada") || lower.includes("pão") || lower.includes("pao"))) ||
    lower.includes("flat white")
  ) {
    const hasFlatWhite =
      lower.includes("flat white") ||
      lower.includes("café") ||
      lower.includes("cafe") ||
      lower.includes("galão");
    const ingredients: MealIngredient[] = [
      { id: uid("ing"), name: "Dois ovos estrelados", grams: 110, kcal: 176, carbs: 1, fat: 13, protein: 13 },
      { id: uid("ing"), name: "Fatia de pão torrado", grams: 45, kcal: 118, carbs: 23, fat: 1, protein: 4 },
      { id: uid("ing"), name: "Manteiga", grams: 10, kcal: 72, carbs: 0, fat: 8, protein: 0 },
    ];

    if (hasFlatWhite) {
      ingredients.push(
        { id: uid("ing"), name: "Leite meio-gordo vaporizado", grams: 160, kcal: 82, carbs: 10, fat: 3, protein: 6 },
        { id: uid("ing"), name: "Expresso duplo", grams: 65, kcal: 4, carbs: 1, fat: 0, protein: 0 }
      );
    }

    const totals = ingredients.reduce(
      (a, b) => ({
        g: a.g + b.grams,
        k: a.k + b.kcal,
        c: a.c + b.carbs,
        f: a.f + b.fat,
        p: a.p + b.protein,
      }),
      { g: 0, k: 0, c: 0, f: 0, p: 0 }
    );

    return {
      title: hasFlatWhite
        ? "Ovos estrelados, torrada e flat white"
        : "Dois ovos estrelados com torrada",
      explanation: hasFlatWhite
        ? `Estimado como dois ovos estrelados, torrada com manteiga e flat white (~${totals.g} g). Bebida de 160 ml a 95% de hidratação com 63 mg de cafeína.`
        : `Estimado como dois ovos estrelados e uma fatia de torrada com manteiga (~${totals.g} g).`,
      totalGrams: totals.g,
      kcal: totals.k,
      carbs: totals.c,
      fat: totals.f,
      protein: totals.p,
      accentColor: "#e69c35",
      confidence: "alta",
      source: "local-estimator",
      ingredients,
      detectedDrink: hasFlatWhite
        ? {
            name: "Flat white",
            volumeMl: 160,
            hydrationEfficiency: 0.95,
            caffeineMg: 63,
            color: "#8b3d17",
          }
        : undefined,
    };
  }

  if (body.imageBase64 && !rawText) {
    return {
      title: "Prato equilibrado com proteína",
      explanation:
        "Estimativa rápida de prato misto (~360 g) com proteína magra, acompanhamento e legumes. Ajusta as gramas exatas abaixo.",
      totalGrams: 360,
      kcal: 465,
      carbs: 42,
      fat: 14,
      protein: 38,
      accentColor: "#6dbe56",
      confidence: "média",
      source: "local-estimator",
      ingredients: [
        { id: uid("ing"), name: "Proteína grelhada", grams: 150, kcal: 245, carbs: 0, fat: 7, protein: 35 },
        { id: uid("ing"), name: "Acompanhamento de hidratos", grams: 130, kcal: 165, carbs: 36, fat: 1, protein: 3 },
        { id: uid("ing"), name: "Legumes e fio de azeite", grams: 80, kcal: 55, carbs: 6, fat: 6, protein: 0 },
      ],
    };
  }

  const catalog: Array<{
    keywords: string[];
    result: Omit<AiAnalysisResult, "source">;
  }> = [
    {
      keywords: ["frango", "arroz", "peito"],
      result: {
        title: "Peito de frango com arroz e legumes",
        explanation:
          "Estimado como 160 g de peito de frango grelhado, 150 g de arroz cozido e legumes (~390 g).",
        totalGrams: 390,
        kcal: 485,
        carbs: 46,
        fat: 9,
        protein: 48,
        accentColor: "#6dbe56",
        confidence: "alta",
        ingredients: [
          { id: uid("ing"), name: "Peito de frango grelhado", grams: 160, kcal: 264, carbs: 0, fat: 6, protein: 44 },
          { id: uid("ing"), name: "Arroz cozido", grams: 150, kcal: 195, carbs: 42, fat: 1, protein: 4 },
          { id: uid("ing"), name: "Legumes salteados", grams: 80, kcal: 26, carbs: 4, fat: 2, protein: 0 },
        ],
      },
    },
    {
      keywords: ["iogurte", "aveia", "granola", "mirtilo", "banana"],
      result: {
        title: "Taça de iogurte com aveia e fruta",
        explanation:
          "Estimado como 150 g de iogurte grego magro, 40 g de aveia/granola e fruta fresca (~270 g).",
        totalGrams: 270,
        kcal: 315,
        carbs: 42,
        fat: 6,
        protein: 21,
        accentColor: "#e69c35",
        confidence: "alta",
        ingredients: [
          { id: uid("ing"), name: "Iogurte grego magro", grams: 150, kcal: 102, carbs: 6, fat: 2, protein: 15 },
          { id: uid("ing"), name: "Aveia / granola", grams: 40, kcal: 153, carbs: 24, fat: 4, protein: 5 },
          { id: uid("ing"), name: "Fruta fresca", grams: 80, kcal: 60, carbs: 12, fat: 0, protein: 1 },
        ],
      },
    },
  ];

  for (const entry of catalog) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return { ...entry.result, source: "local-estimator" };
    }
  }

  const cleanTitle = rawText
    ? rawText.charAt(0).toUpperCase() + rawText.slice(1, 44)
    : "Refeição rápida";

  return {
    title: cleanTitle,
    explanation: `Estimado a partir de "${rawText || "registo manual"}" (~280 g). Ajusta as gramas abaixo se necessário.`,
    totalGrams: 280,
    kcal: 360,
    carbs: 38,
    fat: 12,
    protein: 24,
    accentColor: pickAccent(cleanTitle),
    confidence: "média",
    source: "local-estimator",
    ingredients: [
      { id: uid("ing"), name: cleanTitle, grams: 220, kcal: 285, carbs: 32, fat: 9, protein: 20 },
      { id: uid("ing"), name: "Tempero / acompanhamento", grams: 60, kcal: 75, carbs: 6, fat: 3, protein: 4 },
    ],
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as AnalyzeRequest;
    const rawUserKey =
      body.geminiApiKey || req.headers.get("x-gemini-api-key") || "";
    const userKey = rawUserKey.replace(/[^\x21-\x7E]/g, "").trim();
    const serverKey = process.env.GEMINI_API_KEY?.trim();
    const apiKey =
      userKey ||
      (serverKey && !serverKey.includes("sua-gemini-api-key")
        ? serverKey
        : undefined);

    if (apiKey) {
      const { result: geminiResult, errorMessage, isAuthError } =
        await analyzeWithGeminiFast(body, apiKey);
      if (geminiResult) {
        return NextResponse.json(geminiResult);
      }
      if (userKey && isAuthError) {
        return NextResponse.json(
          {
            error: errorMessage
              ? `Erro Gemini: ${errorMessage}`
              : "A tua Gemini API Key parece inválida. Verifica a chave em Perfil → Chave de IA.",
          },
          { status: 401 }
        );
      }
      const fallback = estimateLocally(body);
      return NextResponse.json({
        ...fallback,
        explanation: `${fallback.explanation} (Servidores Gemini ocupados neste momento — estimativa rápida aplicada, ajusta as gramas abaixo.)`,
      });
    }

    const localResult = estimateLocally(body);
    return NextResponse.json(localResult);
  } catch {
    return NextResponse.json(
      { error: "Não foi possível analisar a refeição. Tenta novamente." },
      { status: 400 }
    );
  }
}
