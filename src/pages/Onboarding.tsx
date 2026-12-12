import { useState } from "react";
import { Home, Plus, Trash2, ArrowRight, Users, Phone, AtSign, CalendarDays, Sparkles, Check, UserPlus2, Palette } from "lucide-react";
import { supabase, Flatmate } from "@/lib/supabase";
import { AVATAR_COLORS, Avatar, avatarClass, initials } from "@/components/Avatar";
import { toISODate } from "@/lib/dates";
import { ErrorBanner } from "@/components/EmptyState";

type Draft = {
  name: string;
  phone: string;
  upi_id: string;
  avatar_color: string;
  joined_on: string;
};

const STEPS = [
  { id: 0, title: "Welcome", desc: "Set up your shared flat" },
  { id: 1, title: "Add flatmates", desc: "Who lives here?" },
  { id: 2, title: "Review & launch", desc: "Confirm your roster" },
];

function blankDraft(): Draft {
  return {
    name: "",
    phone: "",
    upi_id: "",
    avatar_color: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    joined_on: toISODate(new Date()),
  };
}

export function Onboarding({
  flatmates,
  reload,
  onEnterApp,
}: {
  flatmates: Flatmate[];
  reload: () => Promise<void>;
  onEnterApp: () => void;
}) {
  const [step, setStep] = useState(flatmates.length > 0 ? 2 : 0);
  const [drafts, setDrafts] = useState<Draft[]>([blankDraft()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateDraft = (idx: number, patch: Partial<Draft>) => {
    setDrafts((d) => d.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
  };

  const addDraft = () => setDrafts((d) => [...d, blankDraft()]);
  const removeDraft = (idx: number) => setDrafts((d) => d.filter((_, i) => i !== idx));

  const validDrafts = drafts.filter((d) => d.name.trim().length > 0);
  const canProceed = validDrafts.length >= 1;

  const saveAll = async () => {
    setSaving(true);
    setError(null);
    try {
      const rows = validDrafts.map((d) => ({
        name: d.name.trim(),
        phone: d.phone.trim() || null,
        upi_id: d.upi_id.trim() || null,
        avatar_color: d.avatar_color,
        joined_on: d.joined_on,
        is_active: true,
      }));
      const { error: insErr } = await supabase.from("flatmates").insert(rows);
      if (insErr) throw insErr;
      await reload();
      onEnterApp();
    } catch (e: any) {
      setError(e?.message || "Could not save flatmates");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-ink-50 via-white to-brand-50/40 flex flex-col">
      {/* Top bar */}
      <header className="h-16 flex items-center justify-between px-5 sm:px-8 border-b border-ink-100 bg-white/70 backdrop-blur sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-brand-600 grid place-items-center shadow-sm">
            <Home className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="font-display font-semibold text-ink-900 leading-tight">FlatShare</div>
            <div className="text-[11px] text-ink-400 leading-tight">Fair-split living</div>
          </div>
        </div>
        {flatmates.length > 0 && (
          <button onClick={onEnterApp} className="btn-ghost text-sm">
            Skip to app <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </header>

      {/* Stepper */}
      <div className="px-5 sm:px-8 pt-6">
        <div className="max-w-3xl mx-auto flex items-center gap-2 sm:gap-4">
          {STEPS.map((s, i) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <div key={s.id} className="flex items-center gap-2 sm:gap-4 flex-1">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`h-8 w-8 rounded-full grid place-items-center text-sm font-semibold transition-all ${
                      active ? "bg-brand-600 text-white shadow-glow" : done ? "bg-brand-100 text-brand-700" : "bg-ink-100 text-ink-400"
                    }`}
                  >
                    {done ? <Check className="h-4 w-4" /> : s.id + 1}
                  </div>
                  <div className="hidden sm:block">
                    <div className={`text-sm font-semibold leading-tight ${active || done ? "text-ink-900" : "text-ink-400"}`}>{s.title}</div>
                    <div className="text-[11px] text-ink-400 leading-tight">{s.desc}</div>
                  </div>
                </div>
                {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 rounded-full ${done ? "bg-brand-400" : "bg-ink-100"}`} />}
              </div>
            );
          })}
        </div>
      </div>

      <main className="flex-1 px-5 sm:px-8 py-8">
        <div className="max-w-3xl mx-auto">
          {error && <div className="mb-5"><ErrorBanner message={error} /></div>}

          {step === 0 && (
            <div className="animate-slide-up">
              <div className="card p-8 sm:p-10 text-center overflow-hidden relative">
                <div className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-brand-100/50 blur-2xl" />
                <div className="absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-accent-100/40 blur-2xl" />
                <div className="relative">
                  <div className="inline-flex items-center gap-1.5 chip bg-brand-50 text-brand-700 mb-5">
                    <Sparkles className="h-3.5 w-3.5" /> Flatmate operating system
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink-900 leading-tight">
                    Run your shared flat<br className="hidden sm:block" /> without the friction.
                  </h1>
                  <p className="mt-4 text-ink-500 max-w-xl mx-auto leading-relaxed">
                    Split bills fairly — even when someone went home for 15 days. Rotate chores
                    automatically. Settle up with a single UPI tap. Let's set up your flat in
                    three quick steps.
                  </p>
                  <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
                    <button onClick={() => setStep(1)} className="btn-primary text-base !py-3 !px-6">
                      Get started <ArrowRight className="h-4 w-4" />
                    </button>
                    {flatmates.length > 0 && (
                      <button onClick={onEnterApp} className="btn-secondary text-base !py-3 !px-6">
                        I already have flatmates
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 mt-6">
                {[
                  { t: "Pro-rated bills", d: "Splits adjust for days each flatmate was actually present.", icon: CalendarDays },
                  { t: "Smart chore rotation", d: "Auto-assigns weekly tasks with swap requests.", icon: Users },
                  { t: "UPI settlement", d: "One-tap net settlement links at month-end.", icon: AtSign },
                ].map((f) => (
                  <div key={f.t} className="card p-5 animate-fade-in">
                    <div className="h-10 w-10 rounded-xl bg-brand-50 grid place-items-center mb-3">
                      <f.icon className="h-5 w-5 text-brand-600" />
                    </div>
                    <div className="font-semibold text-ink-900 text-sm">{f.t}</div>
                    <p className="text-xs text-ink-500 mt-1 leading-relaxed">{f.d}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="animate-slide-up">
              <div className="flex items-end justify-between mb-5">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink-900">Who lives in the flat?</h2>
                  <p className="text-sm text-ink-500 mt-1">Add every flatmate. You can edit these later.</p>
                </div>
                <button onClick={addDraft} className="btn-primary">
                  <UserPlus2 className="h-4 w-4" /> Add flatmate
                </button>
              </div>

              <div className="space-y-4">
                {drafts.map((d, idx) => (
                  <div key={idx} className="card p-5 animate-scale-in">
                    <div className="flex items-start gap-4">
                      <div className="flex flex-col items-center gap-2 shrink-0">
                        <div className={`h-12 w-12 rounded-full grid place-items-center font-semibold ${avatarClass(d.avatar_color)}`}>
                          {initials(d.name || "?")}
                        </div>
                        <div className="flex items-center gap-0.5">
                          {AVATAR_COLORS.slice(0, 6).map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => updateDraft(idx, { avatar_color: c })}
                              className={`h-4 w-4 rounded-full ${avatarClass(c)} ring-1 ring-white ${d.avatar_color === c ? "ring-2 ring-ink-900" : ""}`}
                              aria-label={`Pick ${c} color`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex-1 grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="label">Name</label>
                          <input
                            className="input"
                            placeholder="e.g. Aarav Sharma"
                            value={d.name}
                            onChange={(e) => updateDraft(idx, { name: e.target.value })}
                            autoFocus={idx === 0}
                          />
                        </div>
                        <div>
                          <label className="label flex items-center gap-1"><Phone className="h-3 w-3" /> Phone</label>
                          <input
                            className="input"
                            placeholder="98xxxxxxxx"
                            value={d.phone}
                            onChange={(e) => updateDraft(idx, { phone: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="label flex items-center gap-1"><AtSign className="h-3 w-3" /> UPI ID</label>
                          <input
                            className="input"
                            placeholder="name@okbank"
                            value={d.upi_id}
                            onChange={(e) => updateDraft(idx, { upi_id: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="label flex items-center gap-1"><CalendarDays className="h-3 w-3" /> Joined on</label>
                          <input
                            type="date"
                            className="input"
                            value={d.joined_on}
                            onChange={(e) => updateDraft(idx, { joined_on: e.target.value })}
                          />
                        </div>
                      </div>

                      {drafts.length > 1 && (
                        <button
                          onClick={() => removeDraft(idx)}
                          className="btn-ghost !p-2 rounded-lg text-red-500 hover:bg-red-50 shrink-0"
                          aria-label="Remove flatmate"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between mt-6">
                <button onClick={() => setStep(0)} className="btn-secondary">Back</button>
                <button
                  onClick={() => setStep(2)}
                  disabled={!canProceed}
                  className="btn-primary"
                >
                  Review {validDrafts.length} flatmate{validDrafts.length === 1 ? "" : "s"} <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-slide-up">
              <div className="card p-6 sm:p-8">
                <h2 className="font-display text-xl font-semibold text-ink-900">Review your roster</h2>
                <p className="text-sm text-ink-500 mt-1">Confirm these flatmates and launch the flat dashboard.</p>

                <div className="mt-6 space-y-3">
                  {validDrafts.map((d, i) => (
                    <div key={i} className="flex items-center gap-4 p-3 rounded-xl bg-ink-50 border border-ink-100 animate-fade-in">
                      <Avatar flatmate={{ ...d, id: "", is_active: true, created_at: "" } as Flatmate} size="md" />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-ink-900 truncate">{d.name}</div>
                        <div className="text-xs text-ink-500 flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                          {d.phone && <span>{d.phone}</span>}
                          {d.upi_id && <span>{d.upi_id}</span>}
                          <span>Joined {new Date(d.joined_on).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                        </div>
                      </div>
                      <button onClick={() => { removeDraft(i); setStep(1); }} className="btn-ghost !p-2 rounded-lg text-xs">
                        Edit
                      </button>
                    </div>
                  ))}
                  {validDrafts.length === 0 && (
                    <p className="text-sm text-ink-500">No flatmates to review yet. Go back and add at least one name.</p>
                  )}
                </div>
              </div>

              <div className="flex justify-between mt-6">
                <button onClick={() => setStep(1)} className="btn-secondary">Back</button>
                <button onClick={saveAll} disabled={!canProceed || saving} className="btn-primary">
                  {saving ? "Saving…" : <>Launch flat <Sparkles className="h-4 w-4" /></>}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
