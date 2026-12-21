# Dhruv Rajput — Personal Portfolio, Blog & AI Digital Twin

Minimal, dark/light-mode personal website built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Markdown/MDX**, and a streaming **Gemini AI Digital Twin** (`@google/genai` Interactions API using `gemini-4-hydrogen`), configured for **Google Cloud Firebase App Hosting**.

## Project Structure

```text
personal-site/
├── content/
│   ├── profile/
│   │   ├── bio.md              # Career journey, skills, education & links
│   │   ├── now.md              # Current focus & life updates (/now)
│   │   └── twin-rules.md       # AI Digital Twin persona, FAQs & guardrails
│   ├── projects/*.mdx          # Project case studies (/projects & /projects/[slug])
│   └── blog/*.mdx              # Blog & life updates (/blog & /blog/[slug])
├── src/
│   ├── app/                    # App Router pages + /api/chat streaming endpoint
│   ├── components/             # Navbar, ThemeToggle, TwinChat, Explorers, MarkdownRenderer
│   └── lib/                    # Content loader, Digital Twin context compiler, IP rate limiter
└── apphosting.yaml             # Google Cloud Firebase App Hosting config
```

## 1. Local Setup

1. **Install Node.js LTS (20 or 22)** if not already installed:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```
   *(Restart your terminal after installing so `node` and `npm` are on `PATH`.)*

2. **Install dependencies:**
   ```powershell
   cd C:\Users\drajput\Projects\personal-site
   npm install
   ```

3. **Configure your Gemini API key:**
   - Copy `.env.example` to `.env.local`
   - Get a free API key at [Google AI Studio](https://aistudio.google.com/apikey)
   - Set `GEMINI_API_KEY=...` in `.env.local`

4. **Run locally:**
   ```powershell
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## 2. Updating Content (Auto-Syncs Your AI Twin)

- Edit `content/profile/bio.md` or `content/profile/now.md` anytime.
- Add a new `.mdx` file in `content/projects/` or `content/blog/` using the existing frontmatter format.
- Both the website pages **and** `/api/chat` read directly from `content/`, so your AI Digital Twin stays automatically up to date.

## 3. Deploying to Google Cloud (Firebase App Hosting)

1. Push this folder to a GitHub repository.
2. In the [Firebase Console](https://console.firebase.google.com/), create a project and open **App Hosting** -> **Get started** -> connect your GitHub repo.
3. Store your Gemini API key securely in Google Cloud Secret Manager:
   ```powershell
   npx firebase-tools apphosting:secrets:set GEMINI_API_KEY
   ```
4. Update `NEXT_PUBLIC_SITE_URL` in `apphosting.yaml` once you buy your custom domain, then connect the domain in Firebase App Hosting (SSL/HTTPS is provisioned automatically).
5. **Recommended safeguard:** Set a `$5/month` budget alert in Google Cloud Billing.
