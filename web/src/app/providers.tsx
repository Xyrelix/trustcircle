"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, darkTheme, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";
import { NetworkProvider, useNetwork } from "@/lib/network";
import { wagmiConfig } from "@/lib/wagmi";

const font = { body: "var(--font-geist), system-ui, sans-serif" };
const theme = {
  lightMode: lightTheme({ accentColor: "#1d5a3c", accentColorForeground: "#f5f1e8", borderRadius: "large", fontStack: "system" }),
  darkMode: darkTheme({ accentColor: "#8cc9a4", accentColorForeground: "#0f1512", borderRadius: "large", fontStack: "system" }),
};
theme.lightMode.fonts = font;
theme.darkMode.fonts = font;

/** Connect the wallet straight to the network picked in the header, not always the first one. */
function RainbowKit({ children }: { children: ReactNode }) {
  const { net } = useNetwork();
  return (
    <RainbowKitProvider initialChain={net.chain} locale="en-US" theme={theme} appInfo={{ appName: "TrustCircle" }}>
      {children}
    </RainbowKitProvider>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <NetworkProvider>
          <RainbowKit>
            <MotionConfig reducedMotion="user">{children}</MotionConfig>
          </RainbowKit>
        </NetworkProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
