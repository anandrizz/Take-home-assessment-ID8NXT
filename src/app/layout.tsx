import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-inter",
});

// Set the saved preference before the first paint, including on a hard refresh.
const restoreTheme = `try {
  if (localStorage.getItem("opspulse-theme") === "dark") document.documentElement.dataset.theme = "dark";
} catch {}`;

export const metadata: Metadata = {
  title: "OpsPulse — Service Reliability & Usage Operations",
  description:
    "Monitor service usage, reliability, latency, and operational health across production services.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreTheme }} />
      </head>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
