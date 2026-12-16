import type { Metadata } from "next";
import {
  Unbounded,
  Plus_Jakarta_Sans,
  Noto_Sans_Georgian,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ConciergeDrawer } from "@/components/ui/ConciergeDrawer";
import { ApartmentFinderDrawer } from "@/components/ui/ApartmentFinderDrawer";
import { AIAdvisorDrawer } from "@/components/ui/AIAdvisorDrawer";

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-unbounded",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const georgian = Noto_Sans_Georgian({
  subsets: ["georgian", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-georgian",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NEW GROUP • Tbilisi Luxury Real Estate & Interactive 3D Architecture",
  description:
    "Explore 16 active and completed residential developments by LLC New Group across Tbilisi in real-time interactive 3D — towers, exploded floor plates, and cutaway apartments.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${unbounded.variable} ${jakarta.variable} ${georgian.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-[#080C12] text-[#F4F6F9] antialiased selection:bg-[#D9B682] selection:text-[#080C12]">
        <SmoothScroll>
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <Footer />
          <ConciergeDrawer />
          <ApartmentFinderDrawer />
          <AIAdvisorDrawer />
        </SmoothScroll>
      </body>
    </html>
  );
}
