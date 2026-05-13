'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase, type Task } from '@/lib/supabase';
import { ClipboardList, Plus, Trash2, X, Check, SkipForward } from 'lucide-react';

const INPUT = "w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition-all mt-1";

function todayStr() { return new Date().toISOString().slice(0, 10); }
function heDate(s: string) {
  return new Intl.DateTimeFormat('he-IL', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date(s + 'T12:00:00'));
}

type Tab = 'today' | 'week' | 'history';

export default function Tasks() {
  const [tab, setTab] = useState<Tab>('today');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', type: 'daily', dueDate: todayStr() });

  const today = todayStr();

  const load = useCallback(async () => {
    setLoading(true);
    if (tab === 'today') {
      const { data } = await supabase.from('tasks').select('*').eq('due_date', today).order('created_at');
      setTasks(data ?? []);
    } else if (tab === 'week') {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      const { data } = await supabase.from('tasks').select('*')
        .gte('due_date', weekStart.toISOString().slice(0, 10))
        .lte('due_date', weekEnd.toISOString().slice(0, 10))
        .order('due_date');
      setTasks(data ?? []);
    } else {
      const past = new Date();
      past.setDate(past.getDate() - 28);
      const { data } = await supabase.from('tasks').select('*')
        .gte('due_date', past.toISOString().slice(0, 10))
        .order('due_date', { ascending: false });
      setTasks(data ?? []);
    }
    setLoading(false);
  }, [tab, today]);

  useEffect(() => { load(); }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    await supabase.from('tasks').insert({
      title: form.title, description: form.description || null,
      type: form.type, status: 'pending', due_date: form.dueDate,
    });
    setForm({ title: '', description: '', type: 'daily', dueDate: todayStr() });
    setShowForm(false);
    load();
  }

  async function toggle(task: Task) {
    const newStatus = task.status === 'done' ? 'pending' : 'done';
    await supabase.from('tasks').update({ status: newStatus }).eq('id', task.id);
    load();
  }

  async function skip(id: number) {
    await supabase.from('tasks').update({ status: 'skipped' }).eq('id', id);
    load();
  }

  async function del(id: number) {
    await supabase.from('tasks').delete().eq('id', id);
    load();
  }

  const todayTasks = tasks.filter(t => t.due_date === today);
  const done = todayTasks.filter(t => t.status === 'done').length;
  const total = todayTasks.length;
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - d.getDay() + i);
    return d.toISOString().slice(0, 10);
  });

  return (
    <div className="pt-8 pb-4 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black flex items-center gap-2">
          <ClipboardList size={18} style={{ color: '#3b82f6' }} />
          משימות
        </h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-all active:scale-95"
          style={{ background: '#3b82f6', color: '#fff' }}
        >
          <Plus size={14} /> משימה חדשה
        </button>
      </div>

      {/* Progress bar (today) */}
      {tab === 'today' && total > 0 && (
        <div className="rounded-2xl p-4 space-y-2" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
          <div className="flex justify-between">
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#64748b' }}>התקדמות היום</p>
            <span className="text-sm font-bold">{done}/{total}</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#1e293b' }}>
            <div className="h-full rounded-full transition-all duration-500"
              style={{ width: `${total > 0 ? (done / total) * 100 : 0}%`, background: '#3b82f6' }} />
          </div>
        </div>
      )}

      {/* Add form */}
      {showForm && (
        <form onSubmit={handleCreate} className="rounded-2xl p-4 space-y-3" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">משימה חדשה</h3>
            <button type="button" onClick={() => setShowForm(false)} style={{ color: '#64748b' }}><X size={16} /></button>
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: '#64748b' }}>כותרת</label>
            <input className={INPUT} placeholder="מה צריך לעשות?" value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })} required autoFocus />
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: '#64748b' }}>פירוט</label>
            <input className={INPUT} placeholder="פרטים נוספים..." value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium" style={{ color: '#64748b' }}>סוג</label>
              <select className={INPUT} value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                <option value="daily">יומי</option>
                <option value="weekly">שבועי</option>
                <option value="oneoff">חד פעמי</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium" style={{ color: '#64748b' }}>תאריך יעד</label>
              <input type="date" className={INPUT} value={form.dueDate}
                onChange={e => setForm({ ...form, dueDate: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95"
              style={{ background: '#3b82f6', color: '#fff' }}>צור משימה</button>
            <button type="button" onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-xl text-sm" style={{ background: '#1e293b', color: '#94a3b8' }}>ביטול</button>
          </div>
        </form>
      )}

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-2xl" style={{ background: '#0f172a' }}>
        {([['today', 'היום'], ['week', 'שבוע'], ['history', 'היסטוריה']] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className="flex-1 py-2 rounded-xl text-sm font-semibold transition-all"
            style={tab === key ? { background: '#1e3a5f', color: '#3b82f6' } : { color: '#64748b' }}>
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading && <Skel />}

      {/* Today */}
      {!loading && tab === 'today' && (
        <div className="space-y-2">
          {todayTasks.length === 0 && <Empty text="אין משימות להיום — צור משימה חדשה!" />}
          {todayTasks.map(t => <TaskCard key={t.id} task={t} onToggle={() => toggle(t)} onSkip={() => skip(t.id)} onDelete={() => del(t.id)} />)}
        </div>
      )}

      {/* Week */}
      {!loading && tab === 'week' && (
        <div className="space-y-4">
          {weekDays.map(day => {
            const dayTasks = tasks.filter(t => t.due_date === day);
            if (!dayTasks.length) return null;
            return (
              <div key={day}>
                <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: '#64748b' }}>
                  {heDate(day)} {day === today ? '· היום' : ''}
                </p>
                <div className="space-y-2">
                  {dayTasks.map(t => <TaskCard key={t.id} task={t} onToggle={() => toggle(t)} onSkip={() => skip(t.id)} onDelete={() => del(t.id)} />)}
                </div>
              </div>
            );
          })}
          {tasks.length === 0 && <Empty text="אין משימות השבוע" />}
        </div>
      )}

      {/* History - heatmap */}
      {!loading && tab === 'history' && (
        <div className="space-y-2">
          {tasks.length === 0 && <Empty text="אין היסטוריה עדיין" />}
          {tasks.slice(0, 20).map(t => (
            <div key={t.id} className="rounded-2xl p-3.5 flex items-center justify-between" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
              <div>
                <p className="text-sm font-medium" style={{ textDecoration: t.status === 'done' ? 'line-through' : 'none', color: t.status === 'done' ? '#64748b' : '#f1f5f9' }}>{t.title}</p>
                <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>{t.due_date ? heDate(t.due_date) : ''}</p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full font-semibold" style={{
                background: t.status === 'done' ? 'rgba(34,197,94,0.15)' : t.status === 'skipped' ? '#1e293b' : '#1e293b',
                color: t.status === 'done' ? '#22c55e' : '#64748b',
              }}>
                {t.status === 'done' ? 'בוצע' : t.status === 'skipped' ? 'דולג' : 'ממתין'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TaskCard({ task, onToggle, onSkip, onDelete }: {
  task: Task; onToggle: () => void; onSkip: () => void; onDelete: () => void;
}) {
  const done = task.status === 'done';
  const skipped = task.status === 'skipped';
  return (
    <div className="rounded-2xl p-3.5 flex items-center gap-3 transition-all"
      style={{ background: done ? 'rgba(59,130,246,0.06)' : '#0f172a', border: `1px solid ${done ? 'rgba(59,130,246,0.3)' : skipped ? '#1e293b' : '#1e293b'}`, opacity: skipped ? 0.5 : 1 }}>
      <button onClick={onToggle}
        className="w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all"
        style={done ? { background: '#3b82f6', borderColor: '#3b82f6' } : { borderColor: '#334155' }}>
        {done && <Check size={12} className="text-white" strokeWidth={3} />}
      </button>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium" style={{ textDecoration: done ? 'line-through' : 'none', color: done ? '#64748b' : '#f1f5f9' }}>
          {task.title}
        </p>
        {task.description && <p className="text-xs mt-0.5 truncate" style={{ color: '#64748b' }}>{task.description}</p>}
        <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold mt-0.5 inline-block"
          style={{ background: task.type === 'daily' ? 'rgba(59,130,246,0.15)' : task.type === 'weekly' ? 'rgba(245,158,11,0.15)' : '#1e293b', color: task.type === 'daily' ? '#3b82f6' : task.type === 'weekly' ? '#f59e0b' : '#64748b' }}>
          {task.type === 'daily' ? 'יומי' : task.type === 'weekly' ? 'שבועי' : 'חד פעמי'}
        </span>
      </div>
      <div className="flex items-center gap-1">
        {!done && !skipped && (
          <button onClick={onSkip} className="p-1.5 transition-colors" style={{ color: '#475569' }} title="דלג">
            <SkipForward size={13} />
          </button>
        )}
        <button onClick={onDelete} className="p-1.5 transition-colors" style={{ color: '#475569' }}>
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl p-8 text-center text-sm" style={{ background: '#0f172a', border: '1px solid #1e293b', color: '#64748b' }}>{text}</div>;
}

function Skel() {
  return <div className="h-16 rounded-2xl animate-pulse" style={{ background: '#1e293b' }} />;
}