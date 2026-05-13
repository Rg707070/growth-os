'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase, type Workout } from '@/lib/supabase';
import { Heatmap } from '@/components/Heatmap';
import { Trophy, Plus, Trash2, X, Wind } from 'lucide-react';

const INPUT = "w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500/50 transition-all mt-1";

function pace(w: Workout) {
  const p = w.duration_minutes / w.distance_km;
  const min = Math.floor(p), sec = Math.round((p - min) * 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export default function Running() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ distanceKm: 5, durationMinutes: 30, notes: '' });
  const [stats, setStats] = useState({ streak: 0, weekKm: 0, totalKm: 0, pbKm: 0, heatmap: Array(28).fill(0) });

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('workouts').select('*').order('created_at', { ascending: false });
    setWorkouts(data ?? []);

    const all = data ?? [];
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const weekStart = new Date(now); weekStart.setDate(now.getDate() - now.getDay());
    const heatmap = Array(28).fill(0);
    const streakDates = new Set<string>();
    let weekKm = 0;

    all.forEach(w => {
      const d = new Date(w.created_at);
      const diff = Math.round((now.getTime() - new Date(d.setHours(0,0,0,0)).getTime()) / 86400000);
      if (diff >= 0 && diff < 28) heatmap[27 - diff] += Number(w.distance_km);
      streakDates.add(w.created_at.slice(0, 10));
      if (d >= weekStart) weekKm += Number(w.distance_km);
    });

    // Binarize heatmap (0 or 1)
    const binaryHeatmap = heatmap.map(v => v > 0 ? 1 : 0);

    const sorted = [...streakDates].sort().reverse();
    let streak = 0;
    const today = new Date(); today.setHours(0,0,0,0);
    for (let i = 0; i < sorted.length; i++) {
      const d = new Date(sorted[i]); d.setHours(0,0,0,0);
      if (Math.round((today.getTime() - d.getTime()) / 86400000) === i) streak++;
      else break;
    }

    setStats({
      streak,
      weekKm,
      totalKm: all.reduce((s, w) => s + Number(w.distance_km), 0),
      pbKm: all.reduce((max, w) => Math.max(max, Number(w.distance_km)), 0),
      heatmap: binaryHeatmap,
    });
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from('workouts').insert({
      distance_km: form.distanceKm, duration_minutes: form.durationMinutes, notes: form.notes || null,
    });
    setForm({ distanceKm: 5, durationMinutes: 30, notes: '' });
    setShowForm(false); load();
  }

  async function del(id: number) {
    await supabase.from('workouts').delete().eq('id', id);
    load();
  }

  return (
    <div className="pt-8 pb-4 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black flex items-center gap-2">
          <Trophy size={18} style={{ color: '#22c55e' }} /> ריצה
        </h1>
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold active:scale-95 transition-all"
          style={{ background: '#22c55e', color: '#000' }}>
          <Plus size={14} /> רשום אימון
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { v: stats.streak, l: 'ימי רצף', hi: true },
          { v: stats.weekKm.toFixed(1), l: 'ק״מ השבוע' },
          { v: stats.totalKm.toFixed(0), l: 'סה״כ ק״מ' },
          { v: stats.pbKm.toFixed(1), l: 'שיא אישי' },
        ].map(({ v, l, hi }) => (
          <div key={l} className="rounded-2xl p-4 text-center" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <p className="text-2xl font-black" style={{ color: hi ? '#22c55e' : '#f1f5f9' }}>{v}</p>
            <p className="text-[10px] mt-1 font-medium" style={{ color: '#64748b' }}>{l}</p>
          </div>
        ))}
      </div>

      {/* Heatmap */}
      <div className="rounded-2xl p-4" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
        <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#64748b' }}>28 ימים אחרונים</p>
        <Heatmap data={stats.heatmap} />
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-2xl p-4 space-y-3" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">רישום אימון</h3>
            <button type="button" onClick={() => setShowForm(false)} style={{ color: '#64748b' }}><X size={16} /></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium" style={{ color: '#64748b' }}>מרחק (ק״מ)</label>
              <input type="number" step="0.1" min={0.1} max={100} className={INPUT}
                value={form.distanceKm} onChange={e => setForm({ ...form, distanceKm: Number(e.target.value) })} />
            </div>
            <div>
              <label className="text-xs font-medium" style={{ color: '#64748b' }}>דקות</label>
              <input type="number" min={1} max={600} className={INPUT}
                value={form.durationMinutes} onChange={e => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: '#64748b' }}>הערות</label>
            <input className={INPUT} placeholder="ריצה מהירה, אינטרוולים..." value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2.5 rounded-xl text-sm font-bold"
              style={{ background: '#22c55e', color: '#000' }}>שמור אימון</button>
            <button type="button" onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-xl text-sm" style={{ background: '#1e293b', color: '#94a3b8' }}>ביטול</button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#64748b' }}>אימונים</p>
        {loading && <div className="h-16 rounded-2xl animate-pulse" style={{ background: '#1e293b' }} />}
        {!loading && workouts.length === 0 && (
          <div className="rounded-2xl p-8 text-center text-sm" style={{ background: '#0f172a', border: '1px solid #1e293b', color: '#64748b' }}>יאללה נרוץ! 🏃</div>
        )}
        {workouts.map(w => (
          <div key={w.id} className="rounded-2xl p-3.5 flex items-center gap-3" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(34,197,94,0.15)' }}>
              <Wind size={16} style={{ color: '#22c55e' }} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-black">{w.distance_km} ק״מ</p>
              <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>{w.duration_minutes} דקות · {pace(w)} /ק״מ</p>
              {w.notes && <p className="text-xs mt-0.5 truncate" style={{ color: '#475569' }}>{w.notes}</p>}
            </div>
            <button onClick={() => del(w.id)} className="p-1.5 transition-colors" style={{ color: '#334155' }}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}