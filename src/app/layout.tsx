import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { AnimatedCursor } from "@/components/reactbits/animated-cursor";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nastaliq",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Buraq Academy — ETEA Teaching-Job CBT Preparation",
  description:
    "Independent ETEA teaching-job preparation platform with timed computer-based tests, Urdu & Arabic RTL support, and structured exam analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="royal"
      className={`${inter.variable} ${jakarta.variable} ${nastaliq.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">
        <ThemeProvider>
          <AnimatedCursor />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
