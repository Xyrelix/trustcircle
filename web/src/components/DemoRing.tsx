"use client";

import { useEffect, useState } from "react";
import { Ring, type Slot } from "./Ring";

// Fixed sample addresses: only used for their avatar colors.
const DEMO = [
  "0x7a3f9c1e2b4d", "0x1c8e5a0b9f37", "0x4be2d7c61a90", "0x93f0a1b8e2c5", "0x2d6c8e4f0a1b", "0xe51a7b3c9d20",
];

/** The hero animation: members pay in one by one, the pot fills, the turn moves on. Loops forever. */
export function DemoRing() {
  const [round, setRound] = useState(0);
  const [paid, setPaid] = useState(0);

  useEffect(() => {
    const t = setTimeout(
      () => {
        if (paid < DEMO.length) setPaid(paid + 1);
        else {
          setPaid(0);
          setRound((round + 1) % DEMO.length);
        }
      },
      paid === DEMO.length ? 1600 : 650,
    );
    return () => clearTimeout(t);
  }, [paid, round]);

  // Pay in a different order than the slots, so it looks like real people.
  const order = [2, 0, 5, 3, 1, 4];
  const paidSet = new Set(order.slice(0, paid));
  const slots: Slot[] = DEMO.map((address, i) => ({
    address,
    paid: paidSet.has(i),
    recipient: i === round,
    received: i < round,
  }));

  return <Ring slots={slots} filled={paid / DEMO.length} potLabel={`${paid * 50}`} caption={paid === DEMO.length ? "paid out ✓" : "of 300 collected"} />;
}
