/*
# FlatShare Manager — Core Schema

## Purpose
A flatmate operating system that handles pro-rated expense splitting alongside a rotating chore scheduler, with UPI settlement at month-end.

## New Tables

1. `flatmates` — the people living in the shared flat / PG
   - id (uuid PK)
   - name (text, not null) — display name
   - phone (text) — contact, used for UPI
   - upi_id (text) — UPI handle for settlement links
   - avatar_color (text) — pastel color used for avatar chips in the UI
   - joined_on (date) — day the flatmate joined the flat
   - is_active (boolean, default true) — whether currently living in the flat
   - created_at (timestamptz)

2. `absences` — records when a flatmate is away (drives pro-rating)
   - id (uuid PK)
   - flatmate_id (uuid FK → flatmates, cascade delete)
   - start_date (date, not null)
   - end_date (date, not null)
   - reason (text) — e.g. "went home", "trip"
   - created_at (timestamptz)

3. `expenses` — shared bills and purchases
   - id (uuid PK)
   - title (text, not null) — e.g. "Groceries — November week 2"
   - category (text, not null) — groceries | utilities | cook_maid | wifi | other
   - amount (numeric(12,2), not null) — total amount in INR
   - paid_by (uuid FK → flatmates) — who fronted the money
   - split_method (text, not null default 'prorated') — prorated | equal | custom
   - billing_month (text) — 'YYYY-MM' bucket for month-end settlement
   - expense_date (date, not null) — date the expense was incurred
   - created_at (timestamptz)

4. `expense_splits` — computed share per flatmate per expense
   - id (uuid PK)
   - expense_id (uuid FK → expenses, cascade delete)
   - flatmate_id (uuid FK → flatmates, cascade delete)
   - days_present (int) — days present during the expense's billing period
   - share_amount (numeric(12,2), not null) — what this flatmate owes
   - created_at (timestamptz)

5. `chores` — the recurring household tasks
   - id (uuid PK)
   - title (text, not null) — e.g. "Take out trash"
   - description (text)
   - frequency (text, not null default 'weekly') — weekly | daily
   - icon (text) — lucide icon name hint for UI
   - is_active (boolean, default true)
   - created_at (timestamptz)

6. `chore_assignments` — who is responsible for a chore in a given week
   - id (uuid PK)
   - chore_id (uuid FK → chores, cascade delete)
   - flatmate_id (uuid FK → flatmates, cascade delete)
   - week_start (date, not null) — Monday of the assignment week
   - status (text, not null default 'assigned') — assigned | done | swapped
   - completed_at (timestamptz)
   - created_at (timestamptz)

7. `swap_requests` — requests to trade chore assignments
   - id (uuid PK)
   - assignment_id (uuid FK → chore_assignments, cascade delete)
   - requester_id (uuid FK → flatmates) — who wants to swap
   - target_id (uuid FK → flatmates) — who they want to swap with
   - status (text, not null default 'pending') — pending | approved | declined
   - note (text)
   - created_at (timestamptz)
   - resolved_at (timestamptz)

## Security
This is a no-auth single-tenant demo app (no sign-in screen) — all data is intentionally shared so the class demo works. RLS is enabled on every table with full CRUD granted to `anon, authenticated` using `USING (true)` / `WITH CHECK (true)` because the data is deliberately public/shared within the flat.

## Notes
1. No `user_id` / `auth.users` references — this is a single-tenant app.
2. All amounts are NUMERIC to avoid rounding errors in money math.
3. Pro-rating is computed in the frontend using `absences` + `expenses.billing_month` / `expense_date`.
4. Cascade deletes keep the data tree clean when a flatmate or expense is removed.
*/

CREATE TABLE IF NOT EXISTS flatmates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text,
  upi_id text,
  avatar_color text DEFAULT 'sky',
  joined_on date NOT NULL DEFAULT CURRENT_DATE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS absences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  flatmate_id uuid NOT NULL REFERENCES flatmates(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'other',
  amount numeric(12,2) NOT NULL,
  paid_by uuid REFERENCES flatmates(id) ON DELETE SET NULL,
  split_method text NOT NULL DEFAULT 'prorated',
  billing_month text,
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS expense_splits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id uuid NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  flatmate_id uuid NOT NULL REFERENCES flatmates(id) ON DELETE CASCADE,
  days_present int NOT NULL DEFAULT 0,
  share_amount numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  frequency text NOT NULL DEFAULT 'weekly',
  icon text DEFAULT 'Trash2',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chore_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chore_id uuid NOT NULL REFERENCES chores(id) ON DELETE CASCADE,
  flatmate_id uuid NOT NULL REFERENCES flatmates(id) ON DELETE CASCADE,
  week_start date NOT NULL,
  status text NOT NULL DEFAULT 'assigned',
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS swap_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES chore_assignments(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL REFERENCES flatmates(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES flatmates(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending',
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

-- Enable RLS on all tables
ALTER TABLE flatmates ENABLE ROW LEVEL SECURITY;
ALTER TABLE absences ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE chores ENABLE ROW LEVEL SECURITY;
ALTER TABLE chore_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE swap_requests ENABLE ROW LEVEL SECURITY;

-- Grants: full CRUD for the anon-key client (no-auth single-tenant app)
GRANT SELECT, INSERT, UPDATE, DELETE ON flatmates TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON absences TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON expenses TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON expense_splits TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON chores TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON chore_assignments TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON swap_requests TO anon, authenticated;

-- Policies: data is intentionally shared within the flat (no-auth app)
CREATE POLICY "flatmates_all" ON flatmates FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "flatmates_ins" ON flatmates FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "flatmates_upd" ON flatmates FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "flatmates_del" ON flatmates FOR DELETE TO anon, authenticated USING (true);

CREATE POLICY "absences_all" ON absences FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "absences_ins" ON absences FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "absences_upd" ON absences FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "absences_del" ON absences FOR DELETE TO anon, authenticated USING (true);

CREATE POLICY "expenses_all" ON expenses FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "expenses_ins" ON expenses FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "expenses_upd" ON expenses FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "expenses_del" ON expenses FOR DELETE TO anon, authenticated USING (true);

CREATE POLICY "expense_splits_all" ON expense_splits FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "expense_splits_ins" ON expense_splits FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "expense_splits_upd" ON expense_splits FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "expense_splits_del" ON expense_splits FOR DELETE TO anon, authenticated USING (true);

CREATE POLICY "chores_all" ON chores FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "chores_ins" ON chores FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "chores_upd" ON chores FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "chores_del" ON chores FOR DELETE TO anon, authenticated USING (true);

CREATE POLICY "chore_assignments_all" ON chore_assignments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "chore_assignments_ins" ON chore_assignments FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "chore_assignments_upd" ON chore_assignments FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "chore_assignments_del" ON chore_assignments FOR DELETE TO anon, authenticated USING (true);

CREATE POLICY "swap_requests_all" ON swap_requests FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "swap_requests_ins" ON swap_requests FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "swap_requests_upd" ON swap_requests FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "swap_requests_del" ON swap_requests FOR DELETE TO anon, authenticated USING (true);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_absences_flatmate ON absences(flatmate_id);
CREATE INDEX IF NOT EXISTS idx_expenses_paid_by ON expenses(paid_by);
CREATE INDEX IF NOT EXISTS idx_expenses_month ON expenses(billing_month);
CREATE INDEX IF NOT EXISTS idx_splits_expense ON expense_splits(expense_id);
CREATE INDEX IF NOT EXISTS idx_splits_flatmate ON expense_splits(flatmate_id);
CREATE INDEX IF NOT EXISTS idx_assignments_week ON chore_assignments(week_start);
CREATE INDEX IF NOT EXISTS idx_assignments_chore ON chore_assignments(chore_id);
CREATE INDEX IF NOT EXISTS idx_assignments_flatmate ON chore_assignments(flatmate_id);
CREATE INDEX IF NOT EXISTS idx_swaps_assignment ON swap_requests(assignment_id);

-- Seed a few default chores so the scheduler is usable immediately
INSERT INTO chores (title, description, frequency, icon)
SELECT 'Take out the trash', 'Empty all bins and replace liners', 'weekly', 'Trash2'
WHERE NOT EXISTS (SELECT 1 FROM chores WHERE title = 'Take out the trash');

INSERT INTO chores (title, description, frequency, icon)
SELECT 'Refill water cans', 'Order / fetch new 20L water cans', 'weekly', 'Droplets'
WHERE NOT EXISTS (SELECT 1 FROM chores WHERE title = 'Refill water cans');

INSERT INTO chores (title, description, frequency, icon)
SELECT 'Pay the bills', 'Electricity, Wi-Fi, cook/maid for the week', 'weekly', 'ReceiptText'
WHERE NOT EXISTS (SELECT 1 FROM chores WHERE title = 'Pay the bills');

INSERT INTO chores (title, description, frequency, icon)
SELECT 'Clean common area', 'Sweep + mop living room and kitchen', 'weekly', 'Sparkles'
WHERE NOT EXISTS (SELECT 1 FROM chores WHERE title = 'Clean common area');
