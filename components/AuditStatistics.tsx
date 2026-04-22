import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie,
  Legend
} from 'recharts';
import { 
  TrendingUp, 
  Users, 
  ClipboardCheck, 
  Activity, 
  ArrowLeft,
  Filter,
  BarChart3,
  PieChart as PieChartIcon,
  Dna
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { storageService } from '../services/storageService';
import { db } from '../services/firebase';
import { ref, onValue } from "firebase/database";
import { AuditRecord, ClinicalReport } from '../types';

const AuditStatistics: React.FC = () => {
  const navigate = useNavigate();
  const [audits, setAudits] = useState<AuditRecord[]>([]);
  const [hhReports, setHhReports] = useState<any[]>([]);
  const [vaultReports, setVaultReports] = useState<ClinicalReport[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains('dark'));
    
    // Load local data first
    setAudits(storageService.getAudits());
    setVaultReports([...storageService.getReports(), ...storageService.getFindings()]);
    const savedHH = JSON.parse(localStorage.getItem('hand_hygiene_reports') || '[]');
    setHhReports(savedHH);

    // Listen to Firebase Findings (Vault)
    const findingsRef = ref(db, 'findings');
    const unsubscribeFindings = onValue(findingsRef, (snapshot) => {
      const val = snapshot.val();
      if (val) {
        const cloudList = Object.keys(val).map(key => ({ id: key, ...val[key], isMdroFinding: true }));
        setVaultReports(prev => {
          const localReports = storageService.getReports();
          const localFindings = storageService.getFindings();
          const reportMap = new Map();
          localReports.forEach(r => reportMap.set(r.id, r));
          localFindings.forEach(r => reportMap.set(r.id, r));
          cloudList.forEach(r => reportMap.set(r.id, r));
          return Array.from(reportMap.values());
        });
      }
    });

    // Listen to Firebase Audits
    const auditsRef = ref(db, 'audits');
    const unsubscribeAudits = onValue(auditsRef, (snapshot) => {
      const val = snapshot.val();
      if (val) {
        // Flatten nested audits (audits/type/id)
        const cloudList: AuditRecord[] = [];
        Object.entries(val).forEach(([key, value]: [string, any]) => {
          if (value && typeof value === 'object') {
            // If it's a direct audit (has id or auditor)
            if (value.id || value.auditor) {
              cloudList.push({ id: key, ...value });
            } else {
              // It's a subfolder (e.g., audits/hand-hygiene/id)
              Object.entries(value).forEach(([subKey, subValue]: [string, any]) => {
                if (subValue && typeof subValue === 'object') {
                  cloudList.push({ id: subKey, ...subValue });
                }
              });
            }
          }
        });

        setAudits(prev => {
          const localAudits = storageService.getAudits();
          const auditMap = new Map();
          localAudits.forEach(a => auditMap.set(a.id, a));
          cloudList.forEach(a => auditMap.set(a.id, a));
          return Array.from(auditMap.values());
        });
      }
    });

    return () => {
      unsubscribeFindings();
      unsubscribeAudits();
    };
  }, []);

  // Aggregate data by Auditor Name
  const getAuditorStats = () => {
    const stats: Record<string, { count: number, totalScore: number }> = {};
    
    // Process Weekly Audits
    audits.forEach(a => {
      const name = a.auditor || 'Unknown';
      if (!stats[name]) stats[name] = { count: 0, totalScore: 0 };
      stats[name].count += 1;
      stats[name].totalScore += (a.totalScore || 0);
    });

    // Process Vault Reports
    vaultReports.forEach(r => {
      const name = r.auditor || 'AI/Vault';
      if (!stats[name]) stats[name] = { count: 0, totalScore: 0 };
      stats[name].count += 1;
      
      // Calculate score if totalScore is missing
      let score = r.totalScore;
      if (score === undefined && r.extractedScores) {
        const scores = Object.values(r.extractedScores).map(s => Number(s)).filter(s => s > 0);
        score = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
      }
      stats[name].totalScore += (score || 0);
    });

    // Process Hand Hygiene Results
    hhReports.forEach(h => {
      const name = h.auditor || 'HH-Audit';
      if (!stats[name]) stats[name] = { count: 0, totalScore: 0 };
      stats[name].count += 1;
      stats[name].totalScore += (h.overall || 0);
    });
    
    return Object.entries(stats).map(([name, data]) => ({
      name,
      count: data.count,
      avgScore: Math.round(data.totalScore / data.count)
    })).sort((a, b) => b.count - a.count);
  };

  // Helper to get total score for a report
  const getReportScore = (r: ClinicalReport) => {
    if (r.totalScore !== undefined) return r.totalScore;
    if (r.extractedScores) {
      const scores = Object.values(r.extractedScores).map(s => Number(s)).filter(s => s > 0);
      return scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    }
    return 0;
  };

  // Aggregate data by Audit Type
  const getTypeStats = () => {
    const stats: Record<string, number> = {};
    
    audits.forEach(a => {
      const type = a.auditType || 'Other';
      stats[type] = (stats[type] || 0) + 1;
    });

    vaultReports.forEach(r => {
      const type = r.auditType || 'Vault-Entry';
      stats[type] = (stats[type] || 0) + 1;
    });

    hhReports.forEach(h => {
      const type = 'Hand Hygiene';
      stats[type] = (stats[type] || 0) + 1;
    });

    const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

    return Object.entries(stats).map(([name, value], index) => ({
      name: name.replace(/-/g, ' ').toUpperCase(),
      value,
      fill: COLORS[index % COLORS.length]
    }));
  };

  // Aggregate data by Pathogen (for MDRO findings)
  const getPathogenStats = () => {
    const stats: Record<string, number> = {};
    vaultReports.forEach(r => {
      if (r.isMdroFinding && r.mdroTransmission) {
        const pathogens = r.mdroTransmission.split(/[,&]/).map(p => p.trim()).filter(p => p);
        pathogens.forEach(p => {
          stats[p] = (stats[p] || 0) + 1;
        });
      }
    });

    const COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#06b6d4'];
    return Object.entries(stats).map(([name, value], index) => ({
      name,
      value,
      fill: COLORS[index % COLORS.length]
    })).sort((a, b) => b.value - a.value);
  };

  const auditorData = getAuditorStats();
  const typeData = getTypeStats();
  const pathogenData = getPathogenStats();

  const totalVaultScore = vaultReports.reduce((acc, r) => acc + getReportScore(r), 0);
  const totalAuditScore = audits.reduce((acc, a) => acc + (a.totalScore || 0), 0);
  const totalHHScore = hhReports.reduce((acc, h) => acc + (h.overall || 0), 0);
  const totalCount = (audits?.length || 0) + (vaultReports?.length || 0) + (hhReports?.length || 0);
  
  const calculateAvg = () => {
    try {
      if (!totalCount || totalCount === 0) return 0;
      const total = totalAuditScore + totalVaultScore + totalHHScore;
      return Math.round(total / totalCount);
    } catch (e) {
      return 0;
    }
  };

  const avgCompliance = calculateAvg();

  if (totalCount === 0) {
    return (
      <div className={`min-h-screen p-6 flex flex-col items-center justify-center space-y-6 ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
        <div className="bg-slate-900/10 p-10 rounded-full"><Activity className="w-20 h-20 text-slate-400 animate-pulse" /></div>
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-black uppercase tracking-tighter">No Audit Data Found</h2>
          <p className="text-slate-400 font-bold uppercase text-xs tracking-widest">Complete an audit or upload a report to see statistics</p>
        </div>
        <button 
          onClick={() => navigate(-1)} 
          className="bg-emerald-600 text-white px-10 py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl active:scale-95 transition-all"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-6 pb-32 space-y-10 animate-in fade-in duration-500 ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
      <header className="flex items-center gap-6">
        <button 
          onClick={() => navigate(-1)} 
          className={`p-4 rounded-3xl transition-all active:scale-90 ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 shadow-sm'}`}
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <span className="text-emerald-600 font-black text-[10px] uppercase tracking-[0.4em]">Analytics Engine</span>
          <h2 className="text-3xl font-black uppercase tracking-tighter">Audit Statistics</h2>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Auditor Performance Chart */}
        <section className={`p-8 rounded-[3.5rem] border shadow-xl space-y-8 ${isDarkMode ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-100'}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm uppercase flex items-center gap-3">
              <Users className="text-blue-500" /> Audits by Auditor
            </h3>
            <BarChart3 className="w-5 h-5 opacity-20" />
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={auditorData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 10, fontWeight: 'bold' }} 
                  width={100}
                />
                <Tooltip 
                  cursor={{ fill: isDarkMode ? '#ffffff05' : '#00000005' }}
                  contentStyle={{ 
                    backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', 
                    border: 'none', 
                    borderRadius: '16px', 
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="count" radius={[0, 10, 10, 0]} barSize={20}>
                  {auditorData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#3b82f6' : '#3b82f680'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-slate-400 font-bold text-center uppercase tracking-widest">Total audits performed by each staff member</p>
        </section>

        {/* Audit Type Distribution */}
        <section className={`p-8 rounded-[3.5rem] border shadow-xl space-y-8 ${isDarkMode ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-100'}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm uppercase flex items-center gap-3">
              <PieChartIcon className="text-emerald-500" /> Audit Distribution
            </h3>
            <Filter className="w-5 h-5 opacity-20" />
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={typeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {typeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', 
                    border: 'none', 
                    borderRadius: '16px', 
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    fontSize: '12px'
                  }}
                />
                <Legend 
                  verticalAlign="bottom" 
                  height={36} 
                  formatter={(value) => <span className="text-[9px] font-black uppercase tracking-tighter text-slate-500">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-slate-400 font-bold text-center uppercase tracking-widest">Breakdown of audit types logged in system</p>
        </section>

        {/* Pathogen Distribution (Only if findings exist) */}
        {pathogenData.length > 0 && (
          <section className={`p-8 rounded-[3.5rem] border shadow-xl space-y-8 lg:col-span-2 ${isDarkMode ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-100'}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-black text-sm uppercase flex items-center gap-3">
                <Dna className="text-red-500" /> Pathogen Distribution (Vault)
              </h3>
              <Activity className="w-5 h-5 opacity-20" />
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pathogenData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 10, fontWeight: 'bold' }} 
                  />
                  <YAxis hide />
                  <Tooltip 
                    cursor={{ fill: isDarkMode ? '#ffffff05' : '#00000005' }}
                    contentStyle={{ 
                      backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', 
                      border: 'none', 
                      borderRadius: '16px', 
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="value" radius={[10, 10, 0, 0]} barSize={40}>
                    {pathogenData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-slate-400 font-bold text-center uppercase tracking-widest">Frequency of pathogens identified in Vault reports</p>
          </section>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[
          { label: 'Total Audits', value: totalCount, icon: ClipboardCheck, color: 'text-blue-500', subLabel: 'RECORDS' },
          { label: 'Unique Auditors', value: auditorData.length, icon: Users, color: 'text-purple-500', subLabel: 'STAFF' },
          { label: 'Avg Compliance', value: avgCompliance + '%', icon: TrendingUp, color: 'text-emerald-500', subLabel: 'COMPLIANCE' },
          { label: 'System Health', value: 'Optimal', icon: Activity, color: 'text-amber-500', subLabel: 'STATUS' }
        ].map((stat, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-[40px] shadow-sm transition-all hover:shadow-md group">
            {/* المربع الصغير بتاع الأيقونة */}
            <div className="bg-slate-50 dark:bg-slate-800 w-12 h-12 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
              <stat.icon className={`${stat.color} w-6 h-6`} />
            </div>

            {/* العنوان */}
            <h3 className="text-slate-900 dark:text-white font-bold uppercase tracking-tight text-xs">
              {stat.label}
            </h3>

            {/* البيانات (Records & Compliance) */}
            <div className="flex justify-between mt-6">
              <div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase block mb-1">Info</span>
                <p className="text-lg font-bold dark:text-white">{stat.subLabel}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase block mb-1">Value</span>
                <p className="text-lg font-bold dark:text-white">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AuditStatistics;
