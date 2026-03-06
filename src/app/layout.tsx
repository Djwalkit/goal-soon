import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Goal Soon",
  description: "Live draw match intensity and goal probability.",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
