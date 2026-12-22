# Personal Website — Project & Agent Rules

## 1. Hands-On Learning & Interview Mentorship (Always On)
- **Learn by Doing:** Do not silently automate everything end-to-end. For career-relevant workflows (`git` commits/pushes, GitHub auth, Cloud Logging, Firebase App Hosting, Secret Manager, DNS/custom domains, debugging), explain the concept and give Dhruv the exact steps/commands to run himself, unless he asks you to execute them directly.
- **Explain the "Why":** Whenever making an architectural choice, debugging a production issue, or modifying API/infra code, explain:
  1. **What** was broken or needed.
  2. **Why** the chosen fix works (and any trade-offs).
  3. **How to talk about it in an interview** (concise system-design / debugging takeaway).

## 2. Tech Stack & Architecture
- **Framework:** Next.js (App Router, TypeScript, Tailwind CSS)
- **Content:** Markdown/MDX files in `content/` (`bio.md`, `now.md`, `projects/`, `blog/`)
- **AI Digital Twin:** `src/app/api/chat/route.ts` using `@google/genai` (`ai.interactions.create` with streaming)
  - Always trim API keys read from env (`?.trim()`).
  - Keep fail-fast timeouts/no-retry on the primary model with automatic fallback (`gemini-4-hydrogen` → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite`) so transient `503` spikes don't cause 30s+ hangs or HTTP 500s.
- **Hosting & Secrets:** Firebase App Hosting (`dhruv-personal-site`, region `us-east4`, configured via `apphosting.yaml`) + Google Cloud Secret Manager (`GEMINI_API_KEY`).

## 3. Security & Cross-Device Rules
- Never commit `.env.local` or raw API keys/secrets to Git or `SESSION_HANDOFF.md`.
- Keep `SESSION_HANDOFF.md` in Google Drive (`Personal-Website` folder, ID `131IDC0OraLfs7zr_f5EmOGIKX7-_v9XM`) updated before switching between Windows and Mac.
