import { useMemo, useState } from "react";
import { ArrowLeftRight, IndianRupee, Check, Sparkles, Wallet, TrendingUp, TrendingDown, QrCode, ExternalLink } from "lucide-react";
import { FlatData } from "@/hooks/useFlatData";
import { supabase } from "@/lib/supabase";
import { Avatar } from "@/components/Avatar";
import { EmptyState, ErrorBanner } from "@/components/EmptyState";
import { currentMonthString, monthLabel } from "@/lib/dates";
import { computeProRatedShares, computeSettlements, expensePeriod, inr, round2, upiLink } from "@/lib/pro-rating";

export function Settle({ data, reload, flatmateName }: { data: FlatData; reload: () => Promise<void>; flatmateName: (id: string | null) => string }) {
  const { flatmates, absences, expenses } = data;
  const [month, setMonth] = useState(currentMonthString());
  const [error, setError] = useState<string | null>(null);
  const [paidSet, setPaidSet] = useState<Set<string>>(new Set());

  const monthExpenses = useMemo(
    () => expenses.filter((e) => (e.billing_month || e.expense_date.slice(0, 7)) === month),
    [expenses, month]
  );

  const totals = useMemo(() => {
    const paidBy: Record<string, number> = {};
    const owedBy: Record<string, number> = {};
    for (const e of monthExpenses) {
      const amt = Number(e.amount);
      if (e.paid_by) paidBy[e.paid_by] = (paidBy[e.paid_by] || 0) + amt;
      const { start, end } = expensePeriod(e.expense_date, e.billing_month);
      const shares = computeProRatedShares(flatmates, absences, amt, start, end);
      for (const s of shares) {
        if (s.days_present > 0) owedBy[s.flatmate_id] = (owedBy[s.flatmate_id] || 0) + s.share_amount;
      }
    }
    return { paidBy, owedBy };
  }, [monthExpenses, flatmates, absences]);

  const nets = useMemo(() => {
    return flatmates.map((f) => {
      const paid = totals.paidBy[f.id] || 0;
      const owed = totals.owedBy[f.id] || 0;
      return { flatmate: f, paid, owed, net: round2(paid - owed) };
    });
  }, [flatmates, totals]);

  const settlements = useMemo(
    () => computeSettlements(flatmates, totals.paidBy, totals.owedBy),
    [flatmates, totals]
  );

  const markPaid = async (key: string) => {
    setPaidSet((s) => new Set(s).add(key));
  };

  const totalSpent = monthExpenses.reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="p-5 sm:p-8 max-w-5xl mx-auto animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2 text-ink-400 text-sm"><ArrowLeftRight className="h-4 w-4" /><span>Month-end settlement</span></div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink-900 mt-1">Settle up</h1>
          <p className="text-sm text-ink-500 mt-1">Net balances with one-tap UPI links for everyone.</p>
        </div>
        <input type="month" className="input !w-auto !py-2 font-semibold" value={month} onChange={(e) => { setMonth(e.target.value); setPaidSet(new Set()); }} />
      </div>

      {error && <div className="mb-5"><ErrorBanner message={error} /></div>}

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-5">
          <div className="h-9 w-9 rounded-xl bg-brand-50 text-brand-600 grid place-items-center mb-3"><Wallet className="h-5 w-5" /></div>
          <div className="font-display text-xl font-bold text-ink-900">{inr(totalSpent)}</div>
          <div className="text-xs text-ink-500 mt-0.5">Total spent in {monthLabel(month)}</div>
        </div>
        <div className="card p-5">
          <div className="h-9 w-9 rounded-xl bg-sky-50 text-sky-600 grid place-items-center mb-3"><Sparkles className="h-5 w-5" /></div>
          <div className="font-display text-xl font-bold text-ink-900">{monthExpenses.length}</div>
          <div className="text-xs text-ink-500 mt-0.5">Expenses this month</div>
        </div>
        <div className="card p-5">
          <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 grid place-items-center mb-3"><ArrowLeftRight className="h-5 w-5" /></div>
          <div className="font-display text-xl font-bold text-ink-900">{settlements.length}</div>
          <div className="text-xs text-ink-500 mt-0.5">Settlements needed</div>
        </div>
        <div className="card p-5">
          <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 grid place-items-center mb-3"><Check className="h-5 w-5" /></div>
          <div className="font-display text-xl font-bold text-ink-900">{paidSet.size}/{settlements.length}</div>
          <div className="text-xs text-ink-500 mt-0.5">Marked as paid</div>
        </div>
      </div>

      {flatmates.length === 0 ? (
        <EmptyState title="No flatmates" message="Add flatmates to calculate settlements." icon={ArrowLeftRight} />
      ) : monthExpenses.length === 0 ? (
        <EmptyState title="No expenses this month" message="Add expenses first — settlements are calculated from them." icon={ArrowLeftRight} />
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Net balances */}
          <div className="card p-5">
            <h3 className="section-title mb-4">Net balances</h3>
            <p className="text-xs text-ink-500 mb-4">Positive = they are owed money. Negative = they owe money.</p>
            <div className="space-y-3">
              {nets.map(({ flatmate: f, paid, owed, net }) => (
                <div key={f.id} className="flex items-center gap-3 p-3 rounded-xl bg-ink-50">
                  <Avatar flatmate={f} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-ink-900 truncate">{f.name}</div>
                    <div className="text-xs text-ink-500">Paid {inr(paid)} · Owes {inr(owed)}</div>
                  </div>
                  <div className={`flex items-center gap-1 font-semibold ${net > 0.01 ? "text-emerald-600" : net < -0.01 ? "text-red-500" : "text-ink-500"}`}>
                    {net > 0.01 ? <TrendingUp className="h-4 w-4" /> : net < -0.01 ? <TrendingDown className="h-4 w-4" /> : null}
                    {inr(Math.abs(net))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Settlements */}
          <div className="card p-5">
            <h3 className="section-title mb-4">Suggested settlements</h3>
            <p className="text-xs text-ink-500 mb-4">Fewest transactions to make everyone even.</p>
            {settlements.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-sm text-emerald-700 flex items-center gap-2">
                <Check className="h-4 w-4" /> Everyone is settled up. Nothing to pay.
              </div>
            ) : (
              <div className="space-y-3">
                {settlements.map((s, i) => {
                  const key = `${s.from.id}-${s.to.id}-${i}`;
                  const isPaid = paidSet.has(key);
                  const hasUpi = !!s.to.upi_id;
                  const link = hasUpi
                    ? upiLink(s.to.upi_id!, s.amount, s.to.name, `FlatShare ${monthLabel(month)}`)
                    : null;
                  return (
                    <div key={key} className={`rounded-xl border p-3 transition-all ${isPaid ? "bg-emerald-50 border-emerald-200" : "bg-white border-ink-100"}`}>
                      <div className="flex items-center gap-2">
                        <Avatar flatmate={s.from} size="sm" />
                        <span className="text-sm font-medium text-ink-900 truncate flex-1">{s.from.name}</span>
                        <ArrowLeftRight className="h-4 w-4 text-ink-300" />
                        <Avatar flatmate={s.to} size="sm" />
                        <span className="text-sm font-medium text-ink-900 truncate flex-1">{s.to.name}</span>
                      </div>
                      <div className="flex items-center justify-between mt-3">
                        <div className="font-display text-lg font-bold text-ink-900 flex items-center">
                          <IndianRupee className="h-4 w-4" />{s.amount.toFixed(2)}
                        </div>
                        <div className="flex gap-2">
                          {hasUpi ? (
                            <a href={link!} target="_blank" rel="noreferrer" className="btn-primary !py-1.5 !px-3 text-xs">
                              <QrCode className="h-3.5 w-3.5" /> Pay via UPI <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="chip bg-amber-50 text-amber-700 text-[11px]">No UPI ID set</span>
                          )}
                          {!isPaid && (
                            <button onClick={() => markPaid(key)} className="btn-secondary !py-1.5 !px-3 text-xs">
                              <Check className="h-3.5 w-3.5" /> Mark paid
                            </button>
                          )}
                          {isPaid && <span className="chip bg-emerald-100 text-emerald-700 text-[11px]"><Check className="h-3 w-3" /> Paid</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="mt-4 text-[11px] text-ink-400 flex items-start gap-1.5">
              <Sparkles className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              <span>UPI links open your default payment app. Settlements are computed from pro-rated shares so absences are already factored in.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
