import { FieldValue } from "firebase-admin/firestore";
import { getFirestoreDb } from "./firebase-admin";

export interface LoggedTurnInput {
  sessionId: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  assistantReply: string;
  modelUsed: string;
  notifiedDhruv: boolean;
}

/**
 * Persists a Digital Twin conversation turn in Firestore (`twin_conversations/{sessionId}`)
 * so Dhruv can review real visitor questions and improve grounding over time.
 */
export async function logTwinTurn(input: LoggedTurnInput): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;

  const cleanSessionId = input.sessionId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
  if (!cleanSessionId) return;

  const fullTranscript = [
    ...input.messages,
    { role: "assistant" as const, content: input.assistantReply },
  ];

  try {
    const docRef = db.collection("twin_conversations").doc(cleanSessionId);
    await docRef.set(
      {
        sessionId: cleanSessionId,
        messages: fullTranscript,
        turnCount: fullTranscript.filter((m) => m.role === "user").length,
        lastModelUsed: input.modelUsed,
        notifiedDhruv: input.notifiedDhruv,
        updatedAt: FieldValue.serverTimestamp(),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    console.warn("Failed to log Twin conversation turn to Firestore:", err);
  }
}
