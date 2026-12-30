import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ChatbotWidget } from "@/components/chatbot/ChatbotWidget";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CLAAPS Technology & Services | Practical AI & Digital Engineering",
    template: "%s | CLAAPS Technology & Services",
  },
  description:
    "CLAAPS Technology & Services builds practical AI solutions, workflow automation, data pipelines, and modern web platforms for measurable business impact.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publicDir = path.join(process.cwd(), "public");
  const hasAgentVideo = fs.existsSync(
    path.join(publicDir, "video", "agent-loop.mp4")
  );
  const hasSpeakingVideo = fs.existsSync(
    path.join(publicDir, "video", "agent-speaking.mp4")
  );
  const hasAgentPortrait = fs.existsSync(
    path.join(publicDir, "images", "agent-portrait.jpg")
  );
  const agentName = process.env.NEXT_PUBLIC_AGENT_NAME || "Sandesh";
  const liveAvatarEnabled = Boolean(
    (process.env.LIVEAVATAR_API_KEY || process.env.HEYGEN_API_KEY) &&
      (process.env.LIVEAVATAR_AVATAR_ID || process.env.HEYGEN_AVATAR_ID)
  );

  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <ChatbotWidget
          agentName={agentName}
          hasAgentVideo={hasAgentVideo}
          hasSpeakingVideo={hasSpeakingVideo}
          hasAgentPortrait={hasAgentPortrait}
          liveAvatarEnabled={liveAvatarEnabled}
        />
      </body>
    </html>
  );
}
