import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { ChatbotWidget } from "@/components/ChatbotWidget";

import { ActiveOrderWatcher } from "@/components/ActiveOrderWatcher";

const fontSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Villa Dog | Sabor Urbano, Calidad Gourmet",
  description: "Restaurante de comida rápida gourmet especializado en Hot Dogs y Hamburguesas de alta calidad en Colombia.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${fontSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <ActiveOrderWatcher />
        {children}
        <ChatbotWidget />
        <Toaster />
      </body>
    </html>
  );
}
