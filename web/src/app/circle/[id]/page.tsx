"use client";

import { addressUrl } from "@aevum-kit/aevum";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAccount, useBlock } from "wagmi";
import { StatusPill } from "@/components/CircleCard";
import { Ring, Rolling, type Slot } from "@/components/Ring";
import { TxStatus, useTx } from "@/components/Tx";
import { useCircle, useCircleActions, useCircleContract, useRelay, useTokenBalance, type CircleView, type MemberView } from "@/lib/circles";
import { avatar, cadence, money, short } from "@/lib/format";

/**
 * "Now" on the chain's clock, ticking every second. Deadlines are block timestamps, and a
 * visitor's computer clock can be minutes off, so we correct it by the latest block's time.
 */
function useNow() {
  const { chainId } = useCircleContract();
  const block = useBlock({ chainId, query: { refetchInterval: 15_000 } });
  const offset = block.data ? Number(block.data.timestamp) - Math.floor(block.dataUpdatedAt / 1000) : 0;
  const [local, setLocal] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = setInterval(() => setLocal(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  return local + offset;
}

function Countdown({ to, now }: { to: number; now: number }) {
  const left = Math.max(0, to - now);
  const d = Math.floor(left / 86400);
  const h = Math.floor((left % 86400) / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;
  const parts: [number, string][] = d > 0 ? [[d, "d"], [h, "h"], [m, "m"]] : [[h, "h"], [m, "m"], [s, "s"]];
  return (
    <div className="countdown num" aria-label={`${left} seconds left`}>
      {parts.map(([v, u]) => (
        <span key={u}>
          {String(v).padStart(2, "0")}
          <small>{u}</small>
        </span>
      ))}
    </div>
  );
}

function Who({ address, you }: { address: string; you?: boolean }) {
  return (
    <span className="who">
      <span className="avatar" style={{ background: avatar(address) }} aria-hidden="true" />
      <a className="num" href={addressUrl(address)} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
        {short(address)}
      </a>
      {you && <span className="tag you">you</span>}
    </span>
  );
}

function GaslessToggle({ on, set }: { on: boolean; set: (v: boolean) => void }) {
  return (
    <div className="toggle">
      <span>
        <strong>Gasless</strong>
        <span className="muted"> · just sign, we cover the fee</span>
      </span>
      <button type="button" role="switch" aria-checked={on} aria-label="Pay without gas" className="switch" onClick={() => set(!on)} />
    </div>
  );
}

function Actions({ c, members, now }: { c: CircleView; members: MemberView[]; now: number }) {
  const { address, isConnected, chainId } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { chainId: appChain } = useCircleContract();
  const relay = useRelay();
  const actions = useCircleActions();
  const balance = useTokenBalance();
  const tx = useTx();
  const [gasless, setGasless] = useState(true);
  const [copied, setCopied] = useState(false);

  const canGasless = relay.data?.enabled ?? false;
  const useGasless = canGasless && gasless;
  const me = members.find((m) => m.address.toLowerCase() === address?.toLowerCase());
  const recipient = c.status === "running" ? c.members[c.round] : undefined;
  const allPaid = members.length > 0 && members.every((m) => m.paid);
  const canSettle = c.status === "running" && (allPaid || now > c.deadline);
  const enough = balance.data === undefined || balance.data >= c.contribution;
  const amount = money(c.contribution);

  function copyInvite() {
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  // Round info is public; only the buttons need a wallet on the right network.
  const gate = !isConnected ? (
    <button className="btn primary wide" onClick={openConnectModal}>
      Connect wallet
    </button>
  ) : chainId !== appChain ? (
    <p className="notice">Switch your wallet to the network TrustCircle runs on to continue.</p>
  ) : null;

  return (
    <>
      {c.status === "filling" && !me && (
        <>
          <h3>Join this circle</h3>
          <p className="muted">
            You lock <strong className="num">{amount}</strong> tUSD8 as a deposit. You&apos;ll be number {c.members.length + 1} in line for the pot, and
            the deposit comes back when the circle ends.
          </p>
          {gate ?? (
            <>
              {canGasless && <GaslessToggle on={gasless} set={setGasless} />}
              <button className="btn primary wide" disabled={tx.busy || !enough} onClick={() => tx.run((s) => actions.join(c.id, c.contribution, useGasless, s), "You're in.")}>
                {enough ? `Join & lock ${amount} tUSD8` : "Not enough tUSD8"}
              </button>
            </>
          )}
        </>
      )}

      {c.status === "filling" && me && (
        <>
          <h3>You&apos;re in</h3>
          <p className="muted">
            Waiting for {c.size - c.members.length} more {c.size - c.members.length === 1 ? "person" : "people"}. The first round starts the moment the
            circle is full.
          </p>
          <button className="btn primary wide" onClick={copyInvite}>
            {copied ? "Link copied ✓" : "Copy invite link"}
          </button>
          <button className="btn quiet" disabled={tx.busy} onClick={() => tx.run((s) => actions.leave(c.id, s), "You left. Your deposit is ready to withdraw.")}>
            Leave and get my deposit back
          </button>
        </>
      )}

      {c.status === "running" && (
        <>
          <div>
            {now > c.deadline ? (
              <>
                <p className="small muted">Round {c.round + 1}</p>
                <p className="countdown">Time&apos;s up</p>
              </>
            ) : (
              <>
                <p className="small muted">Round {c.round + 1} ends in</p>
                <Countdown to={c.deadline} now={now} />
              </>
            )}
          </div>
          <p>
            This round&apos;s pot goes to{" "}
            {recipient && recipient.toLowerCase() === address?.toLowerCase() ? <strong>you</strong> : <span className="num">{short(recipient ?? "")}</span>}.
          </p>
          {me && !me.paid && (
            <>
              {canGasless && <GaslessToggle on={gasless} set={setGasless} />}
              <button
                className="btn primary wide"
                disabled={tx.busy || !enough}
                onClick={() => tx.run((s) => actions.contribute(c.id, c.contribution, useGasless, s), "Paid. Thank you!")}
              >
                {enough ? `Pay ${amount} tUSD8` : "Not enough tUSD8"}
              </button>
            </>
          )}
          {me?.paid && <p className="notice ok">You&apos;ve paid this round ✓</p>}
          {gate ?? (
            <button
              className={canSettle ? "btn accent wide" : "btn ghost wide"}
              disabled={!canSettle || tx.busy}
              onClick={() => tx.run((s) => actions.settle(c.id, s), "Pot paid out. Next round has started.")}
            >
              {canSettle ? "Pay out this round" : "Pay-out opens when everyone has paid"}
            </button>
          )}
          {!canSettle && <p className="small muted">…or when the timer runs out. Missed payments are covered by deposits.</p>}
          {canSettle && <p className="small muted">Anyone can trigger the pay-out. The money can only go to this round&apos;s receiver.</p>}
        </>
      )}

      {c.status === "finished" && (
        <>
          <h3>Circle complete</h3>
          <p className="muted">Every member has received the pot, and the deposits are back with their owners. Use Withdraw at the top to collect yours.</p>
          <Link href="/new" className="btn primary wide">
            Start another circle
          </Link>
        </>
      )}

      <TxStatus tx={tx} gasless={useGasless} />
    </>
  );
}

export default function CirclePage() {
  const params = useParams<{ id: string }>();
  const id = /^\d+$/.test(params.id ?? "") ? BigInt(params.id) : undefined;
  const { circle: c, members, isLoading, notFound } = useCircle(id);
  const { address } = useAccount();
  const now = useNow();

  if (id === undefined || notFound)
    return (
      <main className="shell">
        <div className="card empty" style={{ marginTop: 48 }}>
          <h3>Circle not found</h3>
          <Link href="/" className="btn primary">
            See all circles
          </Link>
        </div>
      </main>
    );
  if (isLoading || !c)
    return (
      <main className="shell" aria-busy="true">
        <div className="circle-head">
          <div className="card" style={{ height: 48, width: 280, opacity: 0.5 }} />
        </div>
      </main>
    );

  const me = address?.toLowerCase();
  const paidCount = members.filter((m) => m.paid).length;
  const pot = c.contribution * BigInt(c.size);
  const slots: Slot[] = Array.from({ length: c.size }, (_, i) => {
    const m = members[i];
    return {
      address: c.members[i],
      paid: c.status === "running" && m?.paid,
      recipient: c.status === "running" && i === c.round,
      received: c.status === "finished" || i < c.round,
      you: c.members[i]?.toLowerCase() === me,
    };
  });
  const filled = c.status === "filling" ? c.members.length / c.size : c.status === "running" ? paidCount / c.size : 1;
  const potValue = c.status === "running" ? Number(c.contribution * BigInt(paidCount)) / 1e6 : Number(pot) / 1e6;

  return (
    <main className="shell">
      <motion.div className="circle-head" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        <div className="row">
          <h1 style={{ fontSize: "clamp(32px, 4.4vw, 48px)" }}>{c.name || `Circle #${c.id}`}</h1>
          <StatusPill c={c} />
        </div>
        <div className="facts">
          <span>
            Each pays
            <strong className="num">{money(c.contribution)}</strong>
          </span>
          <span>
            Pot each round
            <strong className="num">{money(pot)}</strong>
          </span>
          <span>
            Rounds
            <strong>{cadence(c.roundDuration)}</strong>
          </span>
          <span>
            Members
            <strong className="num">
              {c.members.length}/{c.size}
            </strong>
          </span>
        </div>
      </motion.div>

      <div className="circle-layout">
        <div style={{ display: "grid", gap: 20 }}>
          <motion.div className="card ring-card" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
            <Ring
              slots={slots}
              filled={filled}
              potLabel={c.status === "filling" ? `${c.members.length}/${c.size}` : potValue.toFixed(2)}
              caption={c.status === "filling" ? "joined" : c.status === "running" ? `of ${money(pot)} collected` : "all paid out"}
            />
            {c.status === "running" && (
              <p className="small muted">
                <Rolling value={paidCount} format={(n) => Math.round(n).toString()} /> of {c.size} paid this round
              </p>
            )}
          </motion.div>

          {c.status !== "filling" && (
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ marginBottom: 12 }}>Turns</h3>
              <ol className="timeline">
                {c.members.map((m, i) => {
                  const done = c.status === "finished" || i < c.round;
                  const now_ = c.status === "running" && i === c.round;
                  return (
                    <li key={m} className={done ? "done" : now_ ? "now" : ""}>
                      <span className="muted">Round {i + 1}</span>
                      <Who address={m} you={m.toLowerCase() === me} />
                      <span className="small">{done ? "Paid out ✓" : now_ ? "Now" : "Upcoming"}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          <div className="card" style={{ padding: "20px 8px 8px", overflowX: "auto" }}>
            <h3 style={{ margin: "0 12px 12px" }}>Members</h3>
            <table className="members">
              <thead>
                <tr>
                  <th>Turn</th>
                  <th>Member</th>
                  {c.status === "running" && <th>This round</th>}
                  <th>Deposit</th>
                  <th>Missed</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {members.map((m, i) => (
                    <motion.tr
                      key={m.address}
                      className={c.status === "running" && i === c.round ? "recipient" : ""}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <td className="num">{i + 1}</td>
                      <td>
                        <Who address={m.address} you={m.address.toLowerCase() === me} />
                      </td>
                      {c.status === "running" && <td className={m.paid ? "status-paid" : "status-due"}>{m.paid ? "Paid" : "Due"}</td>}
                      <td className="num">{money(m.deposit)}</td>
                      <td className="num">{m.missed}</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>

        <motion.aside className="card panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.5 }}>
          <Actions c={c} members={members} now={now} />
        </motion.aside>
      </div>
    </main>
  );
}
