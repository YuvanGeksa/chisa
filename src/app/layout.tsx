import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Chisa AI Companion", description: "Teman ngobrol bersama Chisa" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-dvh antialiased">
        {children}
      </body>
    </html>
  );
}
