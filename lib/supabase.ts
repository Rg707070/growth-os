import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ─── Type helpers ───────────────────────────────────────────────

export type TorahSession = {
  id: number;
  subject: string;
  category: string;
  duration_minutes: number;
  notes: string | null;
  created_at: string;
};

export type Trade = {
  id: number;
  ticker: string;
  direction: 'long' | 'short';
  entry: number;
  stop: number;
  target1: number | null;
  target2: number | null;
  shares: number;
  risk_amount: number;
  commission: number;
  slippage: number;
  status: 'open' | 'closed';
  exit_price: number | null;
  realized_pnl: number;
  created_at: string;
};

export type Workout = {
  id: number;
  distance_km: number;
  duration_minutes: number;
  notes: string | null;
  created_at: string;
};

export type Habit = {
  id: number;
  name: string;
  category: string;
  created_at: string;
  completedToday?: boolean;
  streak?: number;
};

export type Task = {
  id: number;
  title: string;
  description: string | null;
  type: 'daily' | 'weekly' | 'oneoff';
  status: 'pending' | 'done' | 'skipped';
  due_date: string | null;
  created_at: string;
};

export type Book = {
  id: number;
  title: string;
  author: string | null;
  category: string;
  status: 'want_to_read' | 'reading' | 'completed';
  progress_percent: number;
  created_at: string;
};