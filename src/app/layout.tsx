import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { getBio } from "@/lib/content";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Dhruv Rajput — Portfolio, Blog & AI Digital Twin",
    template: "%s | Dhruv Rajput",
  },
  description:
    "Billing & Data Specialist based in Toronto. Portfolio, career journey, BI & systems projects, life updates, and an interactive Gemini-powered AI Digital Twin.",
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
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans">
        <ThemeProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="mx-auto w-full max-w-4xl flex-1 px-5 pt-10 sm:px-6 sm:pt-14">
              {children}
            </main>
            <Footer
              name={bio.meta.name}
              email={bio.meta.email}
              linkedin={bio.meta.linkedin}
            />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
