import type { Metadata } from "next";
import { Crimson_Text, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navigation } from "@/components/Navigation";

const crimsonText = Crimson_Text({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Deep Work Planner",
  description: "Plan your work with intention, following Cal Newport's deep work methodology",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${crimsonText.variable} ${jetbrainsMono.variable} font-serif antialiased bg-[#faf9f6] text-[#1a1a1a]`}
      >
        {children}
        <Navigation />
      </body>
    </html>
  );
}
