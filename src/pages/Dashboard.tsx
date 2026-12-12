import { LayoutDashboard, Users, Receipt, CalendarCheck, ArrowLeftRight, TrendingUp, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { FlatData } from "@/hooks/useFlatData";
import { Flatmate } from "@/lib/supabase";
import { Avatar } from "@/components/Avatar";
import { inr } from "@/lib/pro-rating";
import { currentMonthString, monthLabel, startOfWeek, toISODate } from "@/lib/dates";
import { EmptyState } from "@/components/EmptyState";

export function Dashboard({
  data,
  flatmateName,
  setPage,
}: {
  data: FlatData;
  flatmateName: (id: string | null) => string;
  setPage: (p: any) => void;
}) {
  const { flatmates, expenses, chores, assignments } = data;
  const month = currentMonthString();
  const monthExpenses = expenses.filter((e) => (e.billing_month || e.expense_date.slice(0, 7)) === month);
  const totalThisMonth = monthExpenses.reduce((s, e) => s + Number(e.amount), 0);
  const weekStart = toISODate(startOfWeek(new Date()));
  const weekAssignments = assignments.filter((a) => a.week_start === weekStart);
  const doneThisWeek = weekAssignments.filter((a) => a.status === "done").length;

  const stats = [
    { label: "Active flatmates", value: String(flatmates.filter((f) => f.is_active).length), icon: Users, tone: "brand" },
    { label: `Spent in ${monthLabel(month)}`, value: inr(totalThisMonth), icon: TrendingUp, tone: "accent" },
    { label: "Active chores", value: String(chores.filter((c) => c.is_active).length), icon: CalendarCheck, tone: "sky" },
    { label: "Chores done this week", value: `${doneThisWeek}/${weekAssignments.length}`, icon: CheckCircle2, tone: "emerald" },
  ];

  const toneMap: Record<string, string> = {
    brand: "bg-brand-50 text-brand-600",
    accent: "bg-accent-50 text-accent-600",
    sky: "bg-sky-50 text-sky-600",
    emerald: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="p-5 sm:p-8 max-w-6xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-ink-400 text-sm">
            <LayoutDashboard className="h-4 w-4" />
            <span>Overview</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink-900 mt-1">Your flat at a glance</h1>
        </div>
        <div className="hidden sm:flex items-center gap-2 chip bg-brand-50 text-brand-700">
          <Sparkles className="h-3.5 w-3.5" /> All systems running
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-5 animate-slide-up">
              <div className={`h-10 w-10 rounded-xl grid place-items-center mb-3 ${toneMap[s.tone]}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="font-display text-2xl font-bold text-ink-900 leading-tight">{s.value}</div>
              <div className="text-xs text-ink-500 mt-0.5">{s.label}</div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mt-6">
        {/* Flatmates */}
        <div className="card p-5 lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Flatmates</h3>
            <button onClick={() => setPage("flatmates")} className="text-xs font-semibold text-brand-600 hover:text-brand-700">Manage</button>
          </div>
          {flatmates.length === 0 ? (
            <p className="text-sm text-ink-400">No flatmates yet.</p>
          ) : (
            <div className="space-y-2.5">
              {flatmates.map((f) => (
                <FlatmateRow key={f.id} f={f} />
              ))}
            </div>
          )}
        </div>

        {/* Recent expenses */}
        <div className="card p-5 lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Recent expenses</h3>
            <button onClick={() => setPage("expenses")} className="text-xs font-semibold text-brand-600 hover:text-brand-700">Open</button>
          </div>
          {monthExpenses.length === 0 ? (
            <p className="text-sm text-ink-400">No expenses logged this month.</p>
          ) : (
            <div className="space-y-2.5">
              {monthExpenses.slice(0, 5).map((e) => (
                <div key={e.id} className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-accent-50 text-accent-600 grid place-items-center shrink-0">
                    <Receipt className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-ink-900 truncate">{e.title}</div>
                    <div className="text-xs text-ink-400">{flatmateName(e.paid_by)} · {new Date(e.expense_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div>
                  </div>
                  <div className="text-sm font-semibold text-ink-900">{inr(Number(e.amount))}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* This week chores */}
        <div className="card p-5 lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">This week's chores</h3>
            <button onClick={() => setPage("chores")} className="text-xs font-semibold text-brand-600 hover:text-brand-700">Open</button>
          </div>
          {weekAssignments.length === 0 ? (
            <div className="text-sm text-ink-400">
              <p>No chores assigned for this week yet.</p>
              <button onClick={() => setPage("chores")} className="btn-primary mt-3 !py-2 text-xs">Assign now</button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {weekAssignments.map((a) => {
                const chore = chores.find((c) => c.id === a.chore_id);
                const fm = flatmates.find((f) => f.id === a.flatmate_id);
                return (
                  <div key={a.id} className="flex items-center gap-3">
                    <div className={`h-9 w-9 rounded-xl grid place-items-center shrink-0 ${a.status === "done" ? "bg-emerald-50 text-emerald-600" : "bg-ink-100 text-ink-500"}`}>
                      {a.status === "done" ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-medium truncate ${a.status === "done" ? "text-ink-500 line-through" : "text-ink-900"}`}>{chore?.title || "Chore"}</div>
                      <div className="text-xs text-ink-400">{fm?.name || "Unassigned"}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {[
          { id: "expenses", label: "Add an expense", desc: "Pro-rated split", icon: Receipt },
          { id: "chores", label: "Rotate chores", desc: "Auto-assign this week", icon: CalendarCheck },
          { id: "settle", label: "Settle up", desc: "UPI net balances", icon: ArrowLeftRight },
          { id: "flatmates", label: "Manage flatmates", desc: "Add / edit / absences", icon: Users },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <button key={q.id} onClick={() => setPage(q.id)} className="card p-5 text-left hover:shadow-glow hover:border-brand-200 transition-all group">
              <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-600 grid place-items-center mb-3 group-hover:scale-110 transition-transform">
                <Icon className="h-5 w-5" />
              </div>
              <div className="font-semibold text-ink-900 text-sm">{q.label}</div>
              <div className="text-xs text-ink-500 mt-0.5">{q.desc}</div>
            </button>
          );
        })}
      </div>

      {flatmates.length === 0 && (
        <div className="mt-6">
          <EmptyState
            title="Welcome to your flat dashboard"
            message="Add your flatmates to start splitting expenses and rotating chores."
            icon={Users}
            action={<button onClick={() => setPage("flatmates")} className="btn-primary">Add flatmates</button>}
          />
        </div>
      )}
    </div>
  );
}

function FlatmateRow({ f }: { f: Flatmate }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar flatmate={f} size="md" />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-ink-900 truncate">{f.name}</div>
        <div className="text-xs text-ink-400 truncate">{f.upi_id || f.phone || "No contact"}</div>
      </div>
      {f.is_active ? (
        <span className="chip bg-emerald-50 text-emerald-700">Active</span>
      ) : (
        <span className="chip bg-ink-100 text-ink-500">Away</span>
      )}
    </div>
  );
}
