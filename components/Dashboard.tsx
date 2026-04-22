import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldCheck as ShieldIcon,
  Trees as TreesIcon,
  Database as DatabaseIcon,
  Sparkles as SparklesIcon,
  PlusCircle as PlusCircleIcon,
  Microscope,
  FileText,
  LayoutGrid,
  Hand,
  BarChart3,
  ClipboardCheck,
  CheckCircle2,
  Star,
  GraduationCap
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import { UserProgress, AuditRecord, ClinicalReport, Visitor } from '../types';
import { storageService } from '../services/storageService';
import { db, getPhasePath } from '../services/firebase';
import { ref, onValue } from "firebase/database";
import PhaseController from './PhaseController';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [lastGlobalSync, setLastGlobalSync] = useState<string | null>(null);
  const [reports, setReports] = useState<ClinicalReport[]>([...storageService.getReports(), ...storageService.getFindings()]);
  const [visitors, setVisitors] = useState<Visitor[]>(storageService.getVisitors());
  const [audits, setAudits] = useState<AuditRecord[]>(storageService.getAudits());

  const loadAllData = () => {
    setReports([...storageService.getReports(), ...storageService.getFindings()]);
    setVisitors(storageService.getVisitors());
    setAudits(storageService.getAudits());
    setLastGlobalSync(localStorage.getItem('mdro_last_global_sync_v2'));
    setIsDarkMode(document.documentElement.classList.contains('dark'));
  };

  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains('dark'));
    setLastGlobalSync(localStorage.getItem('mdro_last_global_sync_v2'));

    // Initialize aggregated data with local storage to prevent "disappearing" data
    // while waiting for Firebase listeners to fire.
    const localReports = storageService.getReports();
    const localFindings = storageService.getFindings();
    const localAudits = storageService.getAudits();
    const localVisitors = storageService.getVisitors();

    const aggregatedData: {
      audits: Record<string, AuditRecord>;
      registries: Record<string, Visitor>;
      findings: Record<string, ClinicalReport>;
      reports: Record<string, ClinicalReport>;
    } = {
      audits: Object.fromEntries(localAudits.map(a => [a.id, a])),
      registries: Object.fromEntries(localVisitors.map(v => [v.id, v])),
      findings: Object.fromEntries(localFindings.map(r => [r.id, r])),
      reports: Object.fromEntries(localReports.map(r => [r.id, r]))
    };

    const updateState = () => {
      const allAudits = Object.values(aggregatedData.audits);
      const allVisitors = Object.values(aggregatedData.registries);
      const allFindings = Object.values(aggregatedData.findings);
      const allReports = Object.values(aggregatedData.reports);

      // Find audits within the reports path
      const auditsFromReports = allReports.filter(r => r.totalScore !== undefined);

      // Deduplicate by ID to ensure accurate counts
      const reportMap = new Map();
      allFindings.forEach(r => reportMap.set(r.id, r));
      allReports.forEach(r => reportMap.set(r.id, r));
      const finalReports = Array.from(reportMap.values());

      const auditMap = new Map();
      allAudits.forEach(a => auditMap.set(a.id, a));
      auditsFromReports.forEach(a => auditMap.set(a.id, a));
      const finalAudits = Array.from(auditMap.values());

      const visitorMap = new Map();
      allVisitors.forEach(v => visitorMap.set(v.id, v));
      const finalVisitors = Array.from(visitorMap.values());

      setReports(finalReports);
      setAudits(finalAudits);
      setVisitors(finalVisitors);
    };

    // Initial state sync
    updateState();

    const unsubscribes: (() => void)[] = [];

    // Audits Listener
    const auditsRef = ref(db, getPhasePath('audits'));
    unsubscribes.push(onValue(auditsRef, (snapshot) => {
      const val = snapshot.val();
      if (val !== undefined) {
        const cloudAudits: Record<string, any> = {};
        if (val) {
          Object.keys(val).forEach(key => {
            const item = val[key];
            if (item.id && item.totalScore !== undefined) {
              cloudAudits[key] = { id: key, ...item };
            } else if (typeof item === 'object') {
              Object.keys(item).forEach(subKey => {
                cloudAudits[subKey] = { id: subKey, auditType: key, ...item[subKey] };
              });
            }
          });
        }
        
        // Merge with local to ensure no data loss and no duplicates
        const localAudits = storageService.getAudits();
        const dedupeMap = new Map();
        localAudits.forEach(a => dedupeMap.set(a.id, a));
        Object.values(cloudAudits).forEach((a: any) => dedupeMap.set(a.id, a));
        
        // Convert back to object format for aggregatedData
        const merged: Record<string, any> = {};
        dedupeMap.forEach((val, key) => merged[key] = val);
        aggregatedData.audits = merged;
        
        updateState();
      }
    }));

    // Registries Listener
    const registriesRef = ref(db, getPhasePath('registries'));
    unsubscribes.push(onValue(registriesRef, (snapshot) => {
      const val = snapshot.val();
      if (val !== undefined) {
        const cloudRegistries: Record<string, any> = {};
        if (val) {
          Object.keys(val).forEach(key => {
            cloudRegistries[key] = { id: key, ...val[key] };
          });
        }
        
        const local = storageService.getVisitors();
        const dedupeMap = new Map();
        local.forEach(v => dedupeMap.set(v.id, v));
        Object.values(cloudRegistries).forEach((v: any) => dedupeMap.set(v.id, v));
        
        const merged: Record<string, any> = {};
        dedupeMap.forEach((val, key) => merged[key] = val);
        aggregatedData.registries = merged;
        
        updateState();
      }
    }));

    // Findings Listener
    const findingsRef = ref(db, getPhasePath('findings'));
    unsubscribes.push(onValue(findingsRef, (snapshot) => {
      const val = snapshot.val();
      if (val !== undefined) {
        const cloudFindings: Record<string, any> = {};
        if (val) {
          Object.keys(val).forEach(key => {
            cloudFindings[key] = { id: key, ...val[key], isMdroFinding: true };
          });
        }
        
        const localReports = storageService.getReports();
        const localFindings = storageService.getFindings();
        const dedupeMap = new Map();
        localReports.forEach(r => dedupeMap.set(r.id, r));
        localFindings.forEach(r => dedupeMap.set(r.id, r));
        Object.values(cloudFindings).forEach((r: any) => dedupeMap.set(r.id, r));
        
        const merged: Record<string, any> = {};
        dedupeMap.forEach((val, key) => merged[key] = val);
        aggregatedData.findings = merged;
        
        updateState();
      }
    }));

    // Reports Listener
    const reportsRef = ref(db, getPhasePath('reports'));
    unsubscribes.push(onValue(reportsRef, (snapshot) => {
      const val = snapshot.val();
      if (val !== undefined) {
        const cloudReports: Record<string, any> = {};
        if (val) {
          Object.keys(val).forEach(type => {
            const typeData = val[type];
            if (typeData.id) {
              cloudReports[type] = { id: type, ...typeData };
            } else if (typeof typeData === 'object' && typeData !== null) {
              Object.keys(typeData).forEach(id => {
                cloudReports[id] = { id, auditType: type, ...typeData[id] };
              });
            }
          });
        }
        
        const localReports = storageService.getReports();
        const localFindings = storageService.getFindings();
        const dedupeMap = new Map();
        localReports.forEach(r => dedupeMap.set(r.id, r));
        localFindings.forEach(r => dedupeMap.set(r.id, r));
        Object.values(cloudReports).forEach((r: any) => dedupeMap.set(r.id, r));
        
        const merged: Record<string, any> = {};
        dedupeMap.forEach((val, key) => merged[key] = val);
        aggregatedData.reports = merged;
        
        updateState();
      }
    }));

    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, []);

  const { mdroReports, latestMdroFinding, sortedUnits, sortedPathogens } = React.useMemo(() => {
    const filtered = reports.filter(r => r.isMdroFinding && !r.isNew);
    const latest = filtered[0];
    
    const unitStats: Record<string, number> = {};
    const pathogenStats: Record<string, number> = {};

    filtered.forEach(r => {
      const units = r.unitName?.split(',').map(u => u.trim()) || [];
      const pathogens = r.mdroTransmission?.split(',').map(p => p.trim()) || [];
      units.forEach(u => { if(u) unitStats[u] = (unitStats[u] || 0) + 1; });
      pathogens.forEach(p => { if(p) pathogenStats[p] = (pathogenStats[p] || 0) + 1; });
    });

    const units = Object.entries(unitStats).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const pathogens = Object.entries(pathogenStats).sort((a, b) => b[1] - a[1]).slice(0, 4);

    return { mdroReports: filtered, latestMdroFinding: latest, sortedUnits: units, sortedPathogens: pathogens };
  }, [reports]);

  const auditStats = React.useMemo(() => {
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const parseDate = (dateStr: string) => {
      if (!dateStr) return new Date(0);
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) return d;
      
      // Handle "25 Feb 2026, 06:00" format
      try {
        const parts = dateStr.split(',');
        return new Date(parts[0]);
      } catch (e) {
        return new Date(0);
      }
    };

    const weekAudits = audits.filter(a => {
      if (a.isNew) return false;
      const auditDate = parseDate(a.timestamp);
      return auditDate >= oneWeekAgo;
    });

    const typeCounts: Record<string, number> = {};
    let totalCompliance = 0;
    
    weekAudits.forEach(a => {
      const type = a.auditType || 'General';
      typeCounts[type] = (typeCounts[type] || 0) + 1;
      totalCompliance += a.totalScore;
    });

    const chartData = Object.entries(typeCounts).map(([name, value]) => ({
      name: name.replace('-', ' ').toUpperCase(),
      value
    }));

    const avgCompliance = weekAudits.length > 0 ? Math.round(totalCompliance / weekAudits.length) : 0;

    // Auditor Activity Stats (Combined Audits and Reports)
    const getAuditorStats = (allAudits: any[], allReports: any[]) => {
      const combined = [
        ...allAudits.filter(a => !a.isNew), 
        ...allReports.filter(r => !r.isNew)
      ];
      const stats = combined.reduce((acc, report) => {
        // التأكد من قراءة الاسم بشكل صحيح وتجنب "Unknown"
        const name = report.auditor?.trim() || "Unspecified";
        acc[name] = (acc[name] || 0) + 1;
        return acc;
      }, {});

      // تحويل البيانات لشكل الرسم البياني مع عرض "الجميع" بدون .slice()
      return Object.entries(stats)
        .map(([name, value]) => ({ name, value: value as number }))
        .sort((a, b) => b.value - a.value); // ترتيب من الأكثر للأقل
    };

    const auditorChartData = getAuditorStats(audits, reports);

    return { chartData, avgCompliance, weekCount: weekAudits.length, auditorChartData };
  }, [audits, reports]);

  const getCompliance = (type: string) => {
    try {
      let scores: number[] = [];
      
      if (type === 'hand-hygiene') {
        scores = audits.filter(a => a.auditType === 'hand-hygiene').map(a => a.totalScore);
      } else if (type === 'mdro-finding') {
        scores = reports.filter(r => r.isMdroFinding && r.totalScore !== undefined).map(r => r.totalScore!);
      } else {
        scores = audits.filter(a => a.auditType === type).map(a => a.totalScore);
      }

      const validScores = scores.filter(s => typeof s === 'number' && !isNaN(s));
      if (validScores.length === 0) return 0;
      return Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length);
    } catch (e) {
      console.error("Error calculating compliance:", e);
      return 0;
    }
  };

  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const all = [
      ...storageService.getReports(),
      ...storageService.getFindings(),
      ...storageService.getAudits(),
      ...storageService.getVisitors()
    ];
    setUnreadCount(all.filter(r => r.isNew).length);
  }, [reports, audits, visitors]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      
      {/* Clinical Inbox Banner */}
      {unreadCount > 0 && (
        <div 
          onClick={() => navigate('/docs?type=new-reports')}
          className="bg-amber-500/10 border border-amber-500/20 p-6 rounded-[2.5rem] flex items-center justify-between group cursor-pointer hover:bg-amber-500/20 transition-all shadow-xl shadow-amber-500/5"
        >
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-amber-500 rounded-3xl flex items-center justify-center text-white shadow-lg shadow-amber-500/30 animate-pulse">
              <FileText className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-black uppercase tracking-tight text-amber-600 dark:text-amber-400">Clinical Inbox</h3>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">You have {unreadCount} unread intelligence reports</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-amber-500 text-white px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest group-hover:scale-105 transition-transform">
            Review Now
          </div>
        </div>
      )}

      {/* Welcome Section */}
      <section className="px-1">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-slate-800 dark:text-white leading-tight">Welcome,</h2>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">to ARH-LTC</p>
          </div>
          <div className="flex items-center gap-4">
            <PhaseController />
            <div className="bg-emerald-500/10 p-2 rounded-full">
              <SparklesIcon className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </div>
      </section>

      {/* Hero Banner - Redesigned to match image */}
      <section className="relative h-64 md:h-80 rounded-[2.5rem] overflow-hidden shadow-2xl group bg-[#0a1120] flex items-center px-8 md:px-16">
        {/* Top Label */}
        <div className="absolute top-8 left-8 md:left-16 flex flex-col gap-1">
          <span className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em] opacity-90">
            DESIGNED BY FARAG ELBERMAWY LTC
          </span>
          <div className="w-12 h-0.5 bg-emerald-500" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 w-full items-center gap-8">
          {/* Left Side: Text */}
          <div className="flex flex-col">
            <h3 className="text-4xl md:text-7xl font-black text-white leading-[0.9] tracking-tighter">
              ARH-LTC<br />MDRO HUB
            </h3>
          </div>

          {/* Right Side: Logo Box */}
          <div className="flex justify-center md:justify-end">
            <div className="w-40 h-40 md:w-56 md:h-56 bg-[#161e2e] rounded-[3rem] flex items-center justify-center shadow-inner border border-white/5">
              <TreesIcon className="w-24 h-24 md:w-32 md:h-32 text-emerald-500 stroke-[1.5]" />
            </div>
          </div>
        </div>

        {/* Bottom ECG Line */}
        <div className="absolute bottom-0 left-0 w-full h-16 opacity-40 pointer-events-none">
          <svg viewBox="0 0 1000 100" className="w-full h-full preserve-3d">
            <path 
              d="M0,50 L100,50 L120,40 L140,60 L160,50 L300,50 L320,20 L340,80 L360,50 L600,50 L620,45 L640,55 L660,50 L800,50 L820,10 L840,90 L860,50 L1000,50" 
              fill="none" 
              stroke="#10b981" 
              strokeWidth="2"
              className="animate-[dash_10s_linear_infinite]"
              style={{ strokeDasharray: '1000', strokeDashoffset: '1000' }}
            />
          </svg>
        </div>
      </section>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes dash {
          to {
            stroke-dashoffset: 0;
          }
        }
      `}} />

      {/* Quick Actions - Circular Icons */}
      <section className="flex items-center justify-between px-2 overflow-x-auto scrollbar-hide gap-6 pb-2">
        {[
          { label: 'Staff Audit', icon: ClipboardCheck, color: 'bg-blue-500', path: '/audit' },
          { label: 'MDRO Findings', icon: Microscope, color: 'bg-indigo-500', path: '/mdro-archive' },
          { label: 'Hand Hygiene Audit', icon: Hand, color: 'bg-emerald-500', path: '/hand-hygiene' },
          { label: 'HH Results', icon: CheckCircle2, color: 'bg-rose-500', path: '/hand-hygiene-results' },
          { label: 'Statistics', icon: BarChart3, color: 'bg-purple-500', path: '/audit-stats' },
          { label: 'Reports', icon: FileText, color: 'bg-amber-500', path: '/docs' },
          { label: 'Golden Files', icon: Star, color: 'bg-yellow-500', path: '/golden-files' },
          { label: 'Learning', icon: GraduationCap, color: 'bg-cyan-500', path: '/learning' },
        ].map((action, idx) => (
          <div 
            key={idx} 
            onClick={() => navigate(action.path)}
            className="flex flex-col items-center gap-3 min-w-[70px] group cursor-pointer"
          >
            <div className={`${action.color} w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg shadow-black/5 group-hover:scale-110 transition-transform duration-500`}>
              <action.icon className="w-7 h-7" />
            </div>
            <span className="text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-tighter">{action.label}</span>
          </div>
        ))}
      </section>

      {/* Latest Updates / Stats (Repurposed) */}
      <section className="space-y-6">
        <div className="flex items-center gap-3 px-1">
          <div className="w-1.5 h-6 bg-emerald-500 rounded-full" />
          <h3 className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-tight">System Statistics</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { label: 'Compliance Rate', value: auditStats.avgCompliance + '%', icon: ShieldIcon, color: 'text-emerald-500', subLabel: 'COMPLIANCE' },
            { label: 'Total Records', value: reports.filter(r => !r.isNew).length + audits.filter(a => !a.isNew).length + visitors.filter(v => !v.isNew).length, icon: DatabaseIcon, color: 'text-blue-500', subLabel: 'RECORDS' }
          ].map((stat, i) => (
            <div key={i} className={`p-8 rounded-[3rem] border shadow-xl flex flex-col justify-between min-h-[240px] transition-all hover:scale-[1.02] backdrop-blur-md ${isDarkMode ? 'bg-slate-900/40 border-white/5' : 'bg-white/80 border-slate-100'}`}>
              <div className="flex justify-between items-start">
                <div className={`${stat.color} p-4 bg-current/10 rounded-2xl`}><stat.icon className="w-6 h-6" /></div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-2">{stat.label}</p>
              </div>
              
              <div className="flex flex-col items-end">
                <div className="flex items-baseline gap-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.subLabel}</span>
                  <p className="text-4xl font-black tracking-tighter">{stat.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
};

export default Dashboard;