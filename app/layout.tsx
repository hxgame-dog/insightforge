import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Sonner } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "InsightForge - 自动化调研平台",
  description: "AI 驱动的自动化调研 SaaS 平台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>
        {children}
        <Sonner />
      </body>
    </html>
  );
}
