"use client";

import {
  Bell,
  Check,
  Cloud,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  HardDrive,
  KeyRound,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { calculateGoals } from "@/lib/nutrition";
import type { KaloState } from "@/types/kalo";
import { KaloLogo } from "./KaloLogo";

interface ProfileViewProps {
  state: KaloState;
  authUser: { id: string; email?: string } | null;
  effectiveGoal: {
    total: number;
    base: number;
    rolloverBonus: number;
    workoutBonus: number;
  };
  onOpenRules: () => void;
  onRedoOnboarding: () => void;
  onOpenReminders: () => void;
  onOpenAuth: (mode: "signup" | "signin") => void;
  onSignOut: () => void;
  onSaveGeminiKey: (key: string) => void;
  onResetDemo: () => void;
}

export function ProfileView({
  state,
  authUser,
  effectiveGoal,
  onOpenRules,
  onRedoOnboarding,
  onOpenReminders,
  onOpenAuth,
  onSignOut,
  onSaveGeminiKey,
  onResetDemo,
}: ProfileViewProps) {
  const { profile } = state;
  const [draftKey, setDraftKey] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const keyInput = draftKey ?? (profile.geminiApiKey || "");

  const { bmr, tdee } = calculateGoals({
    sex: profile.sex,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: profile.currentWeightKg,
    activityLevel: profile.activityLevel,
    goalType: profile.goalType,
  });

  function handleExport() {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kalo-diario-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="profile-view">
      {/* Gallery White Profile Summary Card */}
      <div className="profile-card-light">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <KaloLogo size={38} />
            <div>
              <div style={{ fontWeight: 700, fontSize: "1.16rem", letterSpacing: "-0.03em" }}>
                {profile.name || "O teu perfil"}
              </div>
              <div style={{ fontSize: "0.74rem", color: "#68707D" }}>
                {authUser?.email
                  ? authUser.email
                  : profile.goalType === "lose"
                    ? "Objetivo: Perder gordura"
                    : profile.goalType === "gain"
                      ? "Objetivo: Ganhar massa"
                      : "Objetivo: Manter peso"}
              </div>
            </div>
          </div>

          <div
            className="tabular"
            style={{
              background: "#ECEEFF",
              color: "#4B4FE4",
              borderRadius: 999,
              padding: "4px 10px",
              fontSize: "0.74rem",
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Flame size={13} fill="currentColor" />
            <span>{profile.streakDays}d</span>
          </div>
        </div>

        <div className="profile-macro-grid tabular">
          <div className="profile-macro-tile">
            <span>Meta</span>
            <strong>{effectiveGoal.total}</strong>
          </div>
          <div className="profile-macro-tile">
            <span>TMB</span>
            <strong>{bmr}</strong>
          </div>
          <div className="profile-macro-tile">
            <span>TDEE</span>
            <strong>{tdee}</strong>
          </div>
          <div className="profile-macro-tile">
            <span>Prot</span>
            <strong>{profile.proteinGoal}g</strong>
          </div>
        </div>

        <button
          id="btn-redo-onboarding"
          type="button"
          onClick={onRedoOnboarding}
          style={{
            marginTop: 12,
            width: "100%",
            height: 38,
            borderRadius: 12,
            background: "#F5F6F8",
            border: "1px solid rgba(17,19,24,0.08)",
            color: "#111318",
            fontSize: "0.76rem",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          <Sparkles size={13} color="#5B5FEF" />
          <span>Refazer Onboarding TMB / TDEE</span>
        </button>
      </div>

      {/* Account & Cloud Card */}
      <div className="profile-card-light">
        <div className="deck-panel-head">
          <span className="deck-panel-title">Conta & Sincronização</span>
          <span className={`status-badge ${authUser ? "cloud" : "local"}`}>
            {authUser ? (
              <>
                <Cloud size={12} />
                <span>Sincronizado</span>
              </>
            ) : (
              <>
                <HardDrive size={12} />
                <span>Convidado</span>
              </>
            )}
          </span>
        </div>

        {authUser ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ fontSize: "0.78rem", color: "#68707D" }}>
              Sessão ativa em <strong style={{ color: "#111318" }}>{authUser.email}</strong>
            </div>
            <button
              type="button"
              className="deck-pill"
              style={{ height: 34, padding: "0 12px" }}
              onClick={onSignOut}
            >
              <LogOut size={13} />
              <span>Sair</span>
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <p style={{ fontSize: "0.78rem", color: "#68707D", lineHeight: 1.45 }}>
              Cria a tua conta para guardar o teu diário na cloud (Supabase) e
              sincronizar a tua chave pessoal de IA.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button
                id="btn-profile-signup"
                type="button"
                className="primary-cta-btn"
                style={{
                  marginTop: 0,
                  height: 40,
                  fontSize: "0.82rem",
                  background: "#111318",
                }}
                onClick={() => onOpenAuth("signup")}
              >
                Criar conta
              </button>
              <button
                id="btn-profile-signin"
                type="button"
                className="deck-pill"
                style={{ justifyContent: "center", height: 40 }}
                onClick={() => onOpenAuth("signin")}
              >
                <LogIn size={14} />
                <span>Entrar</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Personal Gemini API Key Card */}
      <div className="profile-card-light">
        <div className="deck-panel-head">
          <span
            className="deck-panel-title"
            style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
          >
            <KeyRound size={15} color="#5B5FEF" />
            <span>A tua Chave de IA (Gemini)</span>
          </span>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            style={{
              fontSize: "0.72rem",
              color: "#5B5FEF",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            <span>Obter grátis</span>
            <ExternalLink size={11} />
          </a>
        </div>

        <p
          style={{
            fontSize: "0.75rem",
            color: "#68707D",
            lineHeight: 1.45,
            marginBottom: 10,
          }}
        >
          Cada pessoa usa a sua própria Gemini API Key para analisar fotos, voz e
          texto em segundos.
        </p>

        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <input
              id="profile-gemini-key"
              className="profile-input-light mono"
              type={showKey ? "text" : "password"}
              placeholder="AIza..."
              value={keyInput}
              onChange={(e) => setDraftKey(e.target.value)}
              style={{ width: "100%", paddingRight: 38 }}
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
              {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <button
            id="btn-save-gemini-key"
            type="button"
            onClick={() => {
              onSaveGeminiKey(keyInput.trim());
              setDraftKey(null);
            }}
            style={{
              height: 42,
              padding: "0 14px",
              borderRadius: 12,
              background: "#111318",
              color: "#FFFFFF",
              fontWeight: 600,
              fontSize: "0.8rem",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Check size={15} />
            <span>Guardar</span>
          </button>
        </div>
      </div>

      {/* Rules & Reminders */}
      <div className="profile-card-light">
        <div className="deck-panel-head">
          <span className="deck-panel-title">Regras & Lembretes</span>
          <button
            type="button"
            onClick={onOpenRules}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: "0.75rem",
              fontWeight: 600,
              color: "#5B5FEF",
            }}
          >
            <SlidersHorizontal size={13} />
            <span>Editar</span>
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "0.84rem",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <RefreshCw size={15} color="#00A6FB" />
              Acumular calorias não usadas
            </span>
            <span
              className="tabular"
              style={{
                fontWeight: 700,
                color: profile.rolloverUnusedKcal ? "#00A6FB" : "#9AA1AD",
              }}
            >
              {profile.rolloverUnusedKcal ? "Ativo" : "Off"}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "0.84rem",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <Flame size={15} color="#10C65A" />
              Somar calorias de treinos
            </span>
            <span
              className="tabular"
              style={{
                fontWeight: 700,
                color: profile.addBurnedKcal ? "#10C65A" : "#9AA1AD",
              }}
            >
              {profile.addBurnedKcal ? "Ativo" : "Off"}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "0.84rem",
              paddingTop: 8,
              borderTop: "1px solid #F0F2F5",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <Bell size={15} color="#5B5FEF" />
              Lembretes das refeições
            </span>
            <button
              type="button"
              onClick={onOpenReminders}
              className="tabular"
              style={{
                fontWeight: 700,
                color: "#5B5FEF",
                fontSize: "0.78rem",
              }}
            >
              {state.reminders.filter((r) => r.enabled).length} ativos →
            </button>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <button
          type="button"
          className="deck-pill"
          style={{ justifyContent: "center", height: 42 }}
          onClick={handleExport}
        >
          <Download size={14} />
          <span>Exportar JSON</span>
        </button>

        <button
          type="button"
          className="deck-pill"
          style={{ justifyContent: "center", height: 42 }}
          onClick={onResetDemo}
        >
          <RotateCcw size={14} />
          <span>Repor dados</span>
        </button>
      </div>
    </div>
  );
}
