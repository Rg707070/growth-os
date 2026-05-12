import React from 'react';
import { 
  TrendingUp, 
  Dumbbell, 
  BookOpen, 
  Zap, 
  ChevronRight, 
  LayoutDashboard,
  Calendar
} from 'lucide-react';
import { ProtocolCard } from '../components/ProtocolCard';
import { supabase } from '../lib/supabase';
// פונקציה לשליפת הנתונים מהשרת
async function getGrowthData() {
  const { data: modules } = await supabase.from('modules').select('*');
  const { data: stats } = await supabase.from('user_stats').select('*').single();
  return { modules: modules || [], stats };
}

export default async function GrowthDashboard() {
  const { modules, stats } = await getGrowthData();

  return (
    <div className="min-h-screen bg-black text-slate-200 p-6 md:p-12 font-sans">
      {/* Header - Command Center Style */}
      <header className="max-w-7xl mx-auto mb-12 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black tracking-tighter text-white mb-2">GROWTH_OS <span className="text-blue-500">v3.0</span></h1>
          <div className="flex items-center gap-4 text-slate-500 text-sm font-medium">
            <span className="flex items-center gap-1"><Calendar size={14} /> 12 במאי, 2026</span>
            <span className="flex items-center gap-1"><LayoutDashboard size={14} /> סטטוס: מבצעי</span>
          </div>
        </div>

        {/* RPG Character Stats - דף דמות משודרג */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex gap-8">
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Stamina</p>
            <p className="text-xl font-bold text-green-400">{stats?.stamina || 0}</p>
          </div>
          <div className="text-center border-x border-slate-800 px-8">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Wealth</p>
            <p className="text-xl font-bold text-blue-400">{stats?.wealth || 0}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Intelligence</p>
            <p className="text-xl font-bold text-purple-400">{stats?.intelligence || 0}</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Bento Grid - כרטיסיות מודולריות */}
        
        {/* כרטיסיית 'המרדף' - 100 ימי צמיחה */}
        <div className="md:col-span-2 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-8 relative overflow-hidden group cursor-pointer">
          <div className="relative z-10">
            <h2 className="text-3xl font-bold text-white mb-2">פרוטוקול צמיחה</h2>
            <p className="text-blue-100 mb-6 max-w-md">מיקוד יומי בלו"ז הקשיח: 06:00 עד 20:20. כל דקה נספרת.</p>
            <button className="bg-white text-blue-600 px-6 py-2 rounded-full font-bold flex items-center gap-2 group-hover:gap-4 transition-all">
              התחל סשן למידה <ChevronRight size={18} />
            </button>
          </div>
          <Zap className="absolute -bottom-10 -right-10 text-white opacity-10 w-64 h-64 rotate-12" />
        </div>

        {/* מודול מסחר סווינג (Wealth) */}
        <ProtocolCard 
          title="NYSE Swing Trading"
          category="Wealth"
          progress={stats?.wealth_progress || 65}
          color="#3b82f6"
          icon={<TrendingUp size={24} />}
        />

        {/* מודול ריצת 21 ק"מ (Stamina) */}
        <ProtocolCard 
          title="Half Marathon Prep"
          category="Stamina"
          progress={stats?.stamina_progress || 42}
          color="#22c55e"
          icon={<Dumbbell size={24} />}
        />

        {/* מודול ספרדית (Intelligence) */}
        <ProtocolCard 
          title="Spanish Mastery"
          category="Intelligence"
          progress={stats?.int_progress || 15}
          color="#a855f7"
          icon={<BookOpen size={24} />}
        />

        {/* הווילדקארד - תחקיר אירוע (The Daily Debrief) */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-white font-bold text-lg mb-2">תחקיר אירוע יומי</h3>
            <p className="text-slate-500 text-sm italic">"מה התובנה המרכזית שלך מהמסחר היום?"</p>
          </div>
          <div className="mt-6 flex gap-2">
            <input 
              type="text" 
              placeholder="כתוב תובנה..." 
              className="bg-black border border-slate-800 rounded-xl px-4 py-2 text-sm w-full focus:border-blue-500 outline-none transition-all"
            />
            <button className="bg-blue-600 text-white p-2 rounded-xl hover:bg-blue-500 transition-colors">
              <Zap size={18} />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}