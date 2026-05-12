import React from 'react';
import { LucideIcon } from 'lucide-react';

interface ProtocolCardProps {
  title: string;
  category: string;
  progress: number;
  icon: React.ReactNode;
  color: string;
}

export const ProtocolCard = ({ title, category, progress, icon, color }: ProtocolCardProps) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-blue-500 transition-all cursor-pointer group">
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 rounded-lg bg-opacity-20 text-white" style={{ backgroundColor: `${color}33`, color: color }}>
          {icon}
        </div>
        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{category}</span>
      </div>
      <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
        <div 
          className="h-full transition-all duration-1000" 
          style={{ width: `${progress}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};