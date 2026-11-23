"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect } from "react";
import { avatar } from "@/lib/format";

export interface Slot {
  /** Empty while the circle is still filling up. */
  address?: string;
  paid?: boolean;
  /** Has already taken a pot in an earlier round. */
  received?: boolean;
  recipient?: boolean;
  you?: boolean;
}

const SIZE = 400;
const C = SIZE / 2;
const R = 150;
const POT_R = 70;

/**
 * Members around the pot. Paid members send a line into the centre, the pot's arc fills with
 * what has been collected, and the member whose turn it is gets the accent ring.
 */
export function Ring({ slots, filled, potLabel, caption }: { slots: Slot[]; filled: number; potLabel: string; caption: string }) {
  const n = Math.max(slots.length, 1);
  const pos = (i: number) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return { x: C + Math.cos(a) * R, y: C + Math.sin(a) * R };
  };
  const nodeR = n > 12 ? 13 : n > 8 ? 17 : 22;

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="ring" role="img" aria-label={`${caption}: ${potLabel}`}>
      <circle cx={C} cy={C} r={R} fill="none" stroke="var(--line)" strokeWidth={1} strokeDasharray="2 6" />

      {slots.map((s, i) => {
        if (!s.paid) return null;
        const p = pos(i);
        return (
          <motion.line
            key={`flow-${i}`}
            x1={p.x}
            y1={p.y}
            x2={C}
            y2={C}
            stroke="var(--green)"
            strokeWidth={1.5}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.55 }}
            transition={{ pathLength: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.3 } }}
          />
        );
      })}

      {/* the pot */}
      <circle cx={C} cy={C} r={POT_R} fill="var(--card)" stroke="var(--line)" />
      <motion.circle
        cx={C}
        cy={C}
        r={POT_R}
        fill="none"
        stroke="var(--green)"
        strokeWidth={6}
        strokeLinecap="round"
        transform={`rotate(-90 ${C} ${C})`}
        initial={false}
        animate={{ pathLength: Math.min(Math.max(filled, 0), 1) }}
        transition={{ type: "spring", stiffness: 70, damping: 18 }}
      />
      <text x={C} y={C + 2} textAnchor="middle" className="num" fontSize={28} fontWeight={600} fill="var(--ink)">
        {potLabel}
      </text>
      <text x={C} y={C + 24} textAnchor="middle" fontSize={12} fill="var(--muted)">
        {caption}
      </text>

      {slots.map((s, i) => {
        const p = pos(i);
        return (
          <motion.g
            key={`node-${i}`}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.04, type: "spring", stiffness: 260, damping: 22 }}
            style={{ transformOrigin: `${p.x}px ${p.y}px` }}
          >
            {s.recipient && (
              <motion.circle
                cx={p.x}
                cy={p.y}
                r={nodeR + 7}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={2}
                style={{ transformOrigin: `${p.x}px ${p.y}px` }}
                animate={{ scale: [1, 1.12, 1], opacity: [1, 0.5, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
            <circle
              cx={p.x}
              cy={p.y}
              r={nodeR}
              fill={s.address ? avatar(s.address) : "var(--paper)"}
              stroke={s.address ? (s.paid ? "var(--green)" : "var(--card)") : "var(--line-strong)"}
              strokeWidth={s.address ? 3 : 1.5}
              strokeDasharray={s.address ? undefined : "3 4"}
              opacity={s.received && !s.recipient ? 0.55 : 1}
            />
            {s.paid && (
              <motion.path
                d={`M ${p.x - 6} ${p.y} l 4 4 l 8 -9`}
                fill="none"
                stroke="#fff"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.35, delay: 0.15 }}
              />
            )}
            {s.you && (
              <text x={p.x} y={p.y + nodeR + 16} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--green)">
                you
              </text>
            )}
          </motion.g>
        );
      })}
    </svg>
  );
}

/** A number that rolls to its new value instead of jumping. */
export function Rolling({ value, format }: { value: number; format: (n: number) => string }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, format);
  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.8, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [mv, value]);
  return <motion.span className="num">{text}</motion.span>;
}
