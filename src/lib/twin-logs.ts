import { FieldValue } from "firebase-admin/firestore";
import { getFirestoreDb } from "./firebase-admin";

export interface LoggedTurnInput {
  sessionId: string;
  userMessage: string;
  priorMessagesFallback?: Array<{ role: "user" | "assistant"; content: string }>;
  assistantReply: string;
  modelUsed: string;
  notifiedDhruv: boolean;
}

/**
 * Persists a Digital Twin conversation turn in Firestore (`twin_conversations/{sessionId}`)
 * by appending the full-length user question and full-length assistant reply to existing stored
 * messages — preventing follow-up turns from ever overwriting earlier replies with trimmed context.
 */
export async function logTwinTurn(input: LoggedTurnInput): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;

  const cleanSessionId = input.sessionId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
  if (!cleanSessionId) return;

  try {
    const docRef = db.collection("twin_conversations").doc(cleanSessionId);
    const snap = await docRef.get();
    const existingData = snap.exists ? snap.data() : undefined;
    const existingMessages = Array.isArray(existingData?.messages)
      ? (existingData.messages as Array<{ role: "user" | "assistant"; content: string }>)
      : (input.priorMessagesFallback ?? []);

    const fullTranscript = [
      ...existingMessages,
      { role: "user" as const, content: input.userMessage },
      { role: "assistant" as const, content: input.assistantReply },
    ];

    await docRef.set(
      {
        sessionId: cleanSessionId,
        messages: fullTranscript,
        turnCount: fullTranscript.filter((m) => m.role === "user").length,
        lastModelUsed: input.modelUsed,
        notifiedDhruv: Boolean(existingData?.notifiedDhruv) || input.notifiedDhruv,
        updatedAt: FieldValue.serverTimestamp(),
        ...(!snap.exists ? { createdAt: FieldValue.serverTimestamp() } : {}),
      },
      { merge: true },
    );
  } catch (err) {
    console.warn("Failed to log Twin conversation turn to Firestore:", err);
  }
}
