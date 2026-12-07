"use client";

import { Bell, BellRing, Droplets, Plus, Trash2, Utensils, X } from "lucide-react";
import { useState } from "react";
import {
  dispatchGentleNotification,
  getNotificationPermission,
  requestNotificationPermission,
} from "@/lib/reminders";
import type { MealReminder } from "@/types/kalo";

interface RemindersModalProps {
  reminders: MealReminder[];
  onSave: (next: MealReminder[]) => void;
  onNotifyToast: (msg: string) => void;
  onClose: () => void;
}

export function RemindersModal({
  reminders,
  onSave,
  onNotifyToast,
  onClose,
}: RemindersModalProps) {
  const [items, setItems] = useState<MealReminder[]>(reminders);
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >(() => getNotificationPermission());

  async function handleEnablePermission() {
    const res = await requestNotificationPermission();
    setPermission(res);
    if (res === "granted") {
      await dispatchGentleNotification(
        "Kalo — Lembretes ativos",
        "Vais receber avisos suaves nas horas das tuas refeições e hidratação."
      );
      onNotifyToast("Notificações ativadas!");
    } else if (res === "denied") {
      onNotifyToast("Notificações bloqueadas nas definições do browser");
    } else {
      onNotifyToast("Adiciona a app ao Ecrã Principal para notificações");
    }
  }

  async function handleTestNotification() {
    if (permission !== "granted") {
      await handleEnablePermission();
      return;
    }
    const ok = await dispatchGentleNotification(
      "Kalo · Hora de registar",
      "Tira uma foto rápida à tua refeição para manter o streak ativo!"
    );
    onNotifyToast(
      ok
        ? "Notificação de teste enviada!"
        : "Ativa as notificações do browser para testar"
    );
  }

  function handleAddReminder() {
    const next: MealReminder = {
      id: `rem-${Date.now()}`,
      label: "Lembrete personalizado",
      time: "18:00",
      enabled: true,
      message: "Hora de registar na Kalo.",
      kind: "meal",
    };
    setItems((prev) => [...prev, next]);
  }

  return (
    <div
      className="sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Lembretes e notificações"
    >
      <div className="ai-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-top-bar">
          <div className="sheet-title-badge">
            <Bell size={16} color="#FF542E" />
            <span>Lembretes suaves</span>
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

        {/* Permission banner */}
        <div className="reminder-perm-card">
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "0.84rem", fontWeight: 700 }}>
              {permission === "granted"
                ? "Notificações ativas"
                : "Ativar notificações no dispositivo"}
            </div>
            <div style={{ fontSize: "0.72rem", color: "#929AB0", marginTop: 2 }}>
              {permission === "granted"
                ? "Avisos suaves nas horas configuradas abaixo."
                : "No iPhone, adiciona a Kalo ao Ecrã Principal (Partilhar → Ecrã Principal) para suporte total."}
            </div>
          </div>
          <button
            type="button"
            style={{
              height: 34,
              padding: "0 13px",
              borderRadius: 999,
              background: "#FF542E",
              color: "#FFFFFF",
              fontSize: "0.74rem",
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              flexShrink: 0,
            }}
            onClick={
              permission === "granted"
                ? handleTestNotification
                : handleEnablePermission
            }
          >
            <BellRing size={13} />
            <span>{permission === "granted" ? "Testar" : "Ativar"}</span>
          </button>
        </div>

        {/* Reminders list */}
        <div className="reminders-list">
          {items.map((rem) => (
            <div key={rem.id} className="reminder-row">
              <span
                className={`pill-dot-icon ${rem.kind === "water" ? "blue" : "amber"}`}
                style={{ width: 28, height: 28 }}
              >
                {rem.kind === "water" ? (
                  <Droplets size={14} />
                ) : (
                  <Utensils size={14} />
                )}
              </span>

              <div style={{ flex: 1, minWidth: 0 }}>
                <input
                  className="reminder-label-input"
                  value={rem.label}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((item) =>
                        item.id === rem.id
                          ? { ...item, label: e.target.value }
                          : item
                      )
                    )
                  }
                  aria-label="Nome do lembrete"
                />
                <div style={{ fontSize: "0.68rem", color: "#989da6" }}>
                  {rem.kind === "water" ? "Hidratação" : "Refeição"}
                </div>
              </div>

              <input
                type="time"
                className="reminder-time-input mono"
                value={rem.time}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((item) =>
                      item.id === rem.id
                        ? { ...item, time: e.target.value }
                        : item
                    )
                  )
                }
                aria-label={`Hora de ${rem.label}`}
              />

              <button
                type="button"
                className={`toggle-switch ${rem.enabled ? "on" : ""}`}
                onClick={() =>
                  setItems((prev) =>
                    prev.map((item) =>
                      item.id === rem.id
                        ? { ...item, enabled: !item.enabled }
                        : item
                    )
                  )
                }
                aria-label={`Ativar ou desativar ${rem.label}`}
              >
                <span className="toggle-thumb" />
              </button>

              <button
                type="button"
                className="ingredient-remove"
                onClick={() =>
                  setItems((prev) => prev.filter((item) => item.id !== rem.id))
                }
                aria-label={`Apagar ${rem.label}`}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="add-ingredient-trigger"
          style={{ width: "100%", marginBottom: 12 }}
          onClick={handleAddReminder}
        >
          <Plus size={13} />
          <span>Adicionar lembrete</span>
        </button>

        <button
          type="button"
          className="primary-cta-btn"
          style={{ marginTop: 0 }}
          onClick={() => {
            onSave(items);
            onClose();
          }}
        >
          Guardar lembretes
        </button>
      </div>
    </div>
  );
}
