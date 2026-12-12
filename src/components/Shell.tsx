import { ReactNode, useState } from "react";
import { Menu, X, Home } from "lucide-react";
import { NAV_ITEMS, PageId } from "@/lib/nav";
import { Avatar } from "@/components/Avatar";
import { Flatmate } from "@/lib/supabase";

export function Shell({
  page,
  setPage,
  flatmates,
  onHome,
  children,
}: {
  page: PageId;
  setPage: (p: PageId) => void;
  flatmates: Flatmate[];
  onHome: () => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeFlatmates = flatmates.filter((f) => f.is_active);

  const Sidebar = (
    <aside className="flex flex-col h-full w-64 bg-white border-r border-ink-100 shrink-0">
      <button
        onClick={onHome}
        className="flex items-center gap-2.5 px-5 h-16 border-b border-ink-100 group"
      >
        <div className="h-9 w-9 rounded-xl bg-brand-600 grid place-items-center shadow-sm">
          <Home className="h-5 w-5 text-white" />
        </div>
        <div className="text-left">
          <div className="font-display font-semibold text-ink-900 leading-tight">FlatShare</div>
          <div className="text-[11px] text-ink-400 leading-tight">Fair-split living</div>
        </div>
      </button>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = page === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => {
                setPage(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                active
                  ? "bg-brand-50 text-brand-700"
                  : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "text-brand-600" : "text-ink-400 group-hover:text-ink-600"}`} />
              <div className="flex-1 text-left">
                <div className="leading-tight">{item.label}</div>
                <div className="text-[11px] text-ink-400 leading-tight">{item.hint}</div>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-ink-100">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-400 mb-2">In the flat</div>
        <div className="flex -space-x-2">
          {activeFlatmates.slice(0, 5).map((f) => (
            <div key={f.id} className="ring-2 ring-white rounded-full">
              <Avatar flatmate={f} size="sm" />
            </div>
          ))}
          {activeFlatmates.length === 0 && (
            <span className="text-xs text-ink-400">No flatmates yet</span>
          )}
        </div>
        {activeFlatmates.length > 0 && (
          <div className="text-xs text-ink-500 mt-2">{activeFlatmates.length} active flatmate{activeFlatmates.length === 1 ? "" : "s"}</div>
        )}
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen flex bg-ink-50">
      {/* Desktop sidebar */}
      <div className="hidden lg:block sticky top-0 h-screen">{Sidebar}</div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex animate-fade-in">
          <div className="absolute inset-0 bg-ink-950/40" onClick={() => setMobileOpen(false)} />
          <div className="relative animate-slide-up">{Sidebar}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top bar */}
        <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-ink-100 h-14 flex items-center justify-between px-4">
          <button onClick={() => setMobileOpen(true)} className="btn-ghost !p-2 rounded-lg" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-brand-600 grid place-items-center">
              <Home className="h-4 w-4 text-white" />
            </div>
            <span className="font-display font-semibold text-ink-900">FlatShare</span>
          </div>
          <button onClick={onHome} className="btn-ghost !p-2 rounded-lg" aria-label="Home">
            <X className="h-5 w-5" />
          </button>
        </div>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
