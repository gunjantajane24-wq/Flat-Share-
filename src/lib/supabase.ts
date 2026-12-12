import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  // Helpful during local dev if env is missing; the hosted env always has these.
  console.warn("Supabase env vars are missing. Check VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
  },
});

export type Flatmate = {
  id: string;
  name: string;
  phone: string | null;
  upi_id: string | null;
  avatar_color: string;
  joined_on: string;
  is_active: boolean;
  created_at: string;
};

export type Absence = {
  id: string;
  flatmate_id: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  created_at: string;
};

export type Expense = {
  id: string;
  title: string;
  category: string;
  amount: number;
  paid_by: string | null;
  split_method: string;
  billing_month: string | null;
  expense_date: string;
  created_at: string;
};

export type ExpenseSplit = {
  id: string;
  expense_id: string;
  flatmate_id: string;
  days_present: number;
  share_amount: number;
  created_at: string;
};

export type Chore = {
  id: string;
  title: string;
  description: string | null;
  frequency: string;
  icon: string;
  is_active: boolean;
  created_at: string;
};

export type ChoreAssignment = {
  id: string;
  chore_id: string;
  flatmate_id: string;
  week_start: string;
  status: string;
  completed_at: string | null;
  created_at: string;
};

export type SwapRequest = {
  id: string;
  assignment_id: string;
  requester_id: string;
  target_id: string;
  status: string;
  note: string | null;
  created_at: string;
  resolved_at: string | null;
};
