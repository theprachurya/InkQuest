import type { Metadata } from "next";
import { Anybody, Work_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
const fontAnybody = Anybody({
  variable: "--font-anybody",
  subsets: ["latin"],
  display: "swap",
});

const fontWorkSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin"],
  display: "swap",
});

const fontJetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL ?? "http://localhost:3000"),
  title: "InkQuest | Kinetic AI Study Planner & Flashcard Studio",
  description: "A loud, kinetic AI study planner built for the next generation of scholars. Generate adaptive schedules, spaced-repetition flashcards, interactive mind maps, and deep focus sessions.",
  openGraph: {
    title: "InkQuest | Kinetic AI Study Planner & Flashcard Studio",
    description: "Adaptive schedules, SM-2 spaced-repetition flashcards, interactive mind maps, and Pomodoro focus rituals.",
    url: "https://github.com/theprachurya/InkQuest",
    siteName: "InkQuest",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: "InkQuest Hero Banner",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "InkQuest | Kinetic AI Study Planner & Flashcard Studio",
    description: "Adaptive schedules, SM-2 spaced-repetition flashcards, interactive mind maps, and Pomodoro focus rituals.",
    images: ["/og-image.svg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontAnybody.variable} ${fontWorkSans.variable} ${fontJetBrainsMono.variable} h-full antialiased`}
    >
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col font-work-sans bg-background text-on-background">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
