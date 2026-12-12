import { useState } from "react";
import { Users, UserPlus2, Trash2, CalendarOff, Plane, Check, Pencil, X } from "lucide-react";
import { FlatData } from "@/hooks/useFlatData";
import { supabase, Flatmate } from "@/lib/supabase";
import { Avatar, AVATAR_COLORS, avatarClass } from "@/components/Avatar";
import { Modal } from "@/components/Modal";
import { EmptyState, ErrorBanner } from "@/components/EmptyState";
import { toISODate, fromISO } from "@/lib/dates";

export function Flatmates({ data, reload }: { data: FlatData; reload: () => Promise<void> }) {
  const { flatmates, absences } = data;
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Flatmate | null>(null);
  const [absenceFor, setAbsenceFor] = useState<Flatmate | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggleActive = async (f: Flatmate) => {
    setError(null);
    const { error: e } = await supabase.from("flatmates").update({ is_active: !f.is_active }).eq("id", f.id);
    if (e) { setError(e.message); return; }
    await reload();
  };

  const removeFlatmate = async (f: Flatmate) => {
    setError(null);
    const { error: e } = await supabase.from("flatmates").delete().eq("id", f.id);
    if (e) { setError(e.message); return; }
    await reload();
  };

  return (
    <div className="p-5 sm:p-8 max-w-5xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-ink-400 text-sm"><Users className="h-4 w-4" /><span>Manage</span></div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink-900 mt-1">Flatmates</h1>
          <p className="text-sm text-ink-500 mt-1">Add, edit, mark away, or log absences for fair pro-rating.</p>
        </div>
        <button onClick={() => setAdding(true)} className="btn-primary"><UserPlus2 className="h-4 w-4" /> Add flatmate</button>
      </div>

      {error && <div className="mb-5"><ErrorBanner message={error} /></div>}

      {flatmates.length === 0 ? (
        <EmptyState
          title="No flatmates yet"
          message="Add everyone living in the flat to start splitting bills and chores."
          icon={Users}
          action={<button onClick={() => setAdding(true)} className="btn-primary"><UserPlus2 className="h-4 w-4" /> Add your first flatmate</button>}
        />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {flatmates.map((f) => {
            const myAbsences = absences.filter((a) => a.flatmate_id === f.id);
            return (
              <div key={f.id} className="card p-5 animate-slide-up">
                <div className="flex items-start gap-4">
                  <Avatar flatmate={f} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="font-display font-semibold text-ink-900 truncate">{f.name}</div>
                      {f.is_active ? (
                        <span className="chip bg-emerald-50 text-emerald-700">Active</span>
                      ) : (
                        <span className="chip bg-amber-50 text-amber-700">Inactive</span>
                      )}
                    </div>
                    <div className="text-xs text-ink-500 mt-1 space-y-0.5">
                      {f.phone && <div>{f.phone}</div>}
                      {f.upi_id && <div>{f.upi_id}</div>}
                      <div>Joined {new Date(f.joined_on).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
                    </div>
                  </div>
                </div>

                {myAbsences.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-ink-100">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-400 mb-2 flex items-center gap-1">
                      <Plane className="h-3 w-3" /> Logged absences
                    </div>
                    <div className="space-y-1.5">
                      {myAbsences.map((a) => (
                        <div key={a.id} className="flex items-center justify-between text-xs bg-amber-50/60 rounded-lg px-2.5 py-1.5">
                          <span className="text-ink-700">
                            {new Date(a.start_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – {new Date(a.end_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            {a.reason ? ` · ${a.reason}` : ""}
                          </span>
                          <button
                            onClick={async () => { await supabase.from("absences").delete().eq("id", a.id); await reload(); }}
                            className="text-ink-400 hover:text-red-500"
                            aria-label="Remove absence"
                          ><X className="h-3.5 w-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={() => setEditing(f)} className="btn-secondary !py-1.5 !px-3 text-xs"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  <button onClick={() => setAbsenceFor(f)} className="btn-secondary !py-1.5 !px-3 text-xs"><CalendarOff className="h-3.5 w-3.5" /> Log absence</button>
                  <button onClick={() => toggleActive(f)} className="btn-secondary !py-1.5 !px-3 text-xs">{f.is_active ? "Mark inactive" : "Mark active"}</button>
                  <button onClick={() => removeFlatmate(f)} className="btn-danger !py-1.5 !px-3 text-xs ml-auto"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(adding || editing) && (
        <FlatmateForm
          flatmate={editing}
          onClose={() => { setAdding(false); setEditing(null); }}
          onSaved={async () => { await reload(); setAdding(false); setEditing(null); }}
        />
      )}

      {absenceFor && (
        <AbsenceForm
          flatmate={absenceFor}
          onClose={() => setAbsenceFor(null)}
          onSaved={async () => { await reload(); setAbsenceFor(null); }}
        />
      )}
    </div>
  );
}

function FlatmateForm({ flatmate, onClose, onSaved }: { flatmate: Flatmate | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(flatmate?.name || "");
  const [phone, setPhone] = useState(flatmate?.phone || "");
  const [upi, setUpi] = useState(flatmate?.upi_id || "");
  const [color, setColor] = useState(flatmate?.avatar_color || AVATAR_COLORS[0]);
  const [joined, setJoined] = useState(flatmate?.joined_on || toISODate(new Date()));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    setSaving(true); setErr(null);
    try {
      const row = { name: name.trim(), phone: phone.trim() || null, upi_id: upi.trim() || null, avatar_color: color, joined_on: joined };
      if (flatmate) {
        const { error: e } = await supabase.from("flatmates").update(row).eq("id", flatmate.id);
        if (e) throw e;
      } else {
        const { error: e } = await supabase.from("flatmates").insert({ ...row, is_active: true });
        if (e) throw e;
      }
      onSaved();
    } catch (e: any) { setErr(e?.message || "Save failed"); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={flatmate ? "Edit flatmate" : "Add flatmate"}>
      <div className="space-y-4">
        {err && <ErrorBanner message={err} />}
        <div className="flex items-center gap-4">
          <div className={`h-14 w-14 rounded-full grid place-items-center font-semibold text-lg ${avatarClass(color)}`}>
            {(name.trim()[0] || "?").toUpperCase()}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {AVATAR_COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} className={`h-7 w-7 rounded-full ${avatarClass(c)} ring-1 ring-white ${color === c ? "ring-2 ring-ink-900" : ""}`} />
            ))}
          </div>
        </div>
        <div><label className="label">Name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Phone</label><input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98xxxxxxxx" /></div>
          <div><label className="label">UPI ID</label><input className="input" value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="name@okbank" /></div>
        </div>
        <div><label className="label">Joined on</label><input type="date" className="input" value={joined} onChange={(e) => setJoined(e.target.value)} /></div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={save} disabled={!name.trim() || saving} className="btn-primary">{saving ? "Saving…" : <><Check className="h-4 w-4" /> Save</>}</button>
        </div>
      </div>
    </Modal>
  );
}

function AbsenceForm({ flatmate, onClose, onSaved }: { flatmate: Flatmate; onClose: () => void; onSaved: () => void }) {
  const [start, setStart] = useState(toISODate(new Date()));
  const [end, setEnd] = useState(toISODate(new Date(Date.now() + 13 * 86400000)));
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const days = Math.floor((fromISO(end).getTime() - fromISO(start).getTime()) / 86400000) + 1;

  const save = async () => {
    setSaving(true); setErr(null);
    if (fromISO(end) < fromISO(start)) { setErr("End date must be after start date."); setSaving(false); return; }
    try {
      const { error: e } = await supabase.from("absences").insert({ flatmate_id: flatmate.id, start_date: start, end_date: end, reason: reason.trim() || null });
      if (e) throw e;
      onSaved();
    } catch (e: any) { setErr(e?.message || "Save failed"); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={`Log absence · ${flatmate.name}`}>
      <div className="space-y-4">
        {err && <ErrorBanner message={err} />}
        <p className="text-sm text-ink-500">Absences reduce this flatmate's share of grocery, cook, and utility bills for the days they were away.</p>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">From</label><input type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></div>
          <div><label className="label">To</label><input type="date" className="input" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
        </div>
        {days > 0 && <div className="chip bg-amber-50 text-amber-700"><Plane className="h-3.5 w-3.5" /> {days} day{days === 1 ? "" : "s"} away</div>}
        <div><label className="label">Reason (optional)</label><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Went home for festival" /></div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={save} disabled={saving} className="btn-primary">{saving ? "Saving…" : <><Check className="h-4 w-4" /> Log absence</>}</button>
        </div>
      </div>
    </Modal>
  );
}
