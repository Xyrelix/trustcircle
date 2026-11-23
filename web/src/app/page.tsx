"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { CircleCard } from "@/components/CircleCard";
import { DemoRing } from "@/components/DemoRing";
import { useCircleContract, useCircleList } from "@/lib/circles";

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
});

const inView = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
};

const STEPS = [
  { title: "Start or join a circle", body: "Pick an amount, how many people, and how often you pay. Each member locks one payment as a deposit." },
  { title: "Everyone pays each round", body: "One member takes the whole pot each round, in the order they joined. Pay from your wallet, or just sign and pay no gas." },
  { title: "Everyone gets a turn", body: "When the last member has been paid, every deposit comes back. No collector, no chasing anyone for money." },
];

const RULES = [
  { title: "Nobody can run off with the pot", body: "The money sits in a public contract, not with a person. It can only go to the member whose turn it is." },
  { title: "A missed payment doesn't hurt the receiver", body: "If someone misses a round, their deposit covers it, so that round's receiver still gets the full amount." },
  { title: "Defaulters repay from their own turn", body: "If someone keeps missing payments, what they owe comes out of their own payout and goes to the people they shorted." },
  { title: "You can always collect", body: "Payouts and refunds wait for you until you withdraw them. One broken account can't freeze the circle." },
];

export default function Home() {
  const { circles, isLoading, configured } = useCircleList();
  const { net } = useCircleContract();

  return (
    <main>
      <section className="shell hero">
        <div className="hero-copy">
          <motion.span className="eyebrow" {...rise()}>
            Ajo · Esusu · Tontine, on-chain
          </motion.span>
          <motion.h1 {...rise(0.05)}>
            Save together.
            <br />
            Nobody holds the pot.
          </motion.h1>
          <motion.p className="lede" {...rise(0.12)}>
            A savings circle where everyone chips in every round and takes turns receiving the full pot. The contract keeps the money, enforces the
            order and covers missed payments, so you don&apos;t have to trust a collector.
          </motion.p>
          <motion.div className="hero-cta" {...rise(0.2)}>
            <Link href="/new" className="btn primary">
              Start a circle
            </Link>
            <a href="#circles" className="btn ghost">
              Browse open circles
            </a>
          </motion.div>
        </div>
        <motion.div className="hero-art" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
          <DemoRing />
        </motion.div>
      </section>

      <section className="shell section" id="how">
        <motion.div className="section-head" {...inView}>
          <h2>How it works</h2>
        </motion.div>
        <div className="steps">
          {STEPS.map((s, i) => (
            <motion.div key={s.title} className="card step" {...inView} transition={{ ...inView.transition, delay: i * 0.08 }}>
              <span className="step-n">{i + 1}</span>
              <h3>{s.title}</h3>
              <p className="muted">{s.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="shell section" id="circles">
        <motion.div className="section-head" {...inView}>
          <div>
            <h2>Circles</h2>
            <p className="muted">Live from the contract on {net.chain.name}.</p>
          </div>
          <Link href="/new" className="btn ghost small">
            Start a circle
          </Link>
        </motion.div>
        {!configured ? (
          <div className="card empty">
            <h3>TrustCircle isn&apos;t deployed on this network yet</h3>
            <p className="muted">Set NEXT_PUBLIC_CIRCLE_{net.key.toUpperCase()} to the deployed contract address.</p>
          </div>
        ) : isLoading ? (
          <div className="grid" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card circle-card" style={{ height: 150, opacity: 0.5 }} />
            ))}
          </div>
        ) : circles.length === 0 ? (
          <div className="card empty">
            <h3>No circles yet</h3>
            <p className="muted">Be the first. It takes a minute.</p>
            <Link href="/new" className="btn primary">
              Start a circle
            </Link>
          </div>
        ) : (
          <div className="grid">
            {circles.map((c, i) => (
              <CircleCard key={c.id.toString()} c={c} index={i} />
            ))}
          </div>
        )}
      </section>

      <section className="shell section">
        <motion.div className="section-head" {...inView}>
          <div>
            <h2>Why you can trust it</h2>
            <p className="muted">The rules are code, and everyone can read them.</p>
          </div>
        </motion.div>
        <motion.div className="rules" {...inView}>
          {RULES.map((r) => (
            <div key={r.title} className="rule">
              <h3>{r.title}</h3>
              <p className="muted">{r.body}</p>
            </div>
          ))}
        </motion.div>
      </section>
    </main>
  );
}
