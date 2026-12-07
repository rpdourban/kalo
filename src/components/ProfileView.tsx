"use client";

import {
  Cloud,
  Download,
  Flame,
  HardDrive,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { KaloState } from "@/types/kalo";
import { KaloLogo } from "./KaloLogo";

interface ProfileViewProps {
  state: KaloState;
  effectiveGoal: {
    total: number;
    base: number;
    rolloverBonus: number;
    workoutBonus: number;
  };
  onOpenRules: () => void;
  onResetDemo: () => void;
}

export function ProfileView({
  state,
  effectiveGoal,
  onOpenRules,
  onResetDemo,
}: ProfileViewProps) {
  const { profile } = state;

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
                {profile.goalType === "lose"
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
        </div>
      </div>

      {/* Supabase Sync Status */}
      <div className="profile-card-dark">
        <div className="deck-panel-head">
          <span className="deck-panel-title">Base de dados & Cloud</span>
          <span
            className={`status-badge ${isSupabaseConfigured ? "cloud" : "local"}`}
          >
            {isSupabaseConfigured ? (
              <>
                <Cloud size={12} />
                <span>Supabase ligado</span>
              </>
            ) : (
              <>
                <HardDrive size={12} />
                <span>Modo Local</span>
              </>
            )}
          </span>
        </div>
        <p style={{ fontSize: "0.78rem", color: "#989da6", lineHeight: 1.45 }}>
          {isSupabaseConfigured
            ? "As tuas refeições, bebidas e fotos estão configuradas para sincronizar com o projeto Supabase."
            : "Os dados ficam guardados no teu navegador. Assim que ligares o projeto Supabase (.env.local / Vercel), a sincronização cloud fica pronta."}
        </p>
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
