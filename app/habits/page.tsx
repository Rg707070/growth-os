'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { CheckSquare, Plus, Trash2, X, Check } from 'lucide-react';

const CATEGORIES = ['תפילה', 'תורה', 'כושר', 'צמיחה', 'בריאות', 'אחר'];
const INPUT = "w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500/50 transition-all mt-1";
const TODAY = () => new Date().toISOString().slice(0, 10);

type HabitRow = { id: number; name: string; category: string; completedToday: boolean; streak: number };

export default function Habits() {
  const [habits, setHabits] = useState<HabitRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'תפילה' });

  const load = useCallback(async () => {
    setLoading(true);
    const today = TODAY();
    const { data: habitsRaw } = await supabase.from('habits').select('*').order('created_at');
    const { data: completions } = await supabase.from('habit_completions').select('habit_id, date');

    const habits: HabitRow[] = (habitsRaw ?? []).map(h => {
      const hc = (completions ?? []).filter(c => c.habit_id === h.id);
      const completedToday = hc.some(c => c.date === today);

      // Streak
      const dates = [...new Set(hc.map(c => c.date))].sort().reverse();
      let streak = 0;
      const t = new Date(today); t.setHours(0,0,0,0);
      for (let i = 0; i < dates.length; i++) {
        const d = new Date(dates[i]); d.setHours(0,0,0,0);
        if (Math.round((t.getTime() - d.getTime()) / 86400000) === i) streak++;
        else break;
      }

      return { id: h.id, name: h.name, category: h.category, completedToday, streak };
    });

    setHabits(habits);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    await supabase.from('habits').insert({ name: form.name, category: form.category });
    setForm({ name: '', category: 'תפילה' });
    setShowForm(false); load();
  }

  async function check(id: number) {
    await supabase.from('habit_completions').upsert({ habit_id: id, date: TODAY() }, { onConflict: 'habit_id,date' });
    load();
  }

  async function del(id: number) {
    await supabase.from('habits').delete().eq('id', id);
    load();
  }

  const done = habits.filter(h => h.completedToday).length;
  const progress = habits.length > 0 ? (done / habits.length) * 100 : 0;

  return (
    <div className="pt-8 pb-4 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black flex items-center gap-2">
          <CheckSquare size={18} style={{ color: '#a855f7' }} /> הרגלים
        </h1>
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold active:scale-95 transition-all"
          style={{ background: '#a855f7', color: '#fff' }}>
          <Plus size={14} /> הרגל חדש
        </button>
      </div>

      {/* Progress */}
      {habits.length > 0 && (
        <div className="rounded-2xl p-4 space-y-2.5" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#64748b' }}>התקדמות יומית</p>
            <p className="text-sm font-black" style={{ color: '#a855f7' }}>{done}/{habits.length}</p>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#1e293b' }}>
            <div className="h-full rounded-full transition-all duration-700 ease-out"
              style={{ width: `${progress}%`, background: '#a855f7' }} />
          </div>
          {done === habits.length && habits.length > 0 && (
            <p className="text-xs font-bold text-center" style={{ color: '#a855f7' }}>🔥 כל ההרגלים הושלמו היום!</p>
          )}
        </div>
      )}

      {/* Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="rounded-2xl p-4 space-y-3" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">הרגל חדש</h3>
            <button type="button" onClick={() => setShowForm(false)} style={{ color: '#64748b' }}><X size={16} /></button>
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: '#64748b' }}>שם</label>
            <input className={INPUT} placeholder="תפילת שחרית..." value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} required autoFocus />
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: '#64748b' }}>קטגוריה</label>
            <select className={INPUT} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2.5 rounded-xl text-sm font-bold"
              style={{ background: '#a855f7', color: '#fff' }}>הוסף הרגל</button>
            <button type="button" onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-xl text-sm" style={{ background: '#1e293b', color: '#94a3b8' }}>ביטול</button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="space-y-2">
        {loading && [1,2,3].map(i => <div key={i} className="h-16 rounded-2xl animate-pulse" style={{ background: '#1e293b' }} />)}
        {!loading && habits.length === 0 && (
          <div className="rounded-2xl p-8 text-center text-sm" style={{ background: '#0f172a', border: '1px solid #1e293b', color: '#64748b' }}>
            הוסף את ההרגל הראשון שלך!
          </div>
        )}
        {habits.map(h => (
          <div key={h.id} className="rounded-2xl p-3.5 flex items-center gap-3 transition-all"
            style={{
              background: h.completedToday ? 'rgba(168,85,247,0.06)' : '#0f172a',
              border: `1px solid ${h.completedToday ? 'rgba(168,85,247,0.3)' : '#1e293b'}`,
            }}>
            <button onClick={() => !h.completedToday && check(h.id)}
              className="w-8 h-8 rounded-xl border-2 flex items-center justify-center flex-shrink-0 transition-all"
              style={h.completedToday
                ? { background: '#a855f7', borderColor: '#a855f7' }
                : { borderColor: '#334155' }}>
              {h.completedToday && <Check size={14} className="text-white" strokeWidth={3} />}
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold" style={{ color: h.completedToday ? '#a855f7' : '#f1f5f9' }}>{h.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs" style={{ color: '#64748b' }}>{h.category}</span>
                {h.streak > 0 && (
                  <span className="text-xs font-bold" style={{ color: '#f59e0b' }}>{h.streak} ימים ✦</span>
                )}
              </div>
            </div>
            <button onClick={() => del(h.id)} className="p-1.5 transition-colors" style={{ color: '#334155' }}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}