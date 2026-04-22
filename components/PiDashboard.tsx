
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Activity, 
  Trees as TreesIcon, 
  FileText, 
  ClipboardCheck, 
  Sparkles as SparklesIcon,
  TrendingUp,
  ChevronRight,
  ShieldCheck,
  Award,
  BarChart3,
  Calendar,
  Stethoscope,
  PieChart,
  Users,
  BellRing
} from 'lucide-react';
import { storageService } from '../services/storageService';
import PhaseController from './PhaseController';

const PiDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [stats, setStats] = useState({
    totalAudits: 0,
    avgCompliance: 0,
    recentAudits: [] as any[],
    activeUlcers: 0,
    healedPatients: 0
  });
  const currentPhase = storageService.getPhase();

  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains('dark'));
    
    // Load PI Stats
    const audits = storageService.getAudits();
    const piAudits = audits.filter(a => a.hub === 'pi' || a.auditType === 'pressure-ulcer');
    
    const patients = storageService.getPatients();
    const healedCount = patients.filter(p => p.status === 'healed').length;
    const activeCount = patients.filter(p => p.status === 'active' || !p.status).length;
    
    if (piAudits.length > 0) {
      const total = piAudits.length;
      const sum = piAudits.reduce((acc, curr) => acc + (curr.totalScore || curr.score || 0), 0);
      setStats({
        totalAudits: total,
        avgCompliance: Math.round(sum / total),
        recentAudits: piAudits.slice(0, 4),
        activeUlcers: patients.reduce((acc, p) => acc + (p.status !== 'healed' ? (p.ulcerCount || 0) : 0), 0),
        healedPatients: healedCount
      });
    } else {
      setStats(prev => ({
        ...prev,
        activeUlcers: patients.reduce((acc, p) => acc + (p.status !== 'healed' ? (p.ulcerCount || 0) : 0), 0),
        healedPatients: healedCount
      }));
    }
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      
      {/* Welcome Section */}
      <section className="px-1">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-slate-800 dark:text-white leading-tight">PI - HUB Portal,</h2>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Performance Improvement</p>
          </div>
          <div className="flex items-center gap-4">
            <PhaseController />
            <div className="bg-blue-500/10 p-2 rounded-full">
              <Activity className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
      </section>

      {/* Hero Banner - PI Styled */}
      <section className="relative h-64 md:h-80 rounded-[2.5rem] overflow-hidden shadow-2xl group bg-[#0a1120] flex items-center px-8 md:px-16 border border-blue-500/20">
        <div className="absolute top-8 left-8 md:left-16 flex flex-col gap-1">
          <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] opacity-90">
            QUALITY ASSURANCE ECOSYSTEM
          </span>
          <div className="w-12 h-0.5 bg-blue-500" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 w-full items-center gap-8">
          <div className="flex flex-col">
            <h3 className="text-4xl md:text-7xl font-black text-emerald-500 leading-[0.9] tracking-tighter italic">
              ARH-LTC<br />PI - HUB
            </h3>
          </div>

          <div className="flex justify-center md:justify-end">
            <div className="w-40 h-40 md:w-56 md:h-56 bg-blue-500/10 rounded-[3rem] flex items-center justify-center shadow-inner border border-blue-500/10">
              <TreesIcon className="w-24 h-24 md:w-32 md:h-32 text-blue-500 stroke-[1.5]" />
            </div>
          </div>
        </div>
      </section>

      {/* PI Quick Actions */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 px-1">
        {[
          { label: 'PU Audit', icon: Stethoscope, color: 'bg-rose-500', path: '/pi/pressure-ulcer' },
          { label: 'Daily Watch', icon: BellRing, color: 'bg-amber-500', path: '/pi/followup' },
          { label: 'PU Registry', icon: Users, color: 'bg-blue-600', path: '/pi/registry' },
          { label: 'PU Reports', icon: FileText, color: 'bg-blue-500', path: '/pi/reports' },
        ].map((action, idx) => (
          <button 
            key={idx} 
            onClick={() => navigate(action.path)}
            className="group relative bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-white/5 shadow-xl hover:shadow-2xl transition-all hover:scale-[1.02] text-left overflow-hidden"
          >
            <div className={`${action.color} w-10 h-10 rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-500`}>
              <action.icon className="w-5 h-5" />
            </div>
            <h4 className="text-[11px] font-black text-slate-800 dark:text-white uppercase tracking-tight leading-none">{action.label}</h4>
            <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </button>
        ))}
      </section>

      {/* Featured PI Section */}
      <section className="bg-slate-900 rounded-[3rem] p-8 md:p-12 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-blue-600/20 blur-[100px] rounded-full" />
        
        <div className="relative z-10 space-y-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-blue-500 w-8 h-8" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-400">Clinical Excellence</span>
          </div>
          
          <div className="max-w-xl">
            <h2 className="text-3xl md:text-5xl font-black italic tracking-tighter leading-tight">
              DEDICATED TO ZERO<br />PRESSURE ULCERS.
            </h2>
            <p className="mt-4 text-slate-400 font-bold text-xs uppercase tracking-[0.2em] leading-relaxed">
              Real-time monitoring and prevention strategies for patient safety and quality of care.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <button 
              onClick={() => navigate('/pi/pressure-ulcer')}
              className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-xl shadow-blue-600/30 transition-all active:scale-95"
            >
              Start New Audit
            </button>
            <button 
              onClick={() => navigate('/pi/registry')}
              className="bg-slate-800 hover:bg-slate-700 text-white px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] border border-white/5 transition-all active:scale-95"
            >
              View Patient Registry
            </button>
          </div>
        </div>
      </section>

      {/* AI Impact / Improvement section */}
      {(currentPhase === 'improvement' || stats.healedPatients > 0) && (
        <section className="bg-emerald-500/10 border border-emerald-500/20 rounded-[3rem] p-8 md:p-12 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
            <TrendingUp className="w-32 h-32 text-emerald-600" />
          </div>
          
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 bg-emerald-500 text-white px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">
                <SparklesIcon className="w-3 h-3" />
                Improvement Phase Impact
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-slate-800 dark:text-white leading-tight italic">
                {stats.healedPatients} Cases Successfully Healed
              </h2>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-widest max-w-md">
                This metric represents the successful recovery of patients previously diagnosed with pressure ulcers.
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-900/50 p-6 rounded-3xl shadow-xl shadow-emerald-500/5">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Active Ulcers</span>
                <span className="text-3xl font-black text-rose-500 italic">{stats.activeUlcers}</span>
              </div>
              <div className="bg-white dark:bg-slate-900/50 p-6 rounded-3xl shadow-xl shadow-emerald-500/5">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Total Healed</span>
                <span className="text-3xl font-black text-emerald-500 italic">{stats.healedPatients}</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Data Summary */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900/50 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-xl">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Total Quality Score</h3>
            <div className="bg-blue-600/10 p-2 rounded-xl">
               <TrendingUp className="text-blue-500 w-5 h-5" />
            </div>
          </div>
          <div className="flex flex-col items-center justify-center py-4">
            <h4 className="text-6xl font-black text-blue-600 italic tracking-tighter leading-none mb-2">{stats.avgCompliance}%</h4>
            <div className="px-4 py-1.5 bg-blue-600/10 text-blue-500 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
               Global Compliance
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/50 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-xl">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-black uppercase tracking-tight">Recent PU Audits</h3>
            <PieChart className="text-blue-500 w-6 h-6" />
          </div>
          <div className="space-y-4">
            {stats.recentAudits.length > 0 ? stats.recentAudits.map((audit, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest block">{audit.patientName || 'Clinical Record'}</span>
                  <span className="text-[8px] font-bold text-slate-500 uppercase">{audit.unitName}</span>
                </div>
                <div className={`text-xs font-black ${audit.totalScore >= 90 ? 'text-emerald-500' : 'text-blue-500'}`}>
                  {audit.totalScore}%
                </div>
              </div>
            )) : (
              <div className="h-40 flex items-center justify-center text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] border-2 border-dashed border-slate-100 dark:border-white/5 rounded-2xl">
                No Record Found
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/50 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-xl">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-black uppercase tracking-tight">Active Indicators</h3>
            <Activity className="text-emerald-500 w-6 h-6" />
          </div>
          <div className="space-y-4">
            {[
              { label: 'Falls Prevention', status: 'OPTIMAL' },
              { label: 'Infection Rate', status: 'STABLE' },
              { label: 'Medication Safety', status: 'OPTIMAL' },
              { label: 'Patient Support', status: 'ACTIVE' }
            ].map((indicator, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-white/5 rounded-2xl">
                <span className="text-[10px] font-black uppercase tracking-widest">{indicator.label}</span>
                <span className={`text-[9px] font-black ${indicator.status === 'OPTIMAL' ? 'text-emerald-500' : 'text-blue-500'}`}>{indicator.status}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
};

export default PiDashboard;

