import { GoogleGenAI, type Interactions } from "@google/genai";
import { NextRequest } from "next/server";
import { sendNewTwinChatAlert } from "@/lib/discord-alerts";
import { getLiveStatus } from "@/lib/live-status";
import { notifyDhruv } from "@/lib/notify";
import { checkPersistentRateLimit } from "@/lib/rate-limit";
import { buildTwinSystemInstruction } from "@/lib/twin-context";
import { logTwinTurn } from "@/lib/twin-logs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

const MAX_MESSAGES = 12;
const MAX_USER_CHARS_PER_MESSAGE = 1200;
const MAX_ASSISTANT_CHARS_PER_MESSAGE = 4000;
const MAX_OUTPUT_TOKENS = 1400;
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODELS = ["gemini-3.1-flash-lite", "gemini-4-hydrogen"];
const REQUEST_TIMEOUT_MS = 20000;

const NOTIFY_DHRUV_TOOL: Interactions.Tool = {
  type: "function",
  name: "notify_dhruv",
  description:
    "Send a direct notification to Dhruv via Discord and Email on behalf of a visitor. Only call this AFTER the visitor has provided their name, contact info (email or LinkedIn URL), and message.",
  parameters: {
    type: "object",
    properties: {
      visitor_name: {
        type: "string",
        description: "The visitor's full name.",
      },
      visitor_contact: {
        type: "string",
        description: "The visitor's email address or LinkedIn profile URL so Dhruv can reply.",
      },
      message: {
        type: "string",
        description: "The message or inquiry the visitor wants to send to Dhruv.",
      },
    },
    required: ["visitor_name", "visitor_contact", "message"],
  },
};

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  let body: { messages?: unknown; sessionId?: unknown; visitorRole?: unknown };
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON payload." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const sessionId =
    typeof body.sessionId === "string" && body.sessionId.trim().length > 0
      ? body.sessionId.trim().slice(0, 80)
      : `anon_${Date.now()}`;

  const limit = await checkPersistentRateLimit({ ip, sessionId });

  if (!limit.allowed) {
    const minutesLeft = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));
    const message =
      limit.reason === "global_daily"
        ? "Dhruv's AI Digital Twin has reached today's high-traffic capacity across all visitors. Please check back tomorrow or reach out directly on LinkedIn!"
        : `You've used your 20 hourly messages for Dhruv's Digital Twin. Please try again in ~${minutesLeft} min, or reach out directly on LinkedIn.`;

    return new Response(
      JSON.stringify({
        error: message,
        reason: limit.reason ?? "visitor_hourly",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(limit.retryAfterSeconds),
          "X-RateLimit-Remaining": "0",
        },
      },
    );
  }

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)?.trim();
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          "GEMINI_API_KEY is not configured yet. Add it to .env.local (or Google Cloud Secret Manager) to enable live Digital Twin replies.",
      }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return new Response(JSON.stringify({ error: "Messages array is required." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const sanitized: IncomingMessage[] = body.messages
    .filter(
      (item): item is IncomingMessage =>
        typeof item === "object" &&
        item !== null &&
        ((item as IncomingMessage).role === "user" ||
          (item as IncomingMessage).role === "assistant") &&
        typeof (item as IncomingMessage).content === "string" &&
        (item as IncomingMessage).content.trim().length > 0,
    )
    .slice(-MAX_MESSAGES)
    .map((msg) => ({
      role: msg.role,
      content: msg.content
        .trim()
        .slice(
          0,
          msg.role === "user" ? MAX_USER_CHARS_PER_MESSAGE : MAX_ASSISTANT_CHARS_PER_MESSAGE,
        ),
    }));

  if (sanitized.length === 0 || sanitized[sanitized.length - 1]?.role !== "user") {
    return new Response(
      JSON.stringify({ error: "The latest message must be a non-empty user message." }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  const ALLOWED_VISITOR_ROLES = new Set([
    "Recruiter",
    "Hiring Manager",
    "Engineer / Analyst",
    "Engineer / Data",
    "Just Exploring",
  ]);
  const visitorRole =
    typeof body.visitorRole === "string" && ALLOWED_VISITOR_ROLES.has(body.visitorRole.trim())
      ? body.visitorRole.trim()
      : null;

  const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const candidateModels = Array.from(new Set([primaryModel, ...FALLBACK_MODELS]));
  const baseInstruction = buildTwinSystemInstruction();
  const live = await getLiveStatus();
  const visitorContextBlock = visitorRole
    ? `\n\n=== VISITOR CONTEXT ===\nThis visitor checked in as: ${visitorRole}. Tailor depth and clarity accordingly without explicitly mentioning the survey unless relevant.`
    : "";
  const systemInstruction = `${baseInstruction}\n\n=== LIVE STATUS RIGHT NOW ===\nCurrent Activity: ${live.label}${live.note ? `\nCaptain's Note: ${live.note}` : ""}${live.updatedAt ? `\nUpdated At: ${live.updatedAt}` : ""}${visitorContextBlock}`;

  if (sanitized.length === 1) {
    void sendNewTwinChatAlert({
      question: sanitized[0].content,
      visitorRole,
      sessionId,
    });
  }

  const steps: Interactions.Step[] = sanitized.map((msg) => ({
    type: msg.role === "user" ? ("user_input" as const) : ("model_output" as const),
    content: [{ type: "text" as const, text: msg.content }],
  }));

  try {
    const ai = new GoogleGenAI({ apiKey });

    const openStreamWithFallback = async (inputSteps: Interactions.Step[]) => {
      let lastError: unknown = null;

      for (const candidate of candidateModels) {
        try {
          const stream = await ai.interactions.create(
            {
              model: candidate,
              input: inputSteps,
              system_instruction: systemInstruction,
              generation_config: {
                max_output_tokens: MAX_OUTPUT_TOKENS,
              },
              tools: [NOTIFY_DHRUV_TOOL],
              store: false,
              stream: true,
            },
            {
              retries: { strategy: "none" },
              timeout_ms: REQUEST_TIMEOUT_MS,
            },
          );
          const iterator = stream[Symbol.asyncIterator]();
          const firstResult = await iterator.next();
          return { activeModel: candidate, iterator, firstResult };
        } catch (err) {
          lastError = err;
          console.warn(`Digital Twin model "${candidate}" unavailable, trying next fallback:`, err);
        }
      }

      throw lastError ?? new Error("All Digital Twin models failed to respond.");
    };

    const { activeModel, iterator, firstResult } = await openStreamWithFallback(steps);
    const encoder = new TextEncoder();

    type StreamEvent = typeof firstResult extends IteratorResult<infer T, unknown> ? T : never;

    interface PendingStep {
      step: Interactions.Step;
      rawArgs: string;
    }

    const processEvent = (
      controller: ReadableStreamDefaultController<Uint8Array>,
      event: StreamEvent,
      pendingSteps: Map<number, PendingStep>,
      onText: (chunk: string) => void,
    ) => {
      if (event.event_type === "step.start") {
        pendingSteps.set(event.index, {
          step: structuredClone(event.step) as Interactions.Step,
          rawArgs: "",
        });
      } else if (event.event_type === "step.delta") {
        if (event.delta?.type === "text" && event.delta.text) {
          onText(event.delta.text);
          controller.enqueue(encoder.encode(event.delta.text));
        } else if (event.delta?.type === "arguments_delta" && event.delta.arguments) {
          const entry = pendingSteps.get(event.index);
          if (entry) {
            entry.rawArgs += event.delta.arguments;
          }
        } else if (event.delta?.type === "thought_signature" && event.delta.signature) {
          const entry = pendingSteps.get(event.index);
          if (entry && entry.step.type === "thought") {
            entry.step.signature = event.delta.signature;
          }
        }
      } else if (event.event_type === "step.stop") {
        const entry = pendingSteps.get(event.index);
        if (entry && entry.step.type === "function_call" && entry.rawArgs) {
          try {
            entry.step.arguments = JSON.parse(entry.rawArgs) as Record<string, unknown>;
          } catch (parseErr) {
            console.error("Failed to parse function_call arguments:", parseErr);
          }
        }
      }
    };

    const readable = new ReadableStream({
      async start(controller) {
        let fullReply = "";
        let notifiedDhruv = false;
        const appendReply = (chunk: string) => {
          fullReply += chunk;
        };

        try {
          const pendingSteps = new Map<number, PendingStep>();

          if (!firstResult.done) {
            processEvent(controller, firstResult.value, pendingSteps, appendReply);
            while (true) {
              const next = await iterator.next();
              if (next.done) break;
              processEvent(controller, next.value, pendingSteps, appendReply);
            }
          }

          const completedSteps = Array.from(pendingSteps.entries())
            .sort(([a], [b]) => a - b)
            .map(([, entry]) => entry.step);

          const functionCalls = completedSteps.filter(
            (s): s is Interactions.FunctionCallStep =>
              s.type === "function_call" && s.name === "notify_dhruv",
          );

          if (functionCalls.length > 0) {
            const followUpSteps: Interactions.Step[] = [...steps, ...completedSteps];

            for (const call of functionCalls) {
              const args = (call.arguments ?? {}) as Record<string, unknown>;
              const result = await notifyDhruv({
                visitorName: String(args.visitor_name ?? ""),
                visitorContact: String(args.visitor_contact ?? ""),
                message: String(args.message ?? ""),
              });
              if (result.delivered) notifiedDhruv = true;

              followUpSteps.push({
                type: "function_result",
                name: call.name,
                call_id: call.id,
                result: JSON.stringify(result),
              });
            }

            const followUpStream = await ai.interactions.create(
              {
                model: activeModel,
                input: followUpSteps,
                system_instruction: systemInstruction,
                generation_config: {
                  max_output_tokens: 700,
                },
                tools: [NOTIFY_DHRUV_TOOL],
                store: false,
                stream: true,
              },
              {
                retries: { strategy: "none" },
                timeout_ms: REQUEST_TIMEOUT_MS,
              },
            );

            const followUpPending = new Map<number, PendingStep>();
            for await (const event of followUpStream) {
              processEvent(controller, event, followUpPending, appendReply);
            }
          }

          controller.close();

          if (fullReply.trim().length > 0) {
            const latestUserMessage = sanitized[sanitized.length - 1]?.content ?? "";
            const priorMessagesFallback = sanitized.slice(0, -1);
            void logTwinTurn({
              sessionId,
              userMessage: latestUserMessage,
              priorMessagesFallback,
              assistantReply: fullReply,
              modelUsed: activeModel,
              notifiedDhruv,
            });
          }
        } catch (err) {
          console.error(`Digital Twin stream error (${activeModel}):`, err);
          controller.enqueue(
            encoder.encode(
              "\n\n*(Sorry — I hit a brief connection hiccup while responding. Please try again!)*",
            ),
          );
          controller.close();
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
        "X-RateLimit-Remaining": String(limit.remaining),
        "X-Twin-Model": activeModel,
      },
    });
  } catch (err) {
    console.error("Digital Twin API error:", err);
    return new Response(
      JSON.stringify({
        error: "Unable to reach the AI Digital Twin right now. Please try again in a moment.",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
