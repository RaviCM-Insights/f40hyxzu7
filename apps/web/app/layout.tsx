import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Personal AI Trading Academy",
  description: "Private Forex trading education platform with progressive roadmap, knowledge books, candlestick library, quantitative risk calculators, learning lab, and AI tutoring.",
  referrer: "no-referrer",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

