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
} from "lucide-react";
import { useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase";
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
      <div className="profile-hero">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 14,
          }}
        >
          <div className="brand-lockup">
            <KaloLogo size={28} />
            <div>
              <div style={{ fontWeight: 800, fontSize: "1.08rem" }}>
                {profile.name}
              </div>
              <div style={{ fontSize: "0.74rem", color: "#6c7078" }}>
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

          <div className="streak-pill mono">
            <Flame size={14} fill="currentColor" />
            <span>{profile.streakDays}d</span>
          </div>
        </div>

        <div className="metric-grid" style={{ marginBottom: 0 }}>
          <div className="metric-tile">
            <span className="metric-label">Meta hoje</span>
            <span className="metric-value mono">{effectiveGoal.total}</span>
          </div>
          <div className="metric-tile">
            <span className="metric-label">Proteína</span>
            <span className="metric-value mono">{profile.proteinGoal}g</span>
          </div>
          <div className="metric-tile">
            <span className="metric-label">Hidratos</span>
            <span className="metric-value mono">{profile.carbsGoal}g</span>
          </div>
          <div className="metric-tile">
            <span className="metric-label">Gorduras</span>
            <span className="metric-value mono">{profile.fatGoal}g</span>
          </div>
        </div>
      </div>

      {/* Account & Cloud Card */}
      <div className="profile-card-dark">
        <div className="deck-panel-head">
          <span className="deck-panel-title">Conta & Sincronização</span>
          <span
            className={`status-badge ${
              authUser ? "cloud" : isSupabaseConfigured ? "local" : "local"
            }`}
          >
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
            <div style={{ fontSize: "0.78rem", color: "#c2c7d0" }}>
              Sessão ativa em <strong style={{ color: "#fff" }}>{authUser.email}</strong>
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
            <p style={{ fontSize: "0.78rem", color: "#989da6", lineHeight: 1.45 }}>
              Cria a tua conta para guardar o teu diário na cloud (Supabase) e
              associar a tua chave pessoal de IA.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button
                id="btn-profile-signup"
                type="button"
                className="primary-cta-btn"
                style={{ marginTop: 0, height: 42, fontSize: "0.82rem" }}
                onClick={() => onOpenAuth("signup")}
              >
                Criar conta
              </button>
              <button
                id="btn-profile-signin"
                type="button"
                className="deck-pill"
                style={{ justifyContent: "center", height: 42 }}
                onClick={() => onOpenAuth("signin")}
              >
                <LogIn size={14} />
                <span>Entrar</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Personal Gemini API Key Card (BYOK) */}
      <div className="profile-card-dark">
        <div className="deck-panel-head">
          <span
            className="deck-panel-title"
            style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
          >
            <KeyRound size={15} color="#2ba4f4" />
            <span>A tua Chave de IA (Gemini)</span>
          </span>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            style={{
              fontSize: "0.72rem",
              color: "#2ba4f4",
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
            color: "#989da6",
            lineHeight: 1.45,
            marginBottom: 10,
          }}
        >
          Cada utilizador usa a sua própria Gemini API Key para analisar fotos,
          voz e texto sem limites partilhados.
        </p>

        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <input
              id="profile-gemini-key"
              className="field-input mono"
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
                color: "#989da6",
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
              background: "#f4f4f2",
              color: "#131416",
              fontWeight: 700,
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

      {/* Rules summary */}
      <div className="profile-card-dark">
        <div className="deck-panel-head">
          <span className="deck-panel-title">Regras inteligentes</span>
          <button
            type="button"
            onClick={onOpenRules}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: "0.76rem",
              fontWeight: 700,
              color: "#2ba4f4",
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
              <RefreshCw size={15} color="#2ba4f4" />
              Acumular calorias não usadas
            </span>
            <span
              className="mono"
              style={{
                fontWeight: 700,
                color: profile.rolloverUnusedKcal ? "#2ba4f4" : "#989da6",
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
              <Flame size={15} color="#6cc255" />
              Somar calorias de treinos
            </span>
            <span
              className="mono"
              style={{
                fontWeight: 700,
                color: profile.addBurnedKcal ? "#6cc255" : "#989da6",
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
              borderTop: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <Bell size={15} color="#e87d1e" />
              Lembretes das refeições
            </span>
            <button
              type="button"
              onClick={onOpenReminders}
              className="mono"
              style={{
                fontWeight: 700,
                color: "#e87d1e",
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
          style={{ justifyContent: "center", height: 44 }}
          onClick={handleExport}
        >
          <Download size={15} />
          <span>Exportar JSON</span>
        </button>

        <button
          type="button"
          className="deck-pill"
          style={{ justifyContent: "center", height: 44 }}
          onClick={onResetDemo}
        >
          <RotateCcw size={15} />
          <span>Repor dados</span>
        </button>
      </div>
    </div>
  );
}
