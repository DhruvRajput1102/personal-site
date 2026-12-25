import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { VisitorCheckIn } from "@/components/VisitorCheckIn";
import { getBio } from "@/lib/content";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://dhruvrajput.dev";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Dhruv Rajput — Portfolio, Blog & AI Digital Twin",
    template: "%s | Dhruv Rajput",
  },
  description:
    "Billing & Data Specialist based in Toronto. Portfolio, career journey, BI & systems projects, life updates, and an interactive Gemini-powered AI Digital Twin.",
  authors: [{ name: "Dhruv Rajput", url: siteUrl }],
  creator: "Dhruv Rajput",
  publisher: "Dhruv Rajput",
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Dhruv Rajput",
    title: "Dhruv Rajput — Portfolio, Blog & AI Digital Twin",
    description:
      "Billing & Data Specialist based in Toronto. Portfolio, career journey, BI & systems projects, life updates, and an interactive Gemini-powered AI Digital Twin.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Dhruv Rajput — Portfolio, Blog & AI Digital Twin",
    description:
      "Billing & Data Specialist based in Toronto. Portfolio, career journey, BI & systems projects, life updates, and an interactive Gemini-powered AI Digital Twin.",
  },
  other: {
    "article:author": "Dhruv Rajput",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const bio = getBio();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans">
        <ThemeProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="w-full flex-1">{children}</main>
            <Footer
              name={bio.meta.name}
              email={bio.meta.email}
              linkedin={bio.meta.linkedin}
              github={bio.meta.github}
            />
          </div>
          <VisitorCheckIn />
        </ThemeProvider>
      </body>
    </html>
  );
}
