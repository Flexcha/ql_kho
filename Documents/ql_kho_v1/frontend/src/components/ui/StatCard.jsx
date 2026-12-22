import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

const StatCard = ({ label, value, icon: Icon, color = 'primary', trend, detail, compact = false, isExpanded = false, onExpand }) => {
  const { isDarkMode } = useTheme();

  const colors = {
    blue: isDarkMode ? 'bg-[#000000]/10 text-[#ffffff]' : 'bg-[#000000]/10 text-[#000000]',
    primary: isDarkMode ? 'bg-[#000000]/10 text-[#ffffff]' : 'bg-[#000000]/10 text-[#000000]',
    emerald: isDarkMode ? 'bg-emerald-900/20 text-emerald-400' : 'bg-emerald-50 text-emerald-600',
    rose: isDarkMode ? 'bg-rose-900/20 text-rose-400' : 'bg-rose-50 text-rose-600',
    amber: isDarkMode ? 'bg-amber-900/20 text-amber-400' : 'bg-amber-50 text-amber-600',
  };

  const glowColors = {
    blue: 'bg-[#000000]',
    primary: 'bg-[#000000]',
    emerald: 'bg-emerald-600',
    rose: 'bg-rose-600',
    amber: 'bg-amber-600',
  };

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        onClick={onExpand}
        className={`p-4 sm:p-5 lg:p-6 rounded-[24px] border shadow-xl flex items-center justify-between gap-3 sm:gap-4 lg:gap-6 transition-all group relative overflow-hidden min-w-0 cursor-pointer backdrop-blur-2xl ${
          isDarkMode
          ? `bg-slate-950/40 ${isExpanded ? 'border-[#000000]/40' : 'border-white/5'} shadow-black/40`
          : `bg-white/40 ${isExpanded ? 'border-[#000000]/30' : 'border-white/50'} shadow-slate-200/30`
        }`}
      >
        <div className={`absolute -right-4 -top-4 w-32 h-32 blur-3xl transition-opacity duration-500 ${isExpanded ? 'opacity-40' : 'opacity-0'} ${glowColors[color]}`}></div>

        <div className="flex items-center gap-3 sm:gap-4 lg:gap-5 relative z-10 min-w-0 flex-1">
          <div className={`p-3 sm:p-3.5 lg:p-4 rounded-2xl shadow-inner shrink-0 ${colors[color]}`}>
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.5} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] sm:text-[11px] text-slate-400 font-black uppercase tracking-[0.15em] mb-1 truncate">{label}</p>
            <div className="flex flex-col min-w-0">
              <h3
                title={String(value)}
                className={`text-lg sm:text-xl xl:text-2xl font-black tracking-tight tabular-nums leading-tight ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                } truncate`}
              >
                {value}
              </h3>
              {detail && (
                <span className={`text-[10px] text-slate-500 font-bold uppercase tracking-tight mt-0.5 opacity-70 italic truncate`}>
                  {detail}
                </span>
              )}
            </div>
          </div>
        </div>

        {trend && (
          <div className={`shrink-0 flex items-center gap-0.5 sm:gap-1 px-2 sm:px-2.5 lg:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-black shadow-sm transition-all ${isExpanded ? 'scale-105' : ''} ${
            trend.startsWith('+')
            ? (isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-emerald-50 text-emerald-600 border border-emerald-100')
            : (isDarkMode ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-rose-50 text-rose-600 border border-rose-100')
          }`}>
            {trend.startsWith('+') ? <ArrowUpRight size={13} strokeWidth={3} /> : <ArrowDownRight size={13} strokeWidth={3} />}
            {trend}
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-5 rounded-2xl border shadow-xl flex flex-col gap-3 hover:shadow-md transition-all group relative overflow-hidden backdrop-blur-2xl ${
        isDarkMode ? 'bg-slate-950/40 border-white/5 shadow-black/40' : 'bg-white/40 border-white/50 shadow-slate-200/30'
      }`}
    >
      <div className={`absolute top-0 right-0 w-20 h-20 blur-2xl -mr-10 -mt-10 transition-opacity duration-500 opacity-0 group-hover:opacity-20 ${glowColors[color]}`}></div>

      <div className="flex justify-between items-start">
        <div className={`p-3 rounded-xl ${colors[color]}`}>
          <Icon size={22} strokeWidth={2.5} />
        </div>
        {trend && (
          <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black ${
            trend.startsWith('+')
            ? (isDarkMode ? 'bg-emerald-900/20 text-emerald-400' : 'bg-emerald-50 text-emerald-600')
            : (isDarkMode ? 'bg-rose-900/20 text-rose-400' : 'bg-rose-50 text-rose-600')
          }`}>
            {trend.startsWith('+') ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {trend}
          </div>
        )}
      </div>

      <div>
        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">{label}</p>
        <h3 className={`text-2xl font-black tracking-tighter tabular-nums overflow-hidden text-ellipsis whitespace-nowrap group-hover:whitespace-normal group-hover:overflow-visible group-hover:text-clip group-hover:break-all ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{value}</h3>
        {detail && <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter italic">{detail}</p>}
      </div>
    </motion.div>
  );
};

export default StatCard;
