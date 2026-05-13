'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase, type Book } from '@/lib/supabase';
import { Library, Plus, Trash2, X, ChevronDown } from 'lucide-react';

const CATEGORIES = ['מוסר', 'צמיחה אישית', 'מסחר', 'הלכה', 'מחשבה', 'מיומנויות חברתיות', 'אחר'];
const STATUS_LABELS: Record<string, string> = { want_to_read: 'רוצה לקרוא', reading: 'קורא כעת', completed: 'הושלם' };
const INPUT = "w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500/50 transition-all mt-1";

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  want_to_read: { bg: '#1e293b', color: '#64748b' },
  reading: { bg: 'rgba(14,165,233,0.15)', color: '#0ea5e9' },
  completed: { bg: 'rgba(34,197,94,0.15)', color: '#22c55e' },
};

export default function Books() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', author: '', category: 'מוסר', status: 'want_to_read' });
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [progressInput, setProgressInput] = useState<Record<number, number>>({});
  const [filterStatus, setFilterStatus] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('books').select('*').order('created_at', { ascending: false });
    setBooks(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    await supabase.from('books').insert({ title: form.title, author: form.author || null, category: form.category, status: form.status, progress_percent: 0 });
    setForm({ title: '', author: '', category: 'מוסר', status: 'want_to_read' });
    setShowForm(false); load();
  }

  async function updateStatus(id: number, status: string) {
    await supabase.from('books').update({ status }).eq('id', id); load();
  }

  async function updateProgress(id: number) {
    const p = progressInput[id];
    if (p == null) return;
    await supabase.from('books').update({ progress_percent: p }).eq('id', id);
    load();
  }

  async function del(id: number) {
    await supabase.from('books').delete().eq('id', id); load();
  }

  const filtered = filterStatus === 'all' ? books : books.filter(b => b.status === filterStatus);

  return (
    <div className="pt-8 pb-4 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black flex items-center gap-2">
          <Library size={18} style={{ color: '#f59e0b' }} /> ספרים
        </h1>
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold active:scale-95 transition-all"
          style={{ background: '#f59e0b', color: '#000' }}>
          <Plus size={14} /> הוסף ספר
        </button>
      </div>

      {/* Stats / filter */}
      <div className="grid grid-cols-3 gap-2">
        {['want_to_read', 'reading', 'completed'].map(s => (
          <button key={s} onClick={() => setFilterStatus(filterStatus === s ? 'all' : s)}
            className="rounded-2xl p-3 text-center transition-all active:scale-95"
            style={{
              background: '#0f172a',
              border: `1px solid ${filterStatus === s ? '#f59e0b' : '#1e293b'}`,
            }}>
            <p className="text-xl font-black">{books.filter(b => b.status === s).length}</p>
            <p className="text-[9px] font-medium mt-1 leading-tight" style={{ color: '#64748b' }}>{STATUS_LABELS[s]}</p>
          </button>
        ))}
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="rounded-2xl p-4 space-y-3" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">ספר חדש</h3>
            <button type="button" onClick={() => setShowForm(false)} style={{ color: '#64748b' }}><X size={16} /></button>
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: '#64748b' }}>שם הספר</label>
            <input className={INPUT} placeholder="מסילת ישרים..." value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })} required autoFocus />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium" style={{ color: '#64748b' }}>מחבר</label>
              <input className={INPUT} placeholder="שם המחבר..." value={form.author}
                onChange={e => setForm({ ...form, author: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium" style={{ color: '#64748b' }}>קטגוריה</label>
              <select className={INPUT} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: '#64748b' }}>סטטוס</label>
            <select className={INPUT} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2.5 rounded-xl text-sm font-bold"
              style={{ background: '#f59e0b', color: '#000' }}>הוסף ספר</button>
            <button type="button" onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-xl text-sm" style={{ background: '#1e293b', color: '#94a3b8' }}>ביטול</button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="space-y-2">
        {loading && [1,2,3].map(i => <div key={i} className="h-16 rounded-2xl animate-pulse" style={{ background: '#1e293b' }} />)}
        {!loading && filtered.length === 0 && (
          <div className="rounded-2xl p-8 text-center text-sm" style={{ background: '#0f172a', border: '1px solid #1e293b', color: '#64748b' }}>
            אין ספרים כאן עדיין.
          </div>
        )}
        {filtered.map(b => (
          <div key={b.id} className="rounded-2xl overflow-hidden" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <div className="p-3.5 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{b.title}</p>
                <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>{b.author} · {b.category}</p>
              </div>
              <span className="text-[10px] px-2.5 py-1 rounded-full font-bold whitespace-nowrap"
                style={{ background: STATUS_STYLE[b.status].bg, color: STATUS_STYLE[b.status].color }}>
                {STATUS_LABELS[b.status]}
              </span>
              <button onClick={() => setExpandedId(expandedId === b.id ? null : b.id)} style={{ color: '#475569' }}>
                <ChevronDown size={16} style={{ transform: expandedId === b.id ? 'rotate(180deg)' : '', transition: 'transform 0.2s' }} />
              </button>
              <button onClick={() => del(b.id)} style={{ color: '#334155' }}><Trash2 size={14} /></button>
            </div>

            {b.status === 'reading' && b.progress_percent > 0 && (
              <div className="px-4 pb-3">
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#1e293b' }}>
                  <div className="h-full rounded-full" style={{ width: `${b.progress_percent}%`, background: '#0ea5e9' }} />
                </div>
                <p className="text-[10px] mt-1" style={{ color: '#475569' }}>{b.progress_percent}% הושלם</p>
              </div>
            )}

            {expandedId === b.id && (
              <div className="px-4 pb-4 space-y-3 border-t pt-3" style={{ borderColor: '#1e293b' }}>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#64748b' }}>שנה סטטוס</label>
                  <div className="flex gap-1.5 mt-1.5">
                    {Object.entries(STATUS_LABELS).map(([v, l]) => (
                      <button key={v} onClick={() => updateStatus(b.id, v)}
                        className="flex-1 text-xs py-2 rounded-xl font-semibold transition-all"
                        style={b.status === v ? { background: '#f59e0b', color: '#000' } : { background: '#1e293b', color: '#94a3b8' }}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                {b.status === 'reading' && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#64748b' }}>עדכן התקדמות (%)</label>
                    <div className="flex gap-2 mt-1.5">
                      <input type="number" min={0} max={100}
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none"
                        placeholder={String(b.progress_percent ?? 0)}
                        onChange={e => setProgressInput({ ...progressInput, [b.id]: Number(e.target.value) })} />
                      <button onClick={() => updateProgress(b.id)}
                        className="px-4 rounded-xl text-sm font-bold" style={{ background: '#0ea5e9', color: '#fff' }}>
                        שמור
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}