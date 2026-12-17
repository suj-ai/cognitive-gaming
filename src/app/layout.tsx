import type { Metadata, Viewport } from "next";

import { assets } from "@/brand/assets";
import { tokens } from "@/brand/tokens";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Cogni Space School | UR Health", template: "%s | UR Health" },
  description: "Cognitive training games for students in Grades 6 to 12, inside a 3D school.",
  icons: { icon: assets.symbol },
};

export const viewport: Viewport = { themeColor: tokens["violet-400"] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
