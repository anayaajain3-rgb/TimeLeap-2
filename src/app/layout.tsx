import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TimeLeap",
  description: "Live your life free, we'll manage your time.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&family=Cormorant+SC:wght@500;700&family=VT323&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
