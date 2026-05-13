'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase, type Trade } from '@/lib/supabase';
import { BarChart3, Plus, Trash2, X, Check, TrendingUp } from 'lucide-react';

const IRON_FILTERS = [
  { id: 'ma200', label: 'מעל 200MA' },
  { id: 'volume', label: 'Volume Surge' },
  { id: 'rs', label: 'RS Strong' },
  { id: 'catalyst', label: 'Catalyst' },
  { id: 'rr', label: '1:2 Minimum R:R' },
  { id: 'setup', label: 'Valid Setup' },
  { id: 'market', label: 'Market Uptrend' },
];

const INPUT = "w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500/50 transition-all mt-1";
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', signDisplay: 'always' }).format(n);

function TradingViewChart({ symbol }: { symbol: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const uid = useRef(`tv_${Date.now()}_${Math.random().toString(36).slice(2)}`);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let dead = false;

    function mount() {
      if (dead || !ref.current) return;
      const win = window as typeof window & { TradingView?: { widget: new (o: object) => void } };
      if (!win.TradingView) return;
      ref.current.innerHTML = '';
      const inner = document.createElement('div');
      inner.id = uid.current; inner.style.cssText = 'width:100%;height:100%';
      ref.current.appendChild(inner);
      new win.TradingView.widget({
        autosize: true, symbol, interval: 'D', timezone: 'Asia/Jerusalem',
        theme: 'dark', style: '1', locale: 'en', enable_publishing: false,
        hide_top_toolbar: false, container_id: uid.current,
      });
    }

    const win = window as typeof window & { TradingView?: object };
    const sid = 'tv-script';
    if (win.TradingView) { mount(); }
    else {
      const existing = document.getElementById(sid) as HTMLScriptElement | null;
      if (existing) { existing.addEventListener('load', mount); }
      else {
        const s = document.createElement('script');
        s.id = sid; s.src = 'https://s3.tradingview.com/tv.js'; s.async = true; s.onload = mount;
        document.head.appendChild(s);
      }
    }
    return () => { dead = true; if (ref.current) ref.current.innerHTML = ''; };
  }, [symbol]);

  return <div ref={ref} className="w-full rounded-xl overflow-hidden" style={{ height: 440 }} />;
}

export default function Trading() {
  const [tab, setTab] = useState<'chart' | 'open' | 'closed'>('chart');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filters, setFilters] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState({ ticker: '', direction: 'long', entry: '', stop: '', target1: '', target2: '', shares: '', riskAmount: '', commission: '2', slippage: '0.5' });
  const [closeForm, setCloseForm] = useState<{ id: number; exit: string; pnl: string } | null>(null);
  const [chartSymbol, setChartSymbol] = useState('NASDAQ:NVDA');
  const [symbolInput, setSymbolInput] = useState('NASDAQ:NVDA');

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('trades').select('*').order('created_at', { ascending: false });
    setTrades(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const allFilters = IRON_FILTERS.every(f => filters[f.id]);
  const openTrades = trades.filter(t => t.status === 'open');
  const closedTrades = trades.filter(t => t.status === 'closed');
  const totalPnL = closedTrades.reduce((s, t) => s + Number(t.realized_pnl), 0);
  const winRate = closedTrades.length > 0 ? closedTrades.filter(t => Number(t.realized_pnl) > 0).length / closedTrades.length : 0;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from('trades').insert({
      ticker: form.ticker.toUpperCase(), direction: form.direction,
      entry: Number(form.entry), stop: Number(form.stop),
      target1: form.target1 ? Number(form.target1) : null,
      target2: form.target2 ? Number(form.target2) : null,
      shares: Number(form.shares), risk_amount: Number(form.riskAmount) || 0,
      commission: Number(form.commission) || 2, slippage: Number(form.slippage) || 0.5,
      status: 'open',
    });
    setShowForm(false); setFilters({});
    setForm({ ticker: '', direction: 'long', entry: '', stop: '', target1: '', target2: '', shares: '', riskAmount: '', commission: '2', slippage: '0.5' });
    load();
  }

  async function handleClose() {
    if (!closeForm) return;
    await supabase.from('trades').update({ status: 'closed', exit_price: Number(closeForm.exit), realized_pnl: Number(closeForm.pnl) }).eq('id', closeForm.id);
    setCloseForm(null); load();
  }

  async function del(id: number) {
    await supabase.from('trades').delete().eq('id', id);
    load();
  }

  return (
    <div className="pt-8 pb-4 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black flex items-center gap-2">
          <BarChart3 size={18} style={{ color: '#0ea5e9' }} /> מסחר
        </h1>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold active:scale-95 transition-all"
          style={{ background: '#0ea5e9', color: '#fff' }}>
          <Plus size={14} /> עסקה חדשה
        </button>
      </div>

      {/* Stats */}
      {closedTrades.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl p-4 text-center col-span-2" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <p className="text-3xl font-black" style={{ color: totalPnL >= 0 ? '#22c55e' : '#ef4444' }}>{usd(totalPnL)}</p>
            <p className="text-xs mt-1 font-medium" style={{ color: '#64748b' }}>סה״כ רווח/הפסד</p>
          </div>
          <div className="rounded-2xl p-4 text-center" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <p className="text-2xl font-black">{Math.round(winRate * 100)}%</p>
            <p className="text-xs mt-1" style={{ color: '#64748b' }}>אחוז הצלחה</p>
          </div>
          <div className="rounded-2xl p-4 text-center" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <p className="text-2xl font-black">{openTrades.length}</p>
            <p className="text-xs mt-1" style={{ color: '#64748b' }}>עסקאות פתוחות</p>
          </div>
        </div>
      )}

      {/* Iron Filter + Form */}
      {showForm && (
        <div className="rounded-2xl p-4 space-y-4" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-sm">🛡️ פילטר הברזל</h3>
              <p className="text-[10px] mt-0.5" style={{ color: '#64748b' }}>סמן את כולם לפני הכניסה</p>
            </div>
            <button onClick={() => setShowForm(false)} style={{ color: '#64748b' }}><X size={16} /></button>
          </div>
          <div className="space-y-1.5">
            {IRON_FILTERS.map(f => (
              <button key={f.id} onClick={() => setFilters(p => ({ ...p, [f.id]: !p[f.id] }))}
                className="w-full flex items-center gap-3 p-3 rounded-xl border text-sm transition-all"
                style={{
                  background: filters[f.id] ? 'rgba(14,165,233,0.1)' : '#1e293b',
                  borderColor: filters[f.id] ? 'rgba(14,165,233,0.4)' : '#334155',
                  color: filters[f.id] ? '#0ea5e9' : '#f1f5f9',
                }}>
                <div className="w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all"
                  style={{ background: filters[f.id] ? '#0ea5e9' : 'transparent', borderColor: filters[f.id] ? '#0ea5e9' : '#475569' }}>
                  {filters[f.id] && <Check size={11} className="text-white" strokeWidth={3} />}
                </div>
                <span className="font-semibold">{f.label}</span>
              </button>
            ))}
          </div>

          {allFilters ? (
            <form onSubmit={handleCreate} className="space-y-3 border-t pt-4" style={{ borderColor: '#1e293b' }}>
              <p className="text-xs font-bold text-center" style={{ color: '#0ea5e9' }}>✓ כל הפילטרים עברו — ניתן להזין עסקה</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium" style={{ color: '#64748b' }}>Ticker</label>
                  <input className={`${INPUT} uppercase`} placeholder="NVDA" value={form.ticker} onChange={e => setForm({ ...form, ticker: e.target.value })} required />
                </div>
                <div>
                  <label className="text-xs font-medium" style={{ color: '#64748b' }}>כיוון</label>
                  <select className={INPUT} value={form.direction} onChange={e => setForm({ ...form, direction: e.target.value })}>
                    <option value="long">לונג</option>
                    <option value="short">שורט</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[['entry', 'כניסה'], ['stop', 'סטופ'], ['shares', 'מניות']].map(([k, l]) => (
                  <div key={k}>
                    <label className="text-xs font-medium" style={{ color: '#64748b' }}>{l}</label>
                    <input type="number" step="0.01" className={INPUT} placeholder="0"
                      value={form[k as keyof typeof form]} onChange={e => setForm({ ...form, [k]: e.target.value })} required />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[['target1', 'יעד 1'], ['target2', 'יעד 2'], ['riskAmount', 'סיכון ($)'], ['commission', 'עמלה ($)']].map(([k, l]) => (
                  <div key={k}>
                    <label className="text-xs font-medium" style={{ color: '#64748b' }}>{l}</label>
                    <input type="number" step="0.01" className={INPUT} value={form[k as keyof typeof form]}
                      onChange={e => setForm({ ...form, [k]: e.target.value })} />
                  </div>
                ))}
              </div>
              <button type="submit" className="w-full py-3 rounded-xl text-sm font-black"
                style={{ background: '#0ea5e9', color: '#fff' }}>פתח עסקה</button>
            </form>
          ) : (
            <p className="text-center text-xs" style={{ color: '#64748b' }}>
              {IRON_FILTERS.filter(f => filters[f.id]).length}/{IRON_FILTERS.length} פילטרים ✓
            </p>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-2xl" style={{ background: '#0f172a' }}>
        {[['chart', 'גרף חי'], ['open', `פתוחות (${openTrades.length})`], ['closed', `סגורות (${closedTrades.length})`]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key as 'chart' | 'open' | 'closed')}
            className="flex-1 py-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1"
            style={tab === key ? { background: '#1e3a5f', color: '#0ea5e9' } : { color: '#64748b' }}>
            {key === 'chart' && <TrendingUp size={11} />}{label}
          </button>
        ))}
      </div>

      {/* Chart */}
      {tab === 'chart' && (
        <div className="space-y-3">
          <div className="rounded-2xl p-3" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <div className="flex gap-2">
              <input className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none"
                placeholder="NASDAQ:NVDA" value={symbolInput} dir="ltr"
                onChange={e => setSymbolInput(e.target.value.toUpperCase())}
                onKeyDown={e => { if (e.key === 'Enter') setChartSymbol(symbolInput); }} />
              <button onClick={() => setChartSymbol(symbolInput)}
                className="px-4 py-2 rounded-xl text-sm font-bold" style={{ background: '#0ea5e9', color: '#fff' }}>טען</button>
            </div>
          </div>
          <div className="rounded-2xl overflow-hidden" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
            <TradingViewChart symbol={chartSymbol} />
          </div>
        </div>
      )}

      {/* Close form */}
      {closeForm && (
        <div className="rounded-2xl p-4 space-y-3" style={{ background: '#0f172a', border: '1px solid rgba(14,165,233,0.3)' }}>
          <h3 className="font-bold text-sm">סגירת עסקה</h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium" style={{ color: '#64748b' }}>מחיר יציאה</label>
              <input type="number" step="0.01" className={INPUT} value={closeForm.exit} onChange={e => setCloseForm({ ...closeForm, exit: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium" style={{ color: '#64748b' }}>Realized P&L ($)</label>
              <input type="number" step="0.01" className={INPUT} value={closeForm.pnl} onChange={e => setCloseForm({ ...closeForm, pnl: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleClose} className="flex-1 py-2.5 rounded-xl text-sm font-bold" style={{ background: '#0ea5e9', color: '#fff' }}>סגור עסקה</button>
            <button onClick={() => setCloseForm(null)} className="px-4 py-2.5 rounded-xl text-sm" style={{ background: '#1e293b', color: '#94a3b8' }}>ביטול</button>
          </div>
        </div>
      )}

      {/* Trade list */}
      {(tab === 'open' || tab === 'closed') && (
        <div className="space-y-2">
          {loading && <div className="h-20 rounded-2xl animate-pulse" style={{ background: '#1e293b' }} />}
          {(tab === 'open' ? openTrades : closedTrades).length === 0 && !loading && (
            <div className="rounded-2xl p-8 text-center text-sm" style={{ background: '#0f172a', border: '1px solid #1e293b', color: '#64748b' }}>
              {tab === 'open' ? 'אין עסקאות פתוחות' : 'אין עסקאות סגורות'}
            </div>
          )}
          {(tab === 'open' ? openTrades : closedTrades).map(t => (
            <div key={t.id} className="rounded-2xl p-4" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-black text-base">{t.ticker}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                    style={t.direction === 'long' ? { background: 'rgba(34,197,94,0.15)', color: '#22c55e' } : { background: 'rgba(239,68,68,0.15)', color: '#ef4444' }}>
                    {t.direction === 'long' ? 'לונג' : 'שורט'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {t.status === 'open' && (
                    <button onClick={() => setCloseForm({ id: t.id, exit: '', pnl: '' })}
                      className="text-xs px-2.5 py-1 rounded-lg font-bold"
                      style={{ background: 'rgba(14,165,233,0.15)', color: '#0ea5e9' }}>
                      סגור
                    </button>
                  )}
                  {t.status === 'closed' && (
                    <span className="text-sm font-black" style={{ color: Number(t.realized_pnl) >= 0 ? '#22c55e' : '#ef4444' }}>
                      {usd(Number(t.realized_pnl))}
                    </span>
                  )}
                  <button onClick={() => del(t.id)} className="p-1" style={{ color: '#334155' }}><Trash2 size={14} /></button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-x-4 text-xs" style={{ color: '#64748b' }}>
                <span>כניסה: <span style={{ color: '#f1f5f9', fontWeight: 600 }}>${t.entry}</span></span>
                <span>סטופ: <span style={{ color: '#f1f5f9', fontWeight: 600 }}>${t.stop}</span></span>
                {t.target1 && <span>יעד: <span style={{ color: '#f1f5f9', fontWeight: 600 }}>${t.target1}</span></span>}
              </div>
              <p className="text-xs mt-1" style={{ color: '#475569' }}>{t.shares} מניות · עמלה ${t.commission}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}