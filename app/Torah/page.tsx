'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase, type TorahSession } from '@/lib/supabase';
import { Heatmap } from '@/components/Heatmap';
import { BookOpen, Plus, Trash2, X, Search, ExternalLink } from 'lucide-react';

const CATEGORIES = ['גמרא עיון', 'גמרא בקיאות', 'הלכה', 'מוסר', 'מחשבה', 'אחר'];
const INPUT = "w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500/50 transition-all mt-1";

type Tab = 'sessions' | 'sefaria';

interface SefariaText { ref: string; heRef?: string; he: string | string[]; }

export default function Torah() {
  const [tab, setTab] = useState<Tab>('sessions');
  const [sessions, setSessions] = useState<TorahSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ streak: 0, total: 0, hours: 0, heatmap: Array(28).fill(0) });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ subject: '', category: 'גמרא עיון', durationMinutes: 60, notes: '' });

  // Sefaria
  const [sefariaRef, setSefariaRef] = useState('');
  const [sefariaResult, setSefariaResult] = useState<SefariaText | null>(null);
  const [sefariaLoading, setSefariaLoading] = useState(false);
  const [sefariaError, setSefariaError] = useState('');
  const [completions, setCompletions] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('torah_sessions').select('*').order('created_at', { ascending: false });
    setSessions(data ?? []);

    // Compute stats
    const all = data ?? [];
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const heatmap = Array(28).fill(0);
    const streakDates = new Set<string>();
    all.forEach(s => {
      const d = new Date(s.created_at);
      const diff = Math.round((now.getTime() - d.setHours(0,0,0,0)) / 86400000);
      if (diff >= 0 && diff < 28) heatmap[27 - diff]++;
      streakDates.add(s.created_at.slice(0, 10));
    });
    const sortedDates = [...streakDates].sort().reverse();
    let streak = 0;
    const today = new Date(); today.setHours(0,0,0,0);
    for (let i = 0; i < sortedDates.length; i++) {
      const d = new Date(sortedDates[i]); d.setHours(0,0,0,0);
      if (Math.round((today.getTime() - d.getTime()) / 86400000) === i) streak++;
      else break;
    }
    setStats({
      streak,
      total: all.length,
      hours: Math.round(all.reduce((s, r) => s + r.duration_minutes, 0) / 60),
      heatmap,
    });
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.subject.trim()) return;
    await supabase.from('torah_sessions').insert({
      subject: form.subject, category: form.category,
      duration_minutes: form.durationMinutes, notes: form.notes || null,
    });
    setForm({ subject: '', category: 'גמרא עיון', durationMinutes: 60, notes: '' });
    setShowForm(false);
    load();
  }

  async function del(id: number) {
    await supabase.from('torah_sessions').delete().eq('id', id);
    load();
  }

  async function handleRefChange(val: string) {
    setSefariaRef(val);
    setSefariaResult(null);
    setSefariaError('');
    if (timer.current) clearTimeout(timer.current);
    if (!val.trim() || val.length < 2) { setCompletions([]); return; }
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`https://www.sefaria.org/api/name/${encodeURIComponent(val)}?limit=6`);
        const data = await res.json();
        setCompletions((data.completions ?? []).slice(0, 6));
      } catch { setCompletions([]); }
    }, 350);
  }

  async function fetchSefaria(ref: string) {
    if (!ref.trim()) return;
    setSefariaLoading(true); setSefariaError(''); setSefariaResult(null); setCompletions([]);
    try {
      const res = await fetch(`https://www.sefaria.org/api/texts/${encodeURIComponent(ref.trim())}?lang=he&commentary=0&context=0`);
      if (!res.ok) throw new Error('לא נמצא');
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setSefariaResult({ ref: data.ref ?? ref, heRef: data.heRef, he: data.he });
    } catch (err) {
      setSefariaError(err instanceof Error ? err.message : 'שגיאה');
    } finally { setSefariaLoading(false); }
  }

  async function saveAsLearned() {
    if (!sefariaResult) return;
    const subject = sefariaResult.heRef ?? sefariaResult.ref;
    await supabase.from('torah_sessions').insert({ subject, category: 'גמרא עיון', duration_minutes: 30, notes: 'נלמד דרך Sefaria' });
    load();
  }

  function heText(he: string | string[]): string {
    if (typeof he === 'string') return he;
    return (he as (string | string[])[]).map(i => typeof i === 'string' ? i : i.join(' ')).join('\n');
  }

  return (
    <div className="pt-8 pb-4 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black flex items-center gap-2">
          <BookOpen size={18} style={{ color: '#f59e0b' }} /> תורה
        </h1>
        {tab === 'sessions' && (
          <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold active:scale-95 transition-all"
            style={{ background: '#f59e0b', color: '#000' }}>
            <Plus size={14} /> רשום סדר
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        {[{ v: stats.streak, l: 'ימי רצף', hi: true }, { v: stats.total, l: 'סדרים' }, { v: stats.hours, l: 'שעות' }].map(({ v, l, hi }) => (
          <div key={l} className="rounded-2xl p-3 text-center" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <p className="text-2xl font-black" style={{ color: hi ? '#f59e0b' : '#f1f5f9' }}>{v}</p>
            <p className="text-[10px] mt-0.5 font-medium" style={{ color: '#64748b' }}>{l}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-2xl" style={{ background: '#0f172a' }}>
        {[['sessions', 'יומן לימוד'], ['sefaria', 'ספריא 🔍']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key as Tab)}
            className="flex-1 py-2 rounded-xl text-sm font-semibold transition-all"
            style={tab === key ? { background: '#1e293b', color: '#f59e0b' } : { color: '#64748b' }}>
            {label}
          </button>
        ))}
      </div>

      {/* Sessions Tab */}
      {tab === 'sessions' && (
        <>
          {/* Heatmap */}
          <div className="rounded-2xl p-4" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#64748b' }}>28 ימים אחרונים</p>
            <Heatmap data={stats.heatmap} />
          </div>

          {/* Form */}
          {showForm && (
            <form onSubmit={handleSubmit} className="rounded-2xl p-4 space-y-3" style={{ background: '#0f172a', border: '1px solid #292524' }}>
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">סדר חדש</h3>
                <button type="button" onClick={() => setShowForm(false)} style={{ color: '#64748b' }}><X size={16} /></button>
              </div>
              <div>
                <label className="text-xs font-medium" style={{ color: '#64748b' }}>נושא</label>
                <input className={INPUT} placeholder="גמרא בבא מציעא דף לב..." value={form.subject}
                  onChange={e => setForm({ ...form, subject: e.target.value })} required autoFocus />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium" style={{ color: '#64748b' }}>קטגוריה</label>
                  <select className={INPUT} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium" style={{ color: '#64748b' }}>דקות</label>
                  <input type="number" className={INPUT} value={form.durationMinutes} min={5} max={360}
                    onChange={e => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium" style={{ color: '#64748b' }}>הערות</label>
                <input className={INPUT} placeholder="חידוש שלמדתי..." value={form.notes}
                  onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                  style={{ background: '#f59e0b', color: '#000' }}>שמור סדר</button>
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 py-2.5 rounded-xl text-sm" style={{ background: '#1e293b', color: '#94a3b8' }}>ביטול</button>
              </div>
            </form>
          )}

          {/* List */}
          <div className="space-y-2">
            {loading && <div className="h-16 rounded-2xl animate-pulse" style={{ background: '#1e293b' }} />}
            {!loading && sessions.length === 0 && (
              <div className="rounded-2xl p-8 text-center text-sm" style={{ background: '#0f172a', border: '1px solid #1e293b', color: '#64748b' }}>עוד אין סדרים. התחל לרשום!</div>
            )}
            {sessions.map(s => (
              <div key={s.id} className="rounded-2xl p-3.5 flex items-center gap-3" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{s.subject}</p>
                  <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>{s.category} · {s.duration_minutes} דקות</p>
                  {s.notes && <p className="text-xs mt-0.5 truncate" style={{ color: '#475569' }}>{s.notes}</p>}
                </div>
                <button onClick={() => del(s.id)} className="p-1.5 transition-colors" style={{ color: '#334155' }}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Sefaria Tab */}
      {tab === 'sefaria' && (
        <div className="space-y-4">
          <div className="rounded-2xl p-4 space-y-3" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#64748b' }}>חיפוש מקורות — Sefaria</p>
            <p className="text-xs" style={{ color: '#475569' }}>הקלד: "Berakhot 2a" · "Genesis 1:1" · "Mishnah Avot 1:1"</p>
            <div className="relative">
              <div className="flex gap-2">
                <input className={INPUT.replace('mt-1', '')} placeholder="Berakhot 2a" value={sefariaRef}
                  dir="ltr"
                  onChange={e => handleRefChange(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); fetchSefaria(sefariaRef); } }} />
                <button onClick={() => fetchSefaria(sefariaRef)} disabled={sefariaLoading || !sefariaRef.trim()}
                  className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold disabled:opacity-50"
                  style={{ background: '#f59e0b', color: '#000' }}>
                  <Search size={14} /> {sefariaLoading ? '...' : 'הבא'}
                </button>
              </div>
              {completions.length > 0 && (
                <div className="absolute top-full right-0 left-0 z-10 mt-1 rounded-xl overflow-hidden shadow-xl" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
                  {completions.map(c => (
                    <button key={c} onClick={() => { setSefariaRef(c); setCompletions([]); fetchSefaria(c); }}
                      className="w-full text-right px-3 py-2.5 text-sm transition-colors hover:bg-slate-800 border-b last:border-0"
                      style={{ borderColor: '#1e293b', color: '#f1f5f9' }} dir="ltr">
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {sefariaError && (
            <div className="rounded-2xl p-4 text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}>
              {sefariaError === 'לא נמצא' ? 'לא נמצא מקור. נסה: Berakhot 2a' : sefariaError}
            </div>
          )}

          {sefariaLoading && (
            <div className="rounded-2xl p-6 flex items-center justify-center animate-pulse" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
              <p className="text-sm" style={{ color: '#64748b' }}>טוען מ-Sefaria...</p>
            </div>
          )}

          {sefariaResult && (
            <div className="rounded-2xl p-4 space-y-3" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-black text-base">{sefariaResult.heRef ?? sefariaResult.ref}</p>
                  {sefariaResult.heRef && <p className="text-xs mt-0.5" style={{ color: '#64748b' }} dir="ltr">{sefariaResult.ref}</p>}
                </div>
                <a href={`https://www.sefaria.org/${sefariaResult.ref.replace(/ /g, '_')}`} target="_blank" rel="noopener noreferrer"
                  className="p-2 transition-colors" style={{ color: '#64748b' }}>
                  <ExternalLink size={15} />
                </a>
              </div>
              <div className="rounded-xl p-3 max-h-64 overflow-y-auto" style={{ background: '#1e293b' }}>
                <p className="text-sm leading-7 text-right whitespace-pre-line" dir="rtl">
                  {heText(sefariaResult.he) || 'אין טקסט עברי זמין'}
                </p>
              </div>
              <button onClick={saveAsLearned}
                className="w-full py-2.5 rounded-xl text-sm font-bold"
                style={{ background: '#f59e0b', color: '#000' }}>
                ✓ סמן כנלמד
              </button>
            </div>
          )}

          {!sefariaResult && !sefariaLoading && !sefariaError && (
            <div className="rounded-2xl p-6 text-center space-y-2" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
              <BookOpen size={24} className="mx-auto" style={{ color: '#f59e0b' }} />
              <p className="text-sm font-medium">חפש מקור מהתנ״ך, תלמוד, משנה ועוד</p>
              <p className="text-xs" style={{ color: '#64748b' }}>הטקסטים מגיעים מ-Sefaria.org</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}