import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans, DM_Serif_Display } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/shell/providers";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const dmserif = DM_Serif_Display({ variable: "--font-dmserif", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Dayform — your life, in one place",
  description: "A personal operating system for tasks, schedule, wellness, fitness, money, notes and habits.",
};
export const viewport: Viewport = { themeColor: "#F5F3ED", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} ${dmserif.variable} h-full`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
