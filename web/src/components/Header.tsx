"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccount } from "wagmi";
import { useCircleActions, useOwed } from "@/lib/circles";
import { networks } from "@/lib/env";
import { money } from "@/lib/format";
import { useNetwork } from "@/lib/network";
import { Spinner, useTx } from "./Tx";

const links = [
  { href: "/", label: "Circles" },
  { href: "/new", label: "Start a circle" },
];

export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx={16} cy={16} r={12} fill="none" stroke="var(--green)" strokeWidth={2.5} strokeDasharray="5 3.2" />
      <circle cx={16} cy={16} r={5} fill="var(--accent)" />
    </svg>
  );
}

/** Shows up as soon as the wallet has money to collect: payouts, refunds, repaid debts. */
function WithdrawPill() {
  const owed = useOwed();
  const actions = useCircleActions();
  const tx = useTx();
  const amount = owed.data ?? 0n;
  return (
    <AnimatePresence>
      {amount > 0n && (
        <motion.button
          type="button"
          className="btn accent small"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          disabled={tx.busy}
          title={tx.phase === "error" ? (tx.message ?? undefined) : "Send everything you're owed to your wallet"}
          onClick={() => tx.run((s) => actions.withdraw(s))}
        >
          {tx.busy ? <Spinner /> : null}
          Withdraw <span className="num">{money(amount)}</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function Header() {
  const pathname = usePathname();
  const { isConnected, chainId } = useAccount();
  const { net, select, switchingTo, switchError } = useNetwork();
  const wrongNetwork = isConnected && chainId !== net.chain.id && !switchingTo;

  return (
    <>
      <header className="topbar">
        <div className="shell">
          <Link href="/" className="brand">
            <Mark />
            TrustCircle
          </Link>
          <nav className="nav" aria-label="Main">
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="topbar-end">
            {isConnected && !wrongNetwork && <WithdrawPill />}
            {networks.length > 1 && (
              <div className="net-switch" role="radiogroup" aria-label="Network">
                {networks.map((n) => (
                  <button
                    key={n.key}
                    type="button"
                    role="radio"
                    aria-checked={n.key === net.key}
                    disabled={Boolean(switchingTo)}
                    title={`${n.chain.name} · chain ${n.chain.id}`}
                    onClick={() => select(n.key)}
                  >
                    {n.label}
                  </button>
                ))}
              </div>
            )}
            <ConnectButton chainStatus="none" showBalance={false} accountStatus="address" label="Connect" />
          </div>
        </div>
      </header>
      {switchingTo && (
        <div className="banner" role="status">
          <div className="shell">
            <span>
              Confirm the switch to <strong>{switchingTo.chain.name}</strong> in your wallet.
            </span>
          </div>
        </div>
      )}
      {switchError && !switchingTo && (
        <div className="banner" role="alert">
          <div className="shell">
            <span>{switchError}</span>
          </div>
        </div>
      )}
      {wrongNetwork && (
        <div className="banner" role="alert">
          <div className="shell">
            <span>
              Your wallet is on another network. TrustCircle runs on <strong>{net.chain.name}</strong>.
            </span>
            <button type="button" className="btn primary small" onClick={() => select(net.key)}>
              Switch network
            </button>
          </div>
        </div>
      )}
    </>
  );
}
