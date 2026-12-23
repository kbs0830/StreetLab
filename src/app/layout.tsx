import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StreetLab · 台灣人本街道斷面實驗室",
  description:
    "互動式台灣街道路權分配與人本交通試算：每小時運人量（PPHPD）、行人服務水準與台灣／日本／荷蘭街道對照。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body className="min-h-svh antialiased">{children}</body>
    </html>
  );
}
