import { Absence, Flatmate } from "./supabase";
import { addDays, dateRangeOverlaps, fromISO, toISODate } from "./dates";

/**
 * Computes how many days a flatmate was actually present during a billing period.
 * Present = days in period minus days covered by approved absences.
 */
export function daysPresentFor(
  flatmate: Flatmate,
  absences: Absence[],
  periodStart: Date,
  periodEnd: Date
): number {
  const joined = fromISO(flatmate.joined_on);
  const effectiveStart = joined > periodStart ? joined : periodStart;
  if (effectiveStart > periodEnd) return 0;

  const totalDays = Math.floor(
    (periodEnd.getTime() - effectiveStart.getTime()) / 86400000
  ) + 1;

  let absentDays = 0;
  for (const ab of absences) {
    if (ab.flatmate_id !== flatmate.id) continue;
    const abStart = fromISO(ab.start_date);
    const abEnd = fromISO(ab.end_date);
    if (!dateRangeOverlaps(abStart, abEnd, periodStart, periodEnd)) continue;
    const clipStart = abStart < periodStart ? periodStart : abStart;
    const clipEnd = abEnd > periodEnd ? periodEnd : abEnd;
    absentDays += Math.floor((clipEnd.getTime() - clipStart.getTime()) / 86400000) + 1;
  }

  return Math.max(0, totalDays - absentDays);
}

export type SplitShare = {
  flatmate_id: string;
  days_present: number;
  share_amount: number;
};

/**
 * Splits an expense amount across flatmates, pro-rated by presence.
 * Only flatmates active and present for at least one day participate.
 */
export function computeProRatedShares(
  flatmates: Flatmate[],
  absences: Absence[],
  totalAmount: number,
  periodStart: Date,
  periodEnd: Date
): SplitShare[] {
  const active = flatmates.filter((f) => f.is_active);
  const shares = active.map((f) => ({
    flatmate_id: f.id,
    days_present: daysPresentFor(f, absences, periodStart, periodEnd),
    share_amount: 0,
  }));

  const totalPresentDays = shares.reduce((s, x) => s + x.days_present, 0);
  if (totalPresentDays === 0) {
    // Fall back to equal split if nobody was present (avoids divide-by-zero).
    const each = active.length > 0 ? totalAmount / active.length : 0;
    return shares.map((s) => ({ ...s, share_amount: round2(each) }));
  }

  let allocated = 0;
  const result = shares.map((s, i) => {
    if (i === shares.length - 1) {
      // last one gets the remainder to avoid rounding drift
      const amt = round2(totalAmount - allocated);
      return { ...s, share_amount: amt };
    }
    const amt = round2((s.days_present / totalPresentDays) * totalAmount);
    allocated += amt;
    return { ...s, share_amount: amt };
  });

  return result;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function inr(n: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

/**
 * Month period for a billing month string "YYYY-MM".
 */
export function monthPeriod(ym: string): { start: Date; end: Date } {
  const [y, m] = ym.split("-").map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0);
  return { start, end };
}

/**
 * Period for an expense dated on a specific day, defaulting to the whole month
 * it falls in. This is what drives pro-rating by default.
 */
export function expensePeriod(expenseDateISO: string, billingMonth: string | null): { start: Date; end: Date } {
  if (billingMonth) return monthPeriod(billingMonth);
  const d = fromISO(expenseDateISO);
  return monthPeriod(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
}

/**
 * Net settlement: for each flatmate, total they paid minus total they owe.
 * Positive = they are owed money; negative = they owe money.
 */
export type Settlement = {
  from: Flatmate;
  to: Flatmate;
  amount: number;
};

export function computeSettlements(
  flatmates: Flatmate[],
  paidBy: Record<string, number>,
  owedBy: Record<string, number>
): Settlement[] {
  const nets: Record<string, number> = {};
  for (const f of flatmates) {
    nets[f.id] = (paidBy[f.id] || 0) - (owedBy[f.id] || 0);
  }

  const debtors = flatmates.filter((f) => nets[f.id] < -0.01).sort((a, b) => nets[a.id] - nets[b.id]);
  const creditors = flatmates.filter((f) => nets[f.id] > 0.01).sort((a, b) => nets[b.id] - nets[a.id]);

  const settlements: Settlement[] = [];
  let i = 0;
  let j = 0;
  const bal: Record<string, number> = { ...nets };

  while (i < debtors.length && j < creditors.length) {
    const owe = -bal[debtors[i].id];
    const due = bal[creditors[j].id];
    const pay = round2(Math.min(owe, due));
    if (pay > 0.01) {
      settlements.push({ from: debtors[i], to: creditors[j], amount: pay });
    }
    bal[debtors[i].id] += pay;
    bal[creditors[j].id] -= pay;
    if (Math.abs(bal[debtors[i].id]) < 0.01) i++;
    if (Math.abs(bal[creditors[j].id]) < 0.01) j++;
  }

  return settlements;
}

export function upiLink(upiId: string, amount: number, name: string, note: string): string {
  const params = new URLSearchParams({
    pn: name,
    am: amount.toFixed(2),
    cu: "INR",
    tn: note,
  });
  return `upi://pay?pa=${encodeURIComponent(upiId)}&${params.toString()}`;
}

export { addDays, toISODate };
