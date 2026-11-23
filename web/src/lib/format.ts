import { formatUnits } from "viem";

export const DECIMALS = 6;

export function short(value: string, head = 6, tail = 4): string {
  return value.length > head + tail + 1 ? `${value.slice(0, head)}…${value.slice(-tail)}` : value;
}

/** 10000000n → "10.00". Two decimals is enough for a savings app. */
export function money(amount: bigint): string {
  const n = Number(formatUnits(amount, DECIMALS));
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function duration(seconds: number): string {
  const units: [number, string][] = [
    [604800, "week"],
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ];
  for (const [size, name] of units) {
    if (seconds >= size && seconds % size === 0) {
      const n = seconds / size;
      return `${n} ${name}${n === 1 ? "" : "s"}`;
    }
  }
  return `${seconds} seconds`;
}

/** "every week" / "every 2 minutes" */
export function cadence(seconds: number): string {
  const d = duration(seconds);
  return d.startsWith("1 ") ? `every ${d.slice(2)}` : `every ${d}`;
}

/** A stable, calm color per address, so members are recognisable at a glance. */
export function avatar(address: string): string {
  let h = 0;
  for (let i = 2; i < address.length; i++) h = (h * 31 + address.charCodeAt(i)) % 360;
  return `oklch(0.72 0.09 ${h})`;
}
