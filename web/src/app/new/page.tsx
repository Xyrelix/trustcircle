"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseUnits } from "viem";
import { useAccount } from "wagmi";
import { Ring, Rolling } from "@/components/Ring";
import { TxStatus, useTx } from "@/components/Tx";
import { useCircleActions, useCircleContract, useTokenBalance } from "@/lib/circles";
import { DECIMALS, duration, money } from "@/lib/format";

const ROUNDS = [
  { label: "2 minutes", hint: "for trying it out", seconds: 120 },
  { label: "1 hour", seconds: 3600 },
  { label: "1 day", seconds: 86400 },
  { label: "1 week", seconds: 604800 },
  { label: "30 days", seconds: 2592000 },
];

function parseAmount(v: string): bigint | null {
  if (!/^\d{0,9}(\.\d{0,6})?$/.test(v) || v === "" || v === ".") return null;
  const n = parseUnits(v, DECIMALS);
  return n > 0n ? n : null;
}

export default function NewCircle() {
  const router = useRouter();
  const { address, isConnected, chainId } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { chainId: appChain, address: contract } = useCircleContract();
  const balance = useTokenBalance();
  const actions = useCircleActions();
  const tx = useTx();

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("10");
  const [size, setSize] = useState(5);
  const [round, setRound] = useState(ROUNDS[2].seconds);

  const contribution = parseAmount(amount);
  const nameBytes = new TextEncoder().encode(name.trim()).length;
  const nameOk = nameBytes > 0 && nameBytes <= 48;
  const enough = balance.data === undefined || contribution === null || balance.data >= contribution;
  const valid = nameOk && contribution !== null;
  const onChain = isConnected && chainId === appChain;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!isConnected) return openConnectModal?.();
    if (!valid || !contribution) return;
    const id = await tx.run((s) => actions.create(name.trim(), contribution, size, round, s), "Circle created. Taking you there…");
    if (id !== undefined) router.push(`/circle/${id}`);
  }

  const pot = (contribution ?? 0n) * BigInt(size);
  const slots = Array.from({ length: size }, (_, i) => (i === 0 ? { address: address ?? "0xyou", you: true, recipient: true } : {}));

  return (
    <main className="shell">
      <div className="create">
        <motion.form
          className="card form"
          onSubmit={submit}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div style={{ display: "grid", gap: 8 }}>
            <span className="eyebrow">New circle</span>
            <h2>Start a savings circle</h2>
            <p className="muted">You join as the first member and receive the first pot. Share the link so others can join.</p>
          </div>

          <div className="field">
            <label htmlFor="name">Circle name</label>
            <input id="name" className="input" placeholder="e.g. Yaba Market Ajo" value={name} maxLength={48} onChange={(e) => setName(e.target.value)} autoComplete="off" />
            {name && !nameOk && <span className="hint">Keep it under 48 characters.</span>}
          </div>

          <div className="field">
            <label htmlFor="amount">Each member pays per round</label>
            <div className="input-wrap">
              <input
                id="amount"
                className="input num"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(",", "."))}
                aria-invalid={contribution === null}
              />
              <span className="unit">tUSD8</span>
            </div>
            <span className="hint">You also lock the same amount as a deposit. It covers you if you ever miss a round, and comes back at the end.</span>
          </div>

          <div className="field">
            <label id="members-label">Members</label>
            <div className="stepper" role="group" aria-labelledby="members-label">
              <button type="button" onClick={() => setSize(Math.max(2, size - 1))} disabled={size <= 2} aria-label="Fewer members">
                −
              </button>
              <output className="num" aria-live="polite">
                {size}
              </output>
              <button type="button" onClick={() => setSize(Math.min(20, size + 1))} disabled={size >= 20} aria-label="More members">
                +
              </button>
            </div>
            <span className="hint">2 to 20 people, including you. There are as many rounds as members.</span>
          </div>

          <div className="field">
            <label id="round-label">How often everyone pays</label>
            <div className="choices" role="radiogroup" aria-labelledby="round-label">
              {ROUNDS.map((r) => (
                <button key={r.seconds} type="button" role="radio" aria-checked={round === r.seconds} className="choice" onClick={() => setRound(r.seconds)} title={r.hint}>
                  {r.label}
                </button>
              ))}
            </div>
            <span className="hint">The circle starts when it&apos;s full. Each round lasts {duration(round)}, or ends early once everyone has paid.</span>
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            <button className="btn primary wide" disabled={tx.busy || (isConnected && (!valid || !onChain || !enough || !contract))}>
              {!isConnected
                ? "Connect a wallet to start"
                : !enough
                  ? "Not enough tUSD8 for the deposit"
                  : `Create circle & lock ${contribution ? money(contribution) : "0.00"} tUSD8`}
            </button>
            <TxStatus tx={tx} />
            <p className="small muted">Creating a circle needs a little tQDAY for gas. Members who join later can do it without gas.</p>
          </div>
        </motion.form>

        <motion.aside
          className="card summary"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <Ring slots={slots} filled={0} potLabel={money(pot)} caption="pot each round" />
          <dl>
            <div>
              <dt>Everyone pays</dt>
              <dd className="num">{contribution ? money(contribution) : "—"} tUSD8</dd>
            </div>
            <div>
              <dt>Each member receives once</dt>
              <dd>
                <Rolling value={Number(pot) / 1e6} format={(n) => `${n.toFixed(2)} tUSD8`} />
              </dd>
            </div>
            <div>
              <dt>Rounds</dt>
              <dd className="num">{size}</dd>
            </div>
            <div>
              <dt>Whole circle takes</dt>
              <dd>{duration(round * size)}</dd>
            </div>
          </dl>
        </motion.aside>
      </div>
    </main>
  );
}
