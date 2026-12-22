export interface NotifyInput {
  visitorName: string;
  visitorContact: string;
  message: string;
}

export type ChannelStatus = "sent" | "not_configured" | "failed";

export interface NotifyResult {
  delivered: boolean;
  channels: {
    discord: ChannelStatus;
    email: ChannelStatus;
  };
}

const DEFAULT_NOTIFY_EMAIL = "rajputdhruv07@gmail.com";
const DEFAULT_RESEND_FROM = "Dhruv AI Twin <onboarding@resend.dev>";

function sanitizeField(value: string, maxLen: number): string {
  return value.trim().replace(/\s+/g, " ").slice(0, maxLen);
}

async function sendDiscordNotification(
  visitorName: string,
  visitorContact: string,
  message: string,
): Promise<ChannelStatus> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return "not_configured";
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            title: "New Message via AI Digital Twin",
            color: 0x3b82f6,
            fields: [
              { name: "From", value: visitorName, inline: true },
              { name: "Contact", value: visitorContact, inline: true },
              { name: "Message", value: message },
            ],
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });

    if (!res.ok) {
      console.error("Discord webhook failed:", res.status, await res.text());
      return "failed";
    }
    return "sent";
  } catch (err) {
    console.error("Discord webhook error:", err);
    return "failed";
  }
}

async function sendEmailNotification(
  visitorName: string,
  visitorContact: string,
  message: string,
): Promise<ChannelStatus> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return "not_configured";
  }

  const toEmail = process.env.NOTIFY_TO_EMAIL?.trim() || DEFAULT_NOTIFY_EMAIL;
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_RESEND_FROM;
  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(visitorContact);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        ...(looksLikeEmail ? { reply_to: visitorContact } : {}),
        subject: `[Digital Twin] New message from ${visitorName}`,
        text: [
          "You received a new message via your website's AI Digital Twin.",
          "",
          `From: ${visitorName}`,
          `Contact: ${visitorContact}`,
          "",
          "Message:",
          message,
        ].join("\n"),
      }),
    });

    if (!res.ok) {
      console.error("Resend email failed:", res.status, await res.text());
      return "failed";
    }
    return "sent";
  } catch (err) {
    console.error("Resend email error:", err);
    return "failed";
  }
}

/**
 * Delivers a visitor contact notification to Dhruv across configured channels
 * (Discord Webhook + Resend Email) in parallel.
 */
export async function notifyDhruv(input: NotifyInput): Promise<NotifyResult> {
  const visitorName = sanitizeField(input.visitorName, 100);
  const visitorContact = sanitizeField(input.visitorContact, 150);
  const message = input.message.trim().slice(0, 1000);

  if (!visitorName || !visitorContact || !message) {
    return {
      delivered: false,
      channels: { discord: "failed", email: "failed" },
    };
  }

  const [discord, email] = await Promise.all([
    sendDiscordNotification(visitorName, visitorContact, message),
    sendEmailNotification(visitorName, visitorContact, message),
  ]);

  return {
    delivered: discord === "sent" || email === "sent",
    channels: { discord, email },
  };
}
