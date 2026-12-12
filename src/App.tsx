import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { useFlatData } from "@/hooks/useFlatData";
import { PageId } from "@/lib/nav";
import { Shell } from "@/components/Shell";
import { Onboarding } from "@/pages/Onboarding";
import { Dashboard } from "@/pages/Dashboard";
import { Flatmates } from "@/pages/Flatmates";
import { Expenses } from "@/pages/Expenses";
import { Chores } from "@/pages/Chores";
import { Settle } from "@/pages/Settle";

export default function App() {
  const data = useFlatData();
  const [page, setPage] = useState<PageId>("dashboard");
  const [onboardingDone, setOnboardingDone] = useState<boolean>(() => {
    return localStorage.getItem("flatshare_onboarded") === "1";
  });

  const hasFlatmates = data.flatmates.length > 0;

  // If we've onboarded but somehow have no flatmates, show onboarding again.
  useEffect(() => {
    if (!data.loading && onboardingDone && !hasFlatmates) {
      setOnboardingDone(false);
    }
  }, [data.loading, onboardingDone, hasFlatmates]);

  const flatmateName = useMemo(() => {
    const map = new Map(data.flatmates.map((f) => [f.id, f.name]));
    return (id: string | null) => (id ? map.get(id) || "Someone" : "—");
  }, [data.flatmates]);

  if (data.loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-ink-50">
        <div className="flex flex-col items-center gap-3 animate-fade-in">
          <Loader2 className="h-8 w-8 text-brand-600 animate-spin" />
          <p className="text-sm text-ink-500">Loading your flat…</p>
        </div>
      </div>
    );
  }

  if (!onboardingDone) {
    return (
      <Onboarding
        flatmates={data.flatmates}
        reload={data.reload}
        onEnterApp={() => {
          localStorage.setItem("flatshare_onboarded", "1");
          setOnboardingDone(true);
          setPage("dashboard");
        }}
      />
    );
  }

  return (
    <Shell
      page={page}
      setPage={setPage}
      flatmates={data.flatmates}
      onHome={() => {
        localStorage.removeItem("flatshare_onboarded");
        setOnboardingDone(false);
      }}
    >
      {page === "dashboard" && <Dashboard data={data} flatmateName={flatmateName} setPage={setPage} />}
      {page === "flatmates" && <Flatmates data={data} reload={data.reload} />}
      {page === "expenses" && <Expenses data={data} reload={data.reload} flatmateName={flatmateName} />}
      {page === "chores" && <Chores data={data} reload={data.reload} />}
      {page === "settle" && <Settle data={data} reload={data.reload} flatmateName={flatmateName} />}
    </Shell>
  );
}
