import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Royal Treats | Treats for Every Celebration",
    template: "%s · Royal Treats",
  },
  description: "Thoughtful party treats, beautifully planned. Royal Treats quotation and billing workspace.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
