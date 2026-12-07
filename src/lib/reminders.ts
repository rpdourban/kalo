import type { MealReminder } from "@/types/kalo";

const FIRED_KEY = "kalo_reminders_fired_v1";

export const DEFAULT_REMINDERS: MealReminder[] = [
  {
    id: "rem-breakfast",
    label: "Pequeno-almoço",
    time: "08:30",
    enabled: true,
    message: "Bom dia! Tira uma foto ao teu pequeno-almoço na Kalo.",
    kind: "meal",
  },
  {
    id: "rem-water-am",
    label: "Hidratação manhã",
    time: "11:00",
    enabled: true,
    message: "Pausa rápida para um copo de água (330 ml).",
    kind: "water",
  },
  {
    id: "rem-lunch",
    label: "Almoço",
    time: "13:00",
    enabled: true,
    message: "Hora de almoço — regista o teu prato em segundos.",
    kind: "meal",
  },
  {
    id: "rem-snack",
    label: "Lanche",
    time: "16:30",
    enabled: false,
    message: "Lanche da tarde? Mantém a proteína em dia.",
    kind: "meal",
  },
  {
    id: "rem-dinner",
    label: "Jantar",
    time: "20:00",
    enabled: true,
    message: "Hora do jantar — vê quantas calorias ainda tens disponíveis.",
    kind: "meal",
  },
];

export async function registerKaloServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("/sw.js");
  } catch {
    return null;
  }
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function dispatchGentleNotification(
  title: string,
  body: string
): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }
  if (Notification.permission !== "granted") {
    return false;
  }

  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg && "showNotification" in reg) {
      await reg.showNotification(title, {
        body,
        icon: "/icon.svg",
        badge: "/icon.svg",
        tag: `kalo-${Date.now()}`,
      });
      return true;
    }
    new Notification(title, { body, icon: "/icon.svg" });
    return true;
  } catch {
    return false;
  }
}

export function findDueReminder(reminders: MealReminder[]): MealReminder | null {
  if (typeof window === "undefined") return null;
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
  const todayStr = now.toISOString().slice(0, 10);

  let firedMap: Record<string, string> = {};
  try {
    firedMap = JSON.parse(window.localStorage.getItem(FIRED_KEY) || "{}");
  } catch {
    firedMap = {};
  }

  for (const rem of reminders) {
    if (!rem.enabled) continue;
    if (rem.time === hhmm && firedMap[rem.id] !== todayStr) {
      firedMap[rem.id] = todayStr;
      try {
        window.localStorage.setItem(FIRED_KEY, JSON.stringify(firedMap));
      } catch {
        // ignore storage errors
      }
      return rem;
    }
  }
  return null;
}
