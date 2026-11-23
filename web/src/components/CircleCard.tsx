"use client";

import { motion } from "motion/react";
import Link from "next/link";
import type { CircleView } from "@/lib/circles";
import { cadence, money } from "@/lib/format";

export function StatusPill({ c }: { c: CircleView }) {
  if (c.status === "filling")
    return (
      <span className="pill filling">
        <span className="dot" />
        Open · {c.members.length}/{c.size}
      </span>
    );
  if (c.status === "running")
    return (
      <span className="pill running">
        <span className="dot" />
        Round {c.round + 1} of {c.size}
      </span>
    );
  return <span className="pill">Completed</span>;
}

export function CircleCard({ c, index }: { c: CircleView; index: number }) {
  const pot = c.contribution * BigInt(c.size);
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.05, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3 }}
    >
      <Link href={`/circle/${c.id}`} className="card circle-card">
        <div className="top">
          <h3>{c.name || `Circle #${c.id}`}</h3>
          <StatusPill c={c} />
        </div>
        <div className="slots" aria-hidden="true">
          {Array.from({ length: c.size }, (_, i) => {
            const cls =
              c.status === "filling" ? (i < c.members.length ? "on" : "") : c.status === "finished" || i < c.round ? "on" : i === c.round ? "now" : "";
            return <span key={i} className={cls} />;
          })}
        </div>
        <div className="meta">
          <span>
            <span className="num">{money(c.contribution)}</span> tUSD8 {cadence(c.roundDuration)}
          </span>
          <span>
            Pot <span className="num">{money(pot)}</span>
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
