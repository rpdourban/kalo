"use client";

import { ExternalLink, Eye, EyeOff, KeyRound, Loader2, X } from "lucide-react";
import { useState } from "react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

interface AuthAccountModalProps {
  initialMode?: "signup" | "signin";
  onClose: () => void;
  onSuccess: (info: {
    userId: string;
    email: string;
    displayName: string;
    geminiApiKey: string;
    needsEmailConfirmation?: boolean;
  }) => void;
}

export function AuthAccountModal({
  initialMode = "signup",
  onClose,
  onSuccess,
}: AuthAccountModalProps) {
  const [mode, setMode] = useState<"signup" | "signin">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    const supabase = getSupabaseClient();
    if (!supabase || !isSupabaseConfigured) {
      setError("Supabase não está configurado neste ambiente.");
      return;
    }

    if (!email.trim() || !password) {
      setError("Preenche o email e a palavra-passe.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        if (password.length < 6) {
          setError("A palavra-passe deve ter pelo menos 6 caracteres.");
          setLoading(false);
          return;
        }
        const displayName = name.trim() || email.split("@")[0];
        const cleanKey = geminiKey.trim();

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: displayName,
              gemini_api_key: cleanKey,
            },
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          setLoading(false);
          return;
        }

        if (data.user && data.session) {
          // Ensure profile row has the personal Gemini key saved
          await supabase.from("profiles").upsert({
            id: data.user.id,
            display_name: displayName,
            gemini_api_key: cleanKey || null,
          });

          onSuccess({
            userId: data.user.id,
            email: data.user.email || email.trim(),
            displayName,
            geminiApiKey: cleanKey,
          });
          onClose();
        } else if (data.user) {
          setInfoMsg(
            "Conta criada! Verifica o teu email para confirmar e depois entra com os teus dados."
          );
          onSuccess({
            userId: data.user.id,
            email: data.user.email || email.trim(),
            displayName,
            geminiApiKey: cleanKey,
            needsEmailConfirmation: true,
          });
        }
      } else {
        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (signInError) {
          setError("Email ou palavra-passe incorretos.");
          setLoading(false);
          return;
        }

        if (data.user) {
          const { data: prof } = await supabase
            .from("profiles")
            .select("display_name, gemini_api_key")
            .eq("id", data.user.id)
            .maybeSingle();

          onSuccess({
            userId: data.user.id,
            email: data.user.email || email.trim(),
            displayName: prof?.display_name || email.split("@")[0],
            geminiApiKey: prof?.gemini_api_key || "",
          });
          onClose();
        }
      }
    } catch {
      setError("Ocorreu um erro de ligação. Tenta novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Conta Kalo"
    >
      <div className="ai-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-top-bar">
          <div className="sheet-title-badge">
            <KeyRound size={16} color="#5B5FEF" />
            <span>{mode === "signup" ? "Criar conta Kalo" : "Entrar na Kalo"}</span>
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

        {/* Mode toggle */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 6,
            background: "#FFFFFF",
            border: "1px solid rgba(17,19,24,0.08)",
            padding: 4,
            borderRadius: 14,
            marginBottom: 14,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            style={{
              height: 36,
              borderRadius: 10,
              fontSize: "0.8rem",
              fontWeight: 700,
              background: mode === "signup" ? "#111318" : "transparent",
              color: mode === "signup" ? "#FFFFFF" : "#68707D",
            }}
          >
            Criar conta
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            style={{
              height: 36,
              borderRadius: 10,
              fontSize: "0.8rem",
              fontWeight: 700,
              background: mode === "signin" ? "#111318" : "transparent",
              color: mode === "signin" ? "#FFFFFF" : "#68707D",
            }}
          >
            Entrar
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: 11 }}
        >
          {mode === "signup" && (
            <div className="field-group">
              <label className="field-label" htmlFor="auth-name">
                Nome
              </label>
              <input
                id="auth-name"
                className="field-input"
                type="text"
                placeholder="Ex.: Tomás"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </div>
          )}

          <div className="field-group">
            <label className="field-label" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              className="field-input"
              type="email"
              required
              placeholder="nome@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="auth-pass">
              Palavra-passe
            </label>
            <input
              id="auth-pass"
              className="field-input"
              type="password"
              required
              minLength={6}
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
          </div>

          {mode === "signup" && (
            <div
              style={{
                background: "#FFFFFF",
                border: "1px solid rgba(91, 95, 239, 0.24)",
                borderRadius: 16,
                padding: 12,
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <label
                  className="field-label"
                  htmlFor="auth-gemini-key"
                  style={{ color: "#111318" }}
                >
                  A tua Gemini API Key (pessoal)
                </label>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    fontSize: "0.7rem",
                    color: "#5B5FEF",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    textDecoration: "none",
                    fontWeight: 700,
                  }}
                >
                  <span>Obter grátis</span>
                  <ExternalLink size={11} />
                </a>
              </div>

              <div style={{ position: "relative" }}>
                <input
                  id="auth-gemini-key"
                  className="field-input mono"
                  type={showKey ? "text" : "password"}
                  placeholder="AIza..."
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  style={{ width: "100%", paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#68707D",
                  }}
                  aria-label="Mostrar ou ocultar chave"
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <p
                style={{
                  fontSize: "0.7rem",
                  color: "#68707D",
                  lineHeight: 1.4,
                }}
              >
                Cada pessoa usa a sua própria chave de IA para analisar fotos de
                comida. Fica guardada de forma privada na tua conta (podes
                alterar mais tarde em Perfil).
              </p>
            </div>
          )}

          {error && (
            <p style={{ color: "#DC2626", fontSize: "0.78rem", fontWeight: 600 }}>{error}</p>
          )}

          {infoMsg && (
            <p style={{ color: "#0B9A45", fontSize: "0.78rem", fontWeight: 600 }}>{infoMsg}</p>
          )}

          <button
            id="btn-submit-auth"
            type="submit"
            className="primary-cta-btn"
            disabled={loading}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              marginTop: 6,
            }}
          >
            {loading && <Loader2 size={16} className="spin" />}
            <span>
              {mode === "signup" ? "Criar conta e guardar chave" : "Entrar"}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
