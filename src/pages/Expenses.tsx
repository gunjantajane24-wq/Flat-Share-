import { useMemo, useState } from "react";
import { Receipt, Plus, Trash2, Check, Calculator, CalendarDays, IndianRupee, Sparkles, AlertCircle } from "lucide-react";
import { FlatData } from "@/hooks/useFlatData";
import { supabase, Expense, Flatmate } from "@/lib/supabase";
import { Avatar } from "@/components/Avatar";
import { Modal } from "@/components/Modal";
import { EmptyState, ErrorBanner } from "@/components/EmptyState";
import { currentMonthString, monthLabel, fromISO, toISODate } from "@/lib/dates";
import { computeProRatedShares, expensePeriod, inr, round2 } from "@/lib/pro-rating";

const CATEGORIES = [
  { id: "groceries", label: "Groceries", color: "bg-brand-50 text-brand-700" },
  { id: "utilities", label: "Utilities", color: "bg-amber-50 text-amber-700" },
  { id: "cook_maid", label: "Cook / Maid", color: "bg-sky-50 text-sky-700" },
  { id: "wifi", label: "Wi-Fi", color: "bg-violet-50 text-violet-700" },
  { id: "other", label: "Other", color: "bg-ink-100 text-ink-600" },
];

function catMeta(id: string) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

export function Expenses({ data, reload, flatmateName }: { data: FlatData; reload: () => Promise<void>; flatmateName: (id: string | null) => string }) {
  const { flatmates, absences, expenses } = data;
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Expense | null>(null);
  const [month, setMonth] = useState(currentMonthString());
  const [error, setError] = useState<string | null>(null);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => (e.billing_month || e.expense_date.slice(0, 7)) === month).sort((a, b) => b.expense_date.localeCompare(a.expense_date)),
    [expenses, month]
  );
  const monthTotal = monthExpenses.reduce((s, e) => s + Number(e.amount), 0);

  const removeExpense = async (e: Expense) => {
    setError(null);
    const { error: er } = await supabase.from("expenses").delete().eq("id", e.id);
    if (er) { setError(er.message); return; }
    await supabase.from("expense_splits").delete().eq("expense_id", e.id);
    await reload();
  };

  return (
    <div className="p-5 sm:p-8 max-w-5xl mx-auto animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2 text-ink-400 text-sm"><Receipt className="h-4 w-4" /><span>Bills & purchases</span></div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink-900 mt-1">Pro-rated expenses</h1>
          <p className="text-sm text-ink-500 mt-1">Splits auto-adjust for days each flatmate was present.</p>
        </div>
        <button onClick={() => setAdding(true)} className="btn-primary"><Plus className="h-4 w-4" /> Add expense</button>
      </div>

      {error && <div className="mb-5"><ErrorBanner message={error} /></div>}

      {/* Month selector + summary */}
      <div className="card p-5 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-ink-400" />
            <input
              type="month"
              className="input !w-auto !py-2 font-semibold"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
          <div className="text-right">
            <div className="text-xs text-ink-400">Total for {monthLabel(month)}</div>
            <div className="font-display text-2xl font-bold text-ink-900">{inr(monthTotal)}</div>
          </div>
        </div>
      </div>

      {flatmates.length === 0 ? (
        <EmptyState title="Add flatmates first" message="You need flatmates before you can split expenses." icon={AlertCircle} />
      ) : monthExpenses.length === 0 ? (
        <EmptyState
          title="No expenses this month"
          message="Add your first shared bill — groceries, Wi-Fi, cook salary, anything."
          icon={Receipt}
          action={<button onClick={() => setAdding(true)} className="btn-primary"><Plus className="h-4 w-4" /> Add expense</button>}
        />
      ) : (
        <div className="space-y-3">
          {monthExpenses.map((e) => {
            const cat = catMeta(e.category);
            const { start, end } = expensePeriod(e.expense_date, e.billing_month);
            const shares = computeProRatedShares(flatmates, absences, Number(e.amount), start, end);
            const payer = flatmates.find((f) => f.id === e.paid_by);
            return (
              <button
                key={e.id}
                onClick={() => setSelected(e)}
                className="card p-5 w-full text-left hover:shadow-glow hover:border-brand-200 transition-all animate-slide-up"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`h-10 w-10 rounded-xl grid place-items-center shrink-0 ${cat.color}`}>
                      <Receipt className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-ink-900 truncate">{e.title}</div>
                      <div className="text-xs text-ink-500 mt-0.5 flex flex-wrap gap-x-2">
                        <span className={`chip ${cat.color} !py-0.5`}>{cat.label}</span>
                        <span>{new Date(e.expense_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                        <span>Paid by {payer?.name || "—"}</span>
                        <span>{e.split_method === "prorated" ? "Pro-rated" : "Equal"}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display text-lg font-bold text-ink-900">{inr(Number(e.amount))}</div>
                    <div className="text-xs text-ink-400">{shares.filter((s) => s.days_present > 0).length} sharing</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {adding && (
        <ExpenseForm
          flatmates={flatmates}
          onClose={() => setAdding(false)}
          onSaved={async () => { await reload(); setAdding(false); }}
        />
      )}

      {selected && (
        <ExpenseDetail
          expense={selected}
          flatmates={flatmates}
          absences={absences}
          flatmateName={flatmateName}
          onClose={() => setSelected(null)}
          onDelete={async () => { await removeExpense(selected); setSelected(null); }}
        />
      )}
    </div>
  );
}

function ExpenseForm({ flatmates, onClose, onSaved }: { flatmates: Flatmate[]; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("groceries");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState(flatmates[0]?.id || "");
  const [splitMethod, setSplitMethod] = useState("prorated");
  const [billingMonth, setBillingMonth] = useState(currentMonthString());
  const [expenseDate, setExpenseDate] = useState(toISODate(new Date()));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const amt = parseFloat(amount) || 0;
  const { start, end } = expensePeriod(expenseDate, billingMonth);
  const preview = computeProRatedShares(flatmates, [], amt, start, end);

  const save = async () => {
    setSaving(true); setErr(null);
    if (!title.trim()) { setErr("Give the expense a title."); setSaving(false); return; }
    if (amt <= 0) { setErr("Amount must be greater than zero."); setSaving(false); return; }
    if (!paidBy) { setErr("Pick who paid."); setSaving(false); return; }
    try {
      const { data: exp, error: eIns } = await supabase.from("expenses").insert({
        title: title.trim(), category, amount: round2(amt), paid_by: paidBy,
        split_method: splitMethod, billing_month: billingMonth, expense_date: expenseDate,
      }).select().single();
      if (eIns) throw eIns;

      const splits = preview.map((p) => ({
        expense_id: exp.id, flatmate_id: p.flatmate_id, days_present: p.days_present, share_amount: p.share_amount,
      }));
      if (splits.length) {
        const { error: eSp } = await supabase.from("expense_splits").insert(splits);
        if (eSp) throw eSp;
      }
      onSaved();
    } catch (e: any) { setErr(e?.message || "Save failed"); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title="Add expense" maxWidth="max-w-lg">
      <div className="space-y-4">
        {err && <ErrorBanner message={err} />}
        <div><label className="label">Title</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Groceries — week 2" autoFocus /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Category</label>
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div><label className="label">Amount (INR)</label>
            <div className="relative">
              <IndianRupee className="h-4 w-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input className="input pl-8" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Paid by</label>
            <select className="input" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              {flatmates.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div><label className="label">Split method</label>
            <select className="input" value={splitMethod} onChange={(e) => setSplitMethod(e.target.value)}>
              <option value="prorated">Pro-rated (by presence)</option>
              <option value="equal">Equal</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Expense date</label><input type="date" className="input" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} /></div>
          <div><label className="label">Billing month</label><input type="month" className="input" value={billingMonth} onChange={(e) => setBillingMonth(e.target.value)} /></div>
        </div>

        {/* Live preview */}
        {amt > 0 && (
          <div className="rounded-xl bg-ink-50 border border-ink-100 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-400 mb-2 flex items-center gap-1">
              <Calculator className="h-3 w-3" /> Split preview ({monthLabel(billingMonth)})
            </div>
            <div className="space-y-1.5">
              {preview.map((p) => {
                const fm = flatmates.find((f) => f.id === p.flatmate_id);
                if (!fm) return null;
                return (
                  <div key={p.flatmate_id} className="flex items-center gap-2 text-sm">
                    <Avatar flatmate={fm} size="sm" />
                    <span className="flex-1 truncate text-ink-700">{fm.name}</span>
                    <span className="text-xs text-ink-400">{p.days_present} days</span>
                    <span className="font-semibold text-ink-900 w-20 text-right">{inr(p.share_amount)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={save} disabled={saving} className="btn-primary">{saving ? "Saving…" : <><Check className="h-4 w-4" /> Save expense</>}</button>
        </div>
      </div>
    </Modal>
  );
}

function ExpenseDetail({ expense, flatmates, absences, flatmateName, onClose, onDelete }: {
  expense: Expense;
  flatmates: Flatmate[];
  absences: FlatData["absences"];
  flatmateName: (id: string | null) => string;
  onClose: () => void;
  onDelete: () => void;
}) {
  const { start, end } = expensePeriod(expense.expense_date, expense.billing_month);
  const shares = computeProRatedShares(flatmates, absences, Number(expense.amount), start, end);
  const payer = flatmates.find((f) => f.id === expense.paid_by);
  const cat = catMeta(expense.category);
  const totalPresent = shares.reduce((s, x) => s + x.days_present, 0);

  return (
    <Modal open onClose={onClose} title="Expense breakdown" maxWidth="max-w-lg">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-display text-lg font-semibold text-ink-900">{expense.title}</div>
            <div className="text-xs text-ink-500 mt-1 flex flex-wrap gap-x-2 gap-y-1">
              <span className={`chip ${cat.color} !py-0.5`}>{cat.label}</span>
              <span>{new Date(expense.expense_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
              <span>{monthLabel(expense.billing_month || expense.expense_date.slice(0, 7))}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="font-display text-2xl font-bold text-ink-900">{inr(Number(expense.amount))}</div>
            <div className="text-xs text-ink-400">paid by {payer?.name || "—"}</div>
          </div>
        </div>

        <div className="rounded-xl bg-brand-50/60 border border-brand-100 p-3 flex items-center gap-2 text-sm text-brand-800">
          <Sparkles className="h-4 w-4" />
          <span>Split by <b>{expense.split_method === "prorated" ? "days present" : "equal share"}</b> across {start.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – {end.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}. Total flatmate-days: {totalPresent}.</span>
        </div>

        <div className="space-y-2">
          {shares.map((s) => {
            const fm = flatmates.find((f) => f.id === s.flatmate_id);
            if (!fm) return null;
            const pct = totalPresent > 0 ? Math.round((s.days_present / totalPresent) * 100) : 0;
            return (
              <div key={s.flatmate_id} className="flex items-center gap-3 p-2.5 rounded-xl bg-ink-50">
                <Avatar flatmate={fm} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-ink-900 truncate">{fm.name}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 rounded-full bg-ink-200 overflow-hidden">
                      <div className="h-full bg-brand-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-ink-500 w-20 text-right">{s.days_present} days</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-ink-900">{inr(s.share_amount)}</div>
                  <div className="text-[11px] text-ink-400">{pct}%</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-ink-100">
          <button onClick={onDelete} className="btn-danger"><Trash2 className="h-4 w-4" /> Delete</button>
          <button onClick={onClose} className="btn-secondary">Close</button>
        </div>
      </div>
    </Modal>
  );
}


