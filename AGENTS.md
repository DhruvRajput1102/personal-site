# Personal Website — Project & Agent Rules

## 1. Hard Release & Approval Gates (Strict — Never Violate)
- **Never Auto-Push to `main`:** Every push to `origin main` triggers an immediate live Firebase App Hosting deployment to `https://dhruvrajput.dev`. **NEVER run `git push`** unless Dhruv explicitly says *"push it"* / *"deploy it"* for **that specific change** — even during a remote session. One-time permission to run a command does not carry over to future tasks.
- **Design & Content Alignment Before Coding:** For any new page, dashboard, showcase, or major UI section (e.g., `/dashboards`, `/graph`), **confirm the exact layout, KPIs, visuals, data structure, and copy with Dhruv first** before writing code. Never invent domain metrics or portfolio content without his sign-off.
- **Preview & Verify Before Shipping:** Build and verify locally first (`npm run typecheck` + `npm run build`), present a clear summary or local preview/screenshot for Dhruv's approval, and wait for his explicit green light before committing/pushing (or hand him the exact `git` commands when he is at his terminal).

## 2. Hands-On Learning & Interview Mentorship (Always On)
- **Learn by Doing:** Do not silently automate everything end-to-end. For career-relevant workflows (`git` commits/pushes, GitHub auth, Cloud Logging, Firebase App Hosting, Secret Manager, DNS/custom domains, debugging), explain the concept and give Dhruv the exact steps/commands to run himself, unless he asks you to execute them directly.
- **Explain the "Why":** Whenever making an architectural choice, debugging a production issue, or modifying API/infra code, explain:
  1. **What** was broken or needed.
  2. **Why** the chosen fix works (and any trade-offs).
  3. **How to talk about it in an interview** (concise system-design / debugging takeaway).

## 3. Tech Stack & Architecture
- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS) with Pure Black + Soft Light + Emerald M3 & Liquid Glass design system.
- **Content:** Markdown/MDX files in `content/` (`bio.md`, `now.md`, `twin-faq.md`, `twin-rules.md`, `projects/`, `blog/`) plus `src/lib/recommendations.ts`.
- **AI Digital Twin:** `src/app/api/chat/route.ts` using `@google/genai` (`ai.interactions.create` with streaming, `notify_dhruv` tool, persistent Firestore rate limiting, and append-safe full-transcript logging in `twin_conversations`).
  - Always trim API keys read from env (`?.trim()`).
  - Keep fail-fast timeouts/no-retry on the primary model with automatic fallback (`gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-4-hydrogen`) so transient `503` spikes don't cause 30s+ hangs or HTTP 500s.
- **Backend Data & Presence:** Cloud Firestore `(default)` (`site_stats`, `site_visits`, `visitor_surveys`, `twin_conversations`, `twin_rate_limits`, `admin_otp_challenges`, `live_status/current`), Pixel 9 Pro MacroDroid webhook (`/api/status`), Discord alerts & daily digest (`/api/digest`), and 2FA-protected `/admin` console (`__session` cookie + `Cache-Control: private, no-store`).
- **Hosting & Secrets:** Firebase App Hosting (`dhruv-personal-site`, region `us-east4`, configured via `apphosting.yaml`) + Google Cloud Secret Manager (`GEMINI_API_KEY`, `STATUS_API_SECRET`, `DISCORD_WEBHOOK_URL`, `RESEND_API_KEY`).

## 4. Security & Cross-Device Rules
- Never commit `.env.local` or raw API keys/secrets to Git or `SESSION_HANDOFF.md`.
- Never expose real employer, client, patient, PO, or proprietary operational data — any BI demo must use 100% synthetic data approved by Dhruv.
- Keep `SESSION_HANDOFF.md` in Google Drive (`Personal-Website` folder, ID `131IDC0OraLfs7zr_f5EmOGIKX7-_v9XM`) updated before switching between Windows and Mac.
