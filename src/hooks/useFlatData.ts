import { useCallback, useEffect, useState } from "react";
import { supabase, Absence, Chore, ChoreAssignment, Expense, Flatmate, SwapRequest } from "@/lib/supabase";

export type FlatData = {
  flatmates: Flatmate[];
  absences: Absence[];
  expenses: Expense[];
  chores: Chore[];
  assignments: ChoreAssignment[];
  swaps: SwapRequest[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

export function useFlatData(): FlatData {
  const [flatmates, setFlatmates] = useState<Flatmate[]>([]);
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [chores, setChores] = useState<Chore[]>([]);
  const [assignments, setAssignments] = useState<ChoreAssignment[]>([]);
  const [swaps, setSwaps] = useState<SwapRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setError(null);
    try {
      const [fm, ab, ex, ch, asg, sw] = await Promise.all([
        supabase.from("flatmates").select("*").order("created_at", { ascending: true }),
        supabase.from("absences").select("*").order("start_date", { ascending: false }),
        supabase.from("expenses").select("*").order("expense_date", { ascending: false }),
        supabase.from("chores").select("*").order("created_at", { ascending: true }),
        supabase.from("chore_assignments").select("*").order("week_start", { ascending: false }),
        supabase.from("swap_requests").select("*").order("created_at", { ascending: false }),
      ]);

      const errs = [fm.error, ab.error, ex.error, ch.error, asg.error, sw.error].filter(Boolean);
      if (errs.length) throw errs[0];

      setFlatmates(fm.data || []);
      setAbsences(ab.data || []);
      setExpenses(ex.data || []);
      setChores(ch.data || []);
      setAssignments(asg.data || []);
      setSwaps(sw.data || []);
    } catch (e: any) {
      setError(e?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { flatmates, absences, expenses, chores, assignments, swaps, loading, error, reload };
}
