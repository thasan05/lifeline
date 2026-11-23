import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LIFELINE — Personal Time Intelligence & Life Analytics Platform",
  description: "Your time. Your life. Visualized. A personal time-tracking and life analytics platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="antialiased min-h-screen bg-[var(--background)] text-[var(--foreground)] selection:bg-emerald-500/20 selection:text-emerald-300">
        {children}
      </body>
    </html>
  );
}
