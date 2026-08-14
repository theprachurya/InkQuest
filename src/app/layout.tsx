import type { Metadata } from "next";
import { Anybody, Work_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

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
  title: "Study Quest | Level Up Your Learning",
  description: "A loud, kinetic study planner built for the next generation of scholars. Track pomodoros, visualize your mind maps, and conquer your study quests.",
  openGraph: {
    title: "Study Quest | Level Up Your Learning",
    description: "A loud, kinetic study planner built for the next generation of scholars.",
    url: "https://studyquest.app",
    siteName: "Study Quest",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Study Quest Hero Banner",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Study Quest | Level Up Your Learning",
    description: "A loud, kinetic study planner built for the next generation of scholars.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fontAnybody.variable} ${fontWorkSans.variable} ${fontJetBrainsMono.variable} h-full antialiased`}
    >
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col font-work-sans bg-paper text-on-background bg-[radial-gradient(#dcd9d9_1px,transparent_1px)] bg-[size:8px_8px]">{children}</body>
    </html>
  );
}
