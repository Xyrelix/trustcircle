"use client";

import { authorizationWindow, erc20Abi, receiveTypedData, TUSD8_ADDRESS, trustCircleAbi } from "@aevum-kit/aevum";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import type { Address, Hash } from "viem";
import { useAccount, useConfig, useReadContract, useReadContracts } from "wagmi";
import { readContract, signTypedData, simulateContract, waitForTransactionReceipt, writeContract } from "wagmi/actions";
import { useNetwork } from "./network";

export type Status = "filling" | "running" | "finished";

export interface CircleView {
  id: bigint;
  name: string;
  creator: Address;
  contribution: bigint;
  roundDuration: number;
  size: number;
  round: number;
  /** Unix seconds; 0 while filling. */
  deadline: number;
  status: Status;
  members: readonly Address[];
}

export interface MemberView {
  address: Address;
  paid: boolean;
  deposit: bigint;
  missed: number;
}

const POLL_MS = 4_000;
const LIST_LIMIT = 60n;

type RawCircle = {
  creator: Address;
  contribution: bigint;
  roundDuration: number;
  size: number;
  round: number;
  deadline: bigint;
  finished: boolean;
};

function toView(id: bigint, raw: RawCircle, name: string, members: readonly Address[]): CircleView {
  return {
    id,
    name,
    creator: raw.creator,
    contribution: raw.contribution,
    roundDuration: raw.roundDuration,
    size: raw.size,
    round: raw.round,
    deadline: Number(raw.deadline),
    status: raw.finished ? "finished" : raw.deadline === 0n ? "filling" : "running",
    members,
  };
}

/** The TrustCircle contract and chain the app is on. */
export function useCircleContract() {
  const { net } = useNetwork();
  return { address: net.circle, chainId: net.chain.id, net };
}

/** Newest circles first, read straight from the contract (no event scan needed). */
export function useCircleList() {
  const { address, chainId } = useCircleContract();
  const count = useReadContract({
    address,
    abi: trustCircleAbi,
    functionName: "circleCount",
    chainId,
    query: { enabled: Boolean(address), refetchInterval: POLL_MS },
  });
  const n = count.data ?? 0n;
  const ids: bigint[] = [];
  for (let i = n; i > 0n && i > n - LIST_LIMIT; i--) ids.push(i);

  const reads = useReadContracts({
    contracts: ids.flatMap((id) => [
      { address, abi: trustCircleAbi, functionName: "circleOf", args: [id], chainId },
      { address, abi: trustCircleAbi, functionName: "nameOf", args: [id], chainId },
      { address, abi: trustCircleAbi, functionName: "membersOf", args: [id], chainId },
    ]),
    query: { enabled: Boolean(address) && ids.length > 0, refetchInterval: POLL_MS },
  });

  const circles: CircleView[] = [];
  ids.forEach((id, i) => {
    const raw = reads.data?.[i * 3]?.result as RawCircle | undefined;
    const name = reads.data?.[i * 3 + 1]?.result as string | undefined;
    const members = reads.data?.[i * 3 + 2]?.result as readonly Address[] | undefined;
    if (raw && name !== undefined && members) circles.push(toView(id, raw, name, members));
  });

  return {
    circles,
    isLoading: count.isLoading || (ids.length > 0 && reads.isLoading),
    configured: Boolean(address),
  };
}

/** One circle plus each member's status in the current round. */
export function useCircle(id: bigint | undefined) {
  const { address, chainId } = useCircleContract();
  const enabled = Boolean(address) && id !== undefined;
  const base = useReadContracts({
    contracts: [
      { address, abi: trustCircleAbi, functionName: "circleOf", args: [id ?? 0n], chainId },
      { address, abi: trustCircleAbi, functionName: "nameOf", args: [id ?? 0n], chainId },
      { address, abi: trustCircleAbi, functionName: "membersOf", args: [id ?? 0n], chainId },
    ],
    query: { enabled, refetchInterval: POLL_MS },
  });
  const raw = base.data?.[0]?.result as RawCircle | undefined;
  const name = base.data?.[1]?.result as string | undefined;
  const members = (base.data?.[2]?.result as readonly Address[] | undefined) ?? [];
  const exists = Boolean(raw && raw.size > 0);
  const circle = raw && exists && id !== undefined ? toView(id, raw, name ?? "", members) : undefined;

  const per = useReadContracts({
    contracts: members.flatMap((m) => [
      { address, abi: trustCircleAbi, functionName: "hasPaid", args: [id ?? 0n, BigInt(circle?.round ?? 0), m], chainId },
      { address, abi: trustCircleAbi, functionName: "depositOf", args: [id ?? 0n, m], chainId },
      { address, abi: trustCircleAbi, functionName: "missedRounds", args: [id ?? 0n, m], chainId },
    ]),
    query: { enabled: enabled && members.length > 0, refetchInterval: POLL_MS },
  });
  const memberViews: MemberView[] = members.map((m, i) => ({
    address: m,
    paid: Boolean(per.data?.[i * 3]?.result),
    deposit: (per.data?.[i * 3 + 1]?.result as bigint | undefined) ?? 0n,
    missed: Number((per.data?.[i * 3 + 2]?.result as bigint | undefined) ?? 0n),
  }));

  return {
    circle,
    members: memberViews,
    isLoading: base.isLoading,
    notFound: !base.isLoading && base.isSuccess && !exists,
  };
}

/** What the connected wallet can withdraw, across all circles. */
export function useOwed() {
  const { address: circle, chainId } = useCircleContract();
  const { address } = useAccount();
  return useReadContract({
    address: circle,
    abi: trustCircleAbi,
    functionName: "owed",
    args: address ? [address] : undefined,
    chainId,
    query: { enabled: Boolean(circle && address), refetchInterval: POLL_MS },
  });
}

export function useTokenBalance() {
  const { chainId, net } = useCircleContract();
  const { address } = useAccount();
  const token = useCircleToken();
  return useReadContract({
    address: token,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    chainId,
    query: { enabled: Boolean(token && address) && net.chain.id === chainId, refetchInterval: POLL_MS },
  });
}

/** tUSD8, or MockUSD8 on a local anvil: read from the contract so both work. */
export function useCircleToken(): Address | undefined {
  const { address, chainId, net } = useCircleContract();
  const t = useReadContract({
    address,
    abi: trustCircleAbi,
    functionName: "token",
    chainId,
    query: { enabled: Boolean(address), staleTime: Infinity },
  });
  return t.data ?? (net.key === "local" ? undefined : TUSD8_ADDRESS);
}

/** Is the gasless relayer up on this network? */
export function useRelay() {
  const { chainId } = useCircleContract();
  return useQuery({
    queryKey: ["relay-status", chainId],
    queryFn: async () => (await fetch(`/api/relay?chainId=${chainId}`)).json() as Promise<{ enabled: boolean }>,
    staleTime: 60_000,
  });
}

export type Step = "approve" | "sign" | "relay" | "confirm";

/**
 * Every write the app makes. Each action resolves once the transaction is confirmed, and
 * reports progress through `onStep` so the UI can show where it is.
 */
export function useCircleActions() {
  const config = useConfig();
  const queryClient = useQueryClient();
  const { address: account } = useAccount();
  const { address: circle, chainId } = useCircleContract();
  const token = useCircleToken();
  const relayOn = useRelay().data?.enabled ?? false;

  const confirm = useCallback(
    async (hash: Hash, onStep?: (s: Step) => void) => {
      onStep?.("confirm");
      const receipt = await waitForTransactionReceipt(config, { hash, chainId });
      if (receipt.status !== "success") throw new Error("The transaction reverted on chain. Nothing was charged.");
      await queryClient.invalidateQueries();
      return hash;
    },
    [config, chainId, queryClient],
  );

  const ready = () => {
    if (!account) throw new Error("Connect your wallet first.");
    if (!circle || !token) throw new Error("TrustCircle isn't deployed on this network yet.");
    return { account, circle, token };
  };

  /** Approve exactly `amount` if the current allowance is lower. Never an unlimited approval. */
  const approve = useCallback(
    async (amount: bigint, onStep?: (s: Step) => void) => {
      const { account, circle, token } = ready();
      const allowance = await readContract(config, { address: token, abi: erc20Abi, functionName: "allowance", args: [account, circle], chainId });
      if (allowance >= amount) return;
      onStep?.("approve");
      const hash = await writeContract(config, { address: token, abi: erc20Abi, functionName: "approve", args: [circle, amount], chainId });
      await waitForTransactionReceipt(config, { hash, chainId });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config, account, circle, token, chainId],
  );

  /** Sign an EIP-3009 authorization and hand it to the relayer, which pays the gas. */
  const gasless = useCallback(
    async (action: "join" | "contribute", id: bigint, amount: bigint, onStep?: (s: Step) => void) => {
      const { account, circle, token } = ready();
      let nonce: `0x${string}`;
      if (action === "join") {
        nonce = await readContract(config, { address: circle, abi: trustCircleAbi, functionName: "joinNonce", args: [id, account], chainId });
      } else {
        const c = await readContract(config, { address: circle, abi: trustCircleAbi, functionName: "circleOf", args: [id], chainId });
        nonce = await readContract(config, {
          address: circle,
          abi: trustCircleAbi,
          functionName: "contributionNonce",
          args: [id, BigInt(c.round), account],
          chainId,
        });
      }
      const { validAfter, validBefore } = authorizationWindow(600);
      onStep?.("sign");
      const signature = await signTypedData(config, {
        account,
        ...receiveTypedData(chainId, token, { from: account, to: circle, value: amount, validAfter, validBefore, nonce }),
      });
      return relay(
        { action, id: id.toString(), member: account, validAfter: validAfter.toString(), validBefore: validBefore.toString(), signature },
        onStep,
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config, account, circle, token, chainId, confirm],
  );

  /** Hand a request to the relayer, which submits it and pays the gas. */
  async function relay(body: Record<string, string>, onStep?: (s: Step) => void) {
    onStep?.("relay");
    const res = await fetch("/api/relay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chainId, ...body }),
    });
    const data = (await res.json()) as { hash?: Hash; error?: string };
    if (!res.ok || !data.hash) throw new Error(data.error ?? "The relayer didn't accept the request.");
    return confirm(data.hash, onStep);
  }

  /** Simulate first so a revert shows its reason before the wallet asks for gas. */
  const send = useCallback(
    async (functionName: "join" | "contribute" | "settle" | "leave" | "withdraw", args: readonly [bigint] | readonly [], onStep?: (s: Step) => void) => {
      const { account, circle } = ready();
      onStep?.("sign");
      const { request } = await simulateContract(config, {
        account,
        address: circle,
        abi: trustCircleAbi,
        functionName,
        args,
        chainId,
      } as Parameters<typeof simulateContract>[1]);
      const hash = await writeContract(config, request as Parameters<typeof writeContract>[1]);
      return confirm(hash, onStep);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config, account, circle, chainId, confirm],
  );

  return {
    create: async (name: string, contribution: bigint, size: number, roundSeconds: number, onStep?: (s: Step) => void) => {
      const { account, circle } = ready();
      await approve(contribution, onStep);
      onStep?.("sign");
      const { request, result } = await simulateContract(config, {
        account,
        address: circle,
        abi: trustCircleAbi,
        functionName: "createCircle",
        args: [name, contribution, size, roundSeconds],
        chainId,
      });
      const hash = await writeContract(config, request);
      await confirm(hash, onStep);
      return result;
    },
    join: async (id: bigint, amount: bigint, useGasless: boolean, onStep?: (s: Step) => void) => {
      if (useGasless) return gasless("join", id, amount, onStep);
      await approve(amount, onStep);
      return send("join", [id], onStep);
    },
    contribute: async (id: bigint, amount: bigint, useGasless: boolean, onStep?: (s: Step) => void) => {
      if (useGasless) return gasless("contribute", id, amount, onStep);
      await approve(amount, onStep);
      return send("contribute", [id], onStep);
    },
    // No signature needed: the contract only pays the round's receiver / the money's owner.
    settle: (id: bigint, onStep?: (s: Step) => void) => (relayOn ? relay({ action: "settle", id: id.toString() }, onStep) : send("settle", [id], onStep)),
    leave: (id: bigint, onStep?: (s: Step) => void) => send("leave", [id], onStep),
    withdraw: (onStep?: (s: Step) => void) => {
      const { account } = ready();
      return relayOn ? relay({ action: "withdraw", member: account }, onStep) : send("withdraw", [], onStep);
    },
  };
}
