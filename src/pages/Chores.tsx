import { useMemo, useState } from "react";
import { CalendarCheck, Plus, Trash2, Check, RefreshCw, ArrowLeftRight, ChevronLeft, ChevronRight, CheckCircle2, Clock, X, Sparkles, Repeat } from "lucide-react";
import { FlatData } from "@/hooks/useFlatData";
import { supabase, Chore } from "@/lib/supabase";
import { Avatar } from "@/components/Avatar";
import { Modal } from "@/components/Modal";
import { EmptyState, ErrorBanner } from "@/components/EmptyState";
import { addDays, startOfWeek, toISODate, weekLabel, fromISO } from "@/lib/dates";

const ICON_OPTIONS = ["Trash2", "Droplets", "ReceiptText", "Sparkles", "ShoppingCart", "Utensils", "Wind", "Carrot"];

export function Chores({ data, reload }: { data: FlatData; reload: () => Promise<void> }) {
  const { flatmates, chores, assignments, swaps } = data;
  const [weekStart, setWeekStart] = useState(toISODate(startOfWeek(new Date())));
  const [adding, setAdding] = useState(false);
  const [swapFor, setSwapFor] = useState<{ assignmentId: string; choreTitle: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const weekDate = fromISO(weekStart);
  const nextWeek = toISODate(addDays(weekDate, 7));
  const prevWeek = toISODate(addDays(weekDate, -7));

  const weekAssignments = assignments.filter((a) => a.week_start === weekStart);
  const activeChores = chores.filter((c) => c.is_active);
  const activeFlatmates = flatmates.filter((f) => f.is_active);

  const unassignedChores = activeChores.filter((c) => !weekAssignments.some((a) => a.chore_id === c.id));

  const pendingSwaps = swaps.filter((s) => s.status === "pending");

  const markDone = async (id: string, done: boolean) => {
    setError(null);
    const { error: e } = await supabase.from("chore_assignments").update({
      status: done ? "done" : "assigned",
      completed_at: done ? new Date().toISOString() : null,
    }).eq("id", id);
    if (e) { setError(e.message); return; }
    await reload();
  };

  const removeChore = async (c: Chore) => {
    setError(null);
    const { error: e } = await supabase.from("chores").update({ is_active: false }).eq("id", c.id);
    if (e) { setError(e.message); return; }
    await reload();
  };

  const autoAssign = async () => {
    setError(null);
    if (activeFlatmates.length === 0) { setError("Add active flatmates first."); return; }
    if (activeChores.length === 0) { setError("Add chores first."); return; }
    try {
      // Build rotation: offset by week index so assignment rotates each week.
      const weekIndex = Math.round((fromISO(weekStart).getTime() - startOfWeek(new Date(0)).getTime()) / (7 * 86400000));
      const rows = activeChores.map((c, i) => {
        const fm = activeFlatmates[(i + Math.abs(weekIndex)) % activeFlatmates.length];
        return { chore_id: c.id, flatmate_id: fm.id, week_start: weekStart, status: "assigned" };
      });
      // Remove existing for this week, then insert fresh.
      const { error: eDel } = await supabase.from("chore_assignments").delete().eq("week_start", weekStart);
      if (eDel) throw eDel;
      const { error: eIns } = await supabase.from("chore_assignments").insert(rows);
      if (eIns) throw eIns;
      await reload();
    } catch (e: any) { setError(e?.message || "Auto-assign failed"); }
  };

  const assignSingle = async (choreId: string, flatmateId: string) => {
    setError(null);
    const { error: e } = await supabase.from("chore_assignments").insert({
      chore_id: choreId, flatmate_id: flatmateId, week_start: weekStart, status: "assigned",
    });
    if (e) { setError(e.message); return; }
    await reload();
  };

  return (
    <div className="p-5 sm:p-8 max-w-5xl mx-auto animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2 text-ink-400 text-sm"><CalendarCheck className="h-4 w-4" /><span>Rotating schedule</span></div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink-900 mt-1">Chore rotation</h1>
          <p className="text-sm text-ink-500 mt-1">Auto-rotate weekly tasks; flatmates can request swaps.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={autoAssign} className="btn-primary"><RefreshCw className="h-4 w-4" /> Auto-assign week</button>
          <button onClick={() => setAdding(true)} className="btn-secondary"><Plus className="h-4 w-4" /> Chore</button>
        </div>
      </div>

      {error && <div className="mb-5"><ErrorBanner message={error} /></div>}

      {/* Week navigator */}
      <div className="card p-4 mb-5 flex items-center justify-between">
        <button onClick={() => setWeekStart(prevWeek)} className="btn-ghost !p-2 rounded-lg" aria-label="Previous week"><ChevronLeft className="h-5 w-5" /></button>
        <div className="text-center">
          <div className="text-xs text-ink-400">Week of</div>
          <div className="font-display font-semibold text-ink-900">{weekLabel(weekDate)}</div>
        </div>
        <button onClick={() => setWeekStart(nextWeek)} className="btn-ghost !p-2 rounded-lg" aria-label="Next week"><ChevronRight className="h-5 w-5" /></button>
      </div>

      {/* Pending swap requests */}
      {pendingSwaps.length > 0 && (
        <div className="card p-4 mb-5 border-accent-200 bg-accent-50/40">
          <div className="flex items-center gap-2 mb-3">
            <ArrowLeftRight className="h-4 w-4 text-accent-600" />
            <span className="font-semibold text-ink-900 text-sm">{pendingSwaps.length} swap request{pendingSwaps.length === 1 ? "" : "s"} pending</span>
          </div>
          <div className="space-y-2">
            {pendingSwaps.map((s) => {
              const asg = assignments.find((a) => a.id === s.assignment_id);
              const chore = chores.find((c) => c.id === asg?.chore_id);
              const requester = flatmates.find((f) => f.id === s.requester_id);
              const target = flatmates.find((f) => f.id === s.target_id);
              return (
                <div key={s.id} className="flex items-center gap-3 bg-white rounded-xl p-3 border border-accent-100">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-ink-900 truncate">{chore?.title}</div>
                    <div className="text-xs text-ink-500">{requester?.name} → wants to swap with {target?.name}{s.note ? ` · "${s.note}"` : ""}</div>
                  </div>
                  <button
                    onClick={async () => {
                      // approve: swap flatmate on assignment
                      if (asg) {
                        await supabase.from("chore_assignments").update({ flatmate_id: s.target_id, status: "assigned" }).eq("id", asg.id);
                      }
                      await supabase.from("swap_requests").update({ status: "approved", resolved_at: new Date().toISOString() }).eq("id", s.id);
                      await reload();
                    }}
                    className="btn-primary !py-1.5 !px-3 text-xs"
                  ><Check className="h-3.5 w-3.5" /> Approve</button>
                  <button
                    onClick={async () => {
                      await supabase.from("swap_requests").update({ status: "declined", resolved_at: new Date().toISOString() }).eq("id", s.id);
                      await reload();
                    }}
                    className="btn-secondary !py-1.5 !px-3 text-xs"
                  ><X className="h-3.5 w-3.5" /> Decline</button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeFlatmates.length === 0 ? (
        <EmptyState title="No active flatmates" message="Add flatmates before assigning chores." icon={CalendarCheck} />
      ) : (
        <>
          {/* Assigned chores */}
          <div className="space-y-3">
            {weekAssignments.map((a) => {
              const chore = chores.find((c) => c.id === a.chore_id);
              const fm = flatmates.find((f) => f.id === a.flatmate_id);
              if (!chore || !fm) return null;
              const done = a.status === "done";
              return (
                <div key={a.id} className={`card p-4 flex items-center gap-4 animate-slide-up ${done ? "opacity-70" : ""}`}>
                  <button
                    onClick={() => markDone(a.id, !done)}
                    className={`h-10 w-10 rounded-xl grid place-items-center shrink-0 transition-all ${done ? "bg-emerald-500 text-white" : "bg-ink-100 text-ink-400 hover:bg-ink-200"}`}
                    aria-label={done ? "Mark not done" : "Mark done"}
                  >
                    <Check className="h-5 w-5" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className={`font-semibold text-ink-900 truncate ${done ? "line-through" : ""}`}>{chore.title}</div>
                    {chore.description && <div className="text-xs text-ink-500 truncate">{chore.description}</div>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Avatar flatmate={fm} size="sm" />
                    <span className="text-sm text-ink-700 hidden sm:block">{fm.name}</span>
                  </div>
                  {!done && (
                    <button
                      onClick={() => setSwapFor({ assignmentId: a.id, choreTitle: chore.title })}
                      className="btn-ghost !py-1.5 !px-3 text-xs text-accent-600 hover:bg-accent-50"
                    ><ArrowLeftRight className="h-3.5 w-3.5" /> Swap</button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Unassigned chores for this week */}
          {unassignedChores.length > 0 && (
            <div className="mt-6">
              <div className="text-xs font-semibold uppercase tracking-wide text-ink-400 mb-2 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> Not assigned this week
              </div>
              <div className="space-y-2">
                {unassignedChores.map((c) => (
                  <div key={c.id} className="card p-3 flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-ink-100 text-ink-500 grid place-items-center"><CalendarCheck className="h-4 w-4" /></div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-ink-900 truncate">{c.title}</div>
                      <div className="text-xs text-ink-400">{c.frequency}</div>
                    </div>
                    <select
                      className="input !w-auto !py-1.5 text-xs"
                      defaultValue=""
                      onChange={(e) => { if (e.target.value) assignSingle(c.id, e.target.value); e.target.value = ""; }}
                    >
                      <option value="" disabled>Assign to…</option>
                      {activeFlatmates.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {weekAssignments.length === 0 && unassignedChores.length === 0 && (
            <EmptyState
              title="No chores yet"
              message="Add recurring household tasks like taking out trash, refilling water, or paying bills."
              icon={CalendarCheck}
              action={<button onClick={() => setAdding(true)} className="btn-primary"><Plus className="h-4 w-4" /> Add a chore</button>}
            />
          )}

          {/* All chores management */}
          <div className="mt-8">
            <div className="text-xs font-semibold uppercase tracking-wide text-ink-400 mb-3">All chores</div>
            <div className="grid sm:grid-cols-2 gap-3">
              {activeChores.map((c) => (
                <div key={c.id} className="card p-4 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-brand-50 text-brand-600 grid place-items-center"><Repeat className="h-4 w-4" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-ink-900 truncate">{c.title}</div>
                    <div className="text-xs text-ink-400">{c.frequency} · {c.description || "No description"}</div>
                  </div>
                  <button onClick={() => removeChore(c)} className="btn-ghost !p-2 text-red-500 hover:bg-red-50 rounded-lg" aria-label="Remove chore"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {adding && <ChoreForm onClose={() => setAdding(false)} onSaved={async () => { await reload(); setAdding(false); }} />}
      {swapFor && (
        <SwapForm
          choreTitle={swapFor.choreTitle}
          flatmates={activeFlatmates}
          onClose={() => setSwapFor(null)}
          onSaved={async (targetId, note) => {
            await supabase.from("swap_requests").insert({
              assignment_id: swapFor.assignmentId,
              requester_id: assignments.find((a) => a.id === swapFor.assignmentId)?.flatmate_id || "",
              target_id: targetId,
              status: "pending",
              note: note || null,
            });
            await reload();
            setSwapFor(null);
          }}
        />
      )}
    </div>
  );
}

function ChoreForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState("weekly");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    setSaving(true); setErr(null);
    if (!title.trim()) { setErr("Give the chore a title."); setSaving(false); return; }
    const { error: e } = await supabase.from("chores").insert({
      title: title.trim(), description: description.trim() || null, frequency, is_active: true,
    });
    if (e) { setErr(e.message); setSaving(false); return; }
    onSaved();
  };

  return (
    <Modal open onClose={onClose} title="Add chore">
      <div className="space-y-4">
        {err && <ErrorBanner message={err} />}
        <div><label className="label">Title</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Take out trash" autoFocus /></div>
        <div><label className="label">Description (optional)</label><input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Empty all bins, replace liners" /></div>
        <div><label className="label">Frequency</label>
          <select className="input" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
            <option value="weekly">Weekly</option>
            <option value="daily">Daily</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={save} disabled={saving} className="btn-primary">{saving ? "Saving…" : <><Check className="h-4 w-4" /> Save chore</>}</button>
        </div>
      </div>
    </Modal>
  );
}

function SwapForm({ choreTitle, flatmates, onClose, onSaved }: {
  choreTitle: string;
  flatmates: FlatData["flatmates"];
  onClose: () => void;
  onSaved: (targetId: string, note: string) => Promise<void>;
}) {
  const [target, setTarget] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    setSaving(true); setErr(null);
    if (!target) { setErr("Pick a flatmate to swap with."); setSaving(false); return; }
    await onSaved(target, note.trim());
    setSaving(false);
  };

  return (
    <Modal open onClose={onClose} title={`Swap · ${choreTitle}`}>
      <div className="space-y-4">
        {err && <ErrorBanner message={err} />}
        <p className="text-sm text-ink-500">Ask another flatmate to take over this chore for the week. They can approve or decline.</p>
        <div><label className="label">Swap with</label>
          <select className="input" value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="" disabled>Select flatmate…</option>
            {flatmates.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        <div><label className="label">Note (optional)</label><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. I'm traveling this weekend" /></div>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={save} disabled={saving} className="btn-primary">{saving ? "Sending…" : <><ArrowLeftRight className="h-4 w-4" /> Request swap</>}</button>
        </div>
      </div>
    </Modal>
  );
}
