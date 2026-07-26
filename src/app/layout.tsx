import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0F0F23",
};

export const metadata: Metadata = {
  title: "GamifyGate - AI-Powered Game Generation Platform",
  description: "Generate unique 2D and 3D games instantly with AI. Built for the AI Builders Challenge with IBM Bob - Reimagine Creative Industries with AI.",
  keywords: ["GamifyGate", "AI", "Game Generation", "IBM Bob", "IBM SkillsBuild", "Hackathon", "Procedural Generation", "2D Games", "3D Games"],
  authors: [{ name: "GamifyGate Team" }],
  icons: {
    icon: "/logo.svg",
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
  openGraph: {
    title: "GamifyGate - AI-Powered Game Generation",
    description: "Generate unique 2D and 3D games instantly with AI",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
