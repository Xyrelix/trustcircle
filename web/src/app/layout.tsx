import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { Providers } from "./providers";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["opsz"], variable: "--font-fraunces", display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "TrustCircle — save together, nobody holds the pot", template: "%s · TrustCircle" },
  description: "Rotating savings circles (ajo, esusu) in stablecoins. The contract holds the pot, enforces the turns and covers missed payments.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f1e8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1512" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${geist.variable} ${geistMono.variable}`}>
      <body>
        <Providers>
          <Header />
          {children}
          <footer className="foot">
            <div className="shell">
              <span>TrustCircle · running on QDay Aevum testnet with test tUSD8. No real money.</span>
              <span>Based on Aevum Starter Kit (MIT, PQA Labs)</span>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
