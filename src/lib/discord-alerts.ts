interface DiscordField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordEmbedInput {
  title: string;
  description?: string;
  color?: number;
  fields?: DiscordField[];
  footer?: string;
}

function clamp(value: string, maxLen: number): string {
  const cleaned = value.trim().replace(/\s+/g, " ");
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1)}…`;
}

export async function sendAuthorDiscordAlert(embed: DiscordEmbedInput): Promise<boolean> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
  if (!webhookUrl) return false;

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            title: clamp(embed.title, 200),
            ...(embed.description ? { description: clamp(embed.description, 1500) } : {}),
            color: embed.color ?? 0x34d399,
            ...(embed.fields && embed.fields.length > 0
              ? {
                  fields: embed.fields.slice(0, 12).map((f) => ({
                    name: clamp(f.name, 100),
                    value: clamp(f.value || "—", 900),
                    inline: Boolean(f.inline),
                  })),
                }
              : {}),
            ...(embed.footer ? { footer: { text: clamp(embed.footer, 200) } } : {}),
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });

    if (!res.ok) {
      console.warn("Discord author alert failed:", res.status);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Discord author alert error:", err);
    return false;
  }
}

export async function sendHighSignalRoleAlert(input: {
  role: string;
  source: string;
  location: string;
  path: string;
}): Promise<boolean> {
  return sendAuthorDiscordAlert({
    title: `🎯 ${input.role} Checked In on dhruvrajput.dev`,
    color: 0x10b981,
    fields: [
      { name: "Role", value: input.role, inline: true },
      { name: "Heard From", value: input.source, inline: true },
      { name: "Location", value: input.location, inline: true },
      { name: "Page", value: input.path, inline: true },
    ],
    footer: "High-signal visitor alert · dhruvrajput.dev",
  });
}

export async function sendNewTwinChatAlert(input: {
  question: string;
  visitorRole: string | null;
  sessionId: string;
}): Promise<boolean> {
  return sendAuthorDiscordAlert({
    title: "💬 New AI Digital Twin Conversation",
    description: `“${clamp(input.question, 600)}”`,
    color: 0x34d399,
    fields: [
      { name: "Visitor Role", value: input.visitorRole || "Not shared", inline: true },
      { name: "Session", value: input.sessionId.slice(0, 18), inline: true },
    ],
    footer: "Sent on message #1 only (follow-ups muted) · dhruvrajput.dev",
  });
}

export async function sendVisitMilestoneAlert(count: number): Promise<boolean> {
  return sendAuthorDiscordAlert({
    title: `🎉 Milestone Reached: ${count.toLocaleString()} Visits`,
    description: `**dhruvrajput.dev** just crossed **${count.toLocaleString()}** unique session visits!`,
    color: 0x059669,
    footer: "Milestone alert · dhruvrajput.dev",
  });
}
