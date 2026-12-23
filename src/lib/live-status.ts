import { FieldValue } from "firebase-admin/firestore";
import { getFirestoreDb } from "./firebase-admin";

export type LiveStatusKey = "work" | "gym" | "building" | "home" | "custom";

export interface LiveStatusData {
  status: LiveStatusKey;
  label: string;
  note: string | null;
  updatedAt: string | null;
}

export const STATUS_PRESETS: Record<LiveStatusKey, string> = {
  work: "At Work",
  gym: "At the Gym",
  building: "Building Projects",
  home: "Home · Off-Screen",
  custom: "Live Update",
};

const DEFAULT_STATUS: LiveStatusData = {
  status: "building",
  label: "Billing, Data & Practical AI",
  note: null,
  updatedAt: null,
};

export function isValidStatusKey(value: unknown): value is LiveStatusKey {
  return (
    value === "work" ||
    value === "gym" ||
    value === "building" ||
    value === "home" ||
    value === "custom"
  );
}

export async function getLiveStatus(): Promise<LiveStatusData> {
  const db = getFirestoreDb();
  if (!db) return DEFAULT_STATUS;

  try {
    const snap = await db.collection("site_stats").doc("live_status").get();
    if (!snap.exists) return DEFAULT_STATUS;
    const data = snap.data() as {
      status?: unknown;
      label?: unknown;
      note?: unknown;
      updatedAt?: { toDate?: () => Date } | string;
    };

    const status = isValidStatusKey(data.status) ? data.status : "building";
    const label =
      typeof data.label === "string" && data.label.trim().length > 0
        ? data.label.trim().slice(0, 60)
        : STATUS_PRESETS[status];
    const note =
      typeof data.note === "string" && data.note.trim().length > 0
        ? data.note.trim().slice(0, 140)
        : null;

    let updatedAt: string | null = null;
    if (typeof data.updatedAt === "string") {
      updatedAt = data.updatedAt;
    } else if (data.updatedAt && typeof data.updatedAt.toDate === "function") {
      updatedAt = data.updatedAt.toDate().toISOString();
    }

    return { status, label, note, updatedAt };
  } catch (err) {
    console.warn("Failed to read live_status from Firestore:", err);
    return DEFAULT_STATUS;
  }
}

export async function setLiveStatus({
  status,
  label,
  note,
}: {
  status: LiveStatusKey;
  label?: string;
  note?: string | null;
}): Promise<LiveStatusData | null> {
  const db = getFirestoreDb();
  if (!db) return null;

  const cleanLabel =
    label && label.trim().length > 0 ? label.trim().slice(0, 60) : STATUS_PRESETS[status];
  const cleanNote = note && note.trim().length > 0 ? note.trim().slice(0, 140) : null;

  await db
    .collection("site_stats")
    .doc("live_status")
    .set(
      {
        status,
        label: cleanLabel,
        note: cleanNote,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

  return getLiveStatus();
}
