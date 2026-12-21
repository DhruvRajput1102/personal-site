import { GoogleGenAI } from "@google/genai";
import { NextRequest } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { buildTwinSystemInstruction } from "@/lib/twin-context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

const MAX_MESSAGES = 12;
const MAX_CHARS_PER_MESSAGE = 1200;
const DEFAULT_MODEL = "gemini-4-hydrogen";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(ip);

  if (!limit.allowed) {
    return new Response(
      JSON.stringify({
        error:
          "You've reached the hourly message limit for Dhruv's Digital Twin. Please try again shortly or reach out directly on LinkedIn.",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(limit.retryAfterSeconds),
        },
      },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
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

  let body: { messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON payload." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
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
      content: msg.content.trim().slice(0, MAX_CHARS_PER_MESSAGE),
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

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const systemInstruction = buildTwinSystemInstruction();

  const steps = sanitized.map((msg) => ({
    type: msg.role === "user" ? ("user_input" as const) : ("model_output" as const),
    content: [{ type: "text" as const, text: msg.content }],
  }));

  try {
    const ai = new GoogleGenAI({ apiKey });
    const stream = await ai.interactions.create({
      model,
      input: steps,
      system_instruction: systemInstruction,
      generation_config: {
        max_output_tokens: 700,
      },
      store: false,
      stream: true,
    });

    const encoder = new TextEncoder();

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (event.event_type === "step.delta" && event.delta?.type === "text") {
              const text = event.delta.text;
              if (text) {
                controller.enqueue(encoder.encode(text));
              }
            }
          }
          controller.close();
        } catch (err) {
          console.error("Digital Twin stream error:", err);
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
