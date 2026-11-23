"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useState } from "react";
import { explain } from "@/lib/errors";
import type { Step } from "@/lib/circles";

type Phase = "idle" | "busy" | "done" | "error";

const LABEL: Record<Step, string> = {
  approve: "Approve tUSD8 in your wallet",
  sign: "Confirm in your wallet",
  relay: "Submitting for you, no gas needed",
  confirm: "Confirming on Aevum",
};

/** Runs one wallet action and tracks where it is, so every button can show honest progress. */
export function useTx() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState<Step | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const run = useCallback(async <T,>(fn: (onStep: (s: Step) => void) => Promise<T>, done?: string): Promise<T | undefined> => {
    setPhase("busy");
    setMessage(null);
    setStep(null);
    try {
      const out = await fn(setStep);
      setPhase("done");
      setMessage(done ?? null);
      return out;
    } catch (e) {
      console.error(e);
      setPhase("error");
      setMessage(explain(e));
      return undefined;
    } finally {
      setStep(null);
    }
  }, []);

  return { busy: phase === "busy", phase, step, message, run, reset: () => (setPhase("idle"), setMessage(null)) };
}

/** One line under a button: what's happening now, or how it ended. */
export function TxStatus({ tx, gasless }: { tx: ReturnType<typeof useTx>; gasless?: boolean }) {
  const text =
    tx.phase === "busy"
      ? tx.step === "sign" && gasless
        ? "Sign in your wallet (free, no gas)"
        : tx.step
          ? LABEL[tx.step]
          : "Preparing…"
      : tx.message;
  return (
    <div aria-live="polite" style={{ minHeight: 0 }}>
      <AnimatePresence mode="wait" initial={false}>
        {text && (
          <motion.p
            key={text}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className={tx.phase === "error" ? "notice" : tx.phase === "done" ? "notice ok" : "small muted"}
            style={tx.phase === "busy" ? { display: "flex", alignItems: "center", gap: 8 } : undefined}
          >
            {tx.phase === "busy" && <Spinner />}
            {text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Spinner() {
  return (
    <motion.svg width={14} height={14} viewBox="0 0 24 24" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }} aria-hidden="true">
      <circle cx={12} cy={12} r={9} fill="none" stroke="currentColor" strokeOpacity={0.2} strokeWidth={3} />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
    </motion.svg>
  );
}
