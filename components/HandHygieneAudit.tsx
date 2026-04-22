import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Droplets, Activity, CheckCircle2 } from 'lucide-react';
import { storageService } from '../services/storageService';
import { sendToCloud } from '../services/firebase';
import { ClinicalReport } from '../types';
import { useNavigate } from 'react-router-dom';

const HandHygieneAudit = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<any[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);
  
  const moments = [
    { id: 1, label: "Moment 1", desc: "Before touching a patient" },
    { id: 2, label: "Moment 2", desc: "Before clean/aseptic procedures" },
    { id: 3, label: "Moment 3", desc: "After body fluid exposure risk" },
    { id: 4, label: "Moment 4", desc: "After touching a patient" },
    { id: 5, label: "Moment 5", desc: "After touching patient surroundings" }
  ];

  const handleAudit = (momentId: number, isPass: boolean) => {
    const entry = { id: Date.now(), moment: momentId, status: isPass ? 'Pass' : 'Fail', time: new Date().toLocaleTimeString() };
    setLogs([entry, ...logs]);
  };

  const getRate = (id: number) => {
    const mLogs = logs.filter(l => l.moment === id);
    return mLogs.length ? Math.round((mLogs.filter(l => l.status === 'Pass').length / mLogs.length) * 100) : 0;
  };

  const handleSave = async () => {
    if (logs.length === 0) return;

    const overall = Math.round(
      moments.reduce((acc, m) => acc + getRate(m.id), 0) / moments.length
    );

    const stats = moments.map(m => ({
      moment: m.label,
      rate: getRate(m.id)
    }));

    const reportId = `HH-${Date.now()}`;
    const now = new Date();
    const timestamp = now.toLocaleString('en-GB', { 
      day: '2-digit', month: 'short', year: 'numeric', 
      hour: '2-digit', minute: '2-digit' 
    });

    const newReport: ClinicalReport = {
      id: reportId,
      title: "Hand Hygiene Audit",
      unitName: "General Unit", 
      reportDate: now.toLocaleDateString(),
      date: now.toLocaleDateString(),
      time: now.toLocaleTimeString(),
      timestamp: timestamp,
      analysisDate: now.toISOString(),
      extractedScores: {
        handHygiene: overall
      },
      summary: `WHO 5 Moments Audit completed with ${overall}% compliance.`,
      status: 'analyzed',
      isMdroFinding: false,
      auditType: 'hand-hygiene',
      overall: overall,
      stats: stats,
      totalScore: overall,
      isNew: false
    };

    // Save locally
    await storageService.saveReport(newReport);
    
    // Save to Firebase
    await sendToCloud('audits/hand-hygiene', newReport);
    
    // Clear logs after saving
    setLogs([]);
    setShowSuccess(true);
  };

  return (
    <div className="p-4 bg-[#0a0f1e] min-h-screen text-white rounded-[2.5rem] overflow-hidden pb-32">
      
      {showSuccess && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-500">
           <div className="bg-slate-900 border border-white/10 p-10 rounded-[3rem] w-full max-w-sm text-center space-y-8 shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="w-24 h-24 bg-emerald-500 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/40">
                 <CheckCircle2 className="w-12 h-12 text-white" />
              </div>
              <div className="space-y-2">
                 <h4 className="text-3xl font-black uppercase">Audit Logged</h4>
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-relaxed">Compliance data secure in vault.</p>
              </div>
              <div className="w-full flex flex-col gap-3">
                <button 
                  onClick={() => navigate('/hand-hygiene-results')} 
                  className="w-full bg-emerald-600 text-white py-6 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-600/20"
                >
                  View Results
                </button>
                <button 
                  onClick={() => setShowSuccess(false)} 
                  className="w-full bg-slate-800 text-white py-6 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl"
                >
                  Dismiss
                </button>
              </div>
           </div>
        </div>
      )}

      <div className="mb-6 flex items-center justify-between bg-blue-500/10 p-4 rounded-2xl border border-blue-500/20">
        <div>
          <h1 className="text-xl font-bold">HAND HYGIENE AUDIT</h1>
          <p className="text-[10px] text-blue-400 font-mono">WHO 5 MOMENTS STANDARD</p>
        </div>
        <Droplets className="text-blue-400" size={28} />
      </div>

      <div className="space-y-4">
        {moments.map(m => (
          <div key={m.id} className="bg-white dark:bg-slate-900 p-6 rounded-[40px] shadow-sm transition-all hover:shadow-md group">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-4">
                {/* المربع الصغير بتاع الأيقونة */}
                <div className="bg-blue-500/10 dark:bg-blue-500/20 w-12 h-12 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
                  <Droplets className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-widest block mb-1">{m.label}</span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight">{m.desc}</h3>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase block mb-1">Rate</span>
                <p className={`text-xl font-bold ${getRate(m.id) >= 80 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-500'}`}>
                  {getRate(m.id)}%
                </p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mt-6">
              <button 
                onClick={() => handleAudit(m.id, true)} 
                className="bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-600 text-emerald-600 dark:text-emerald-400 hover:text-white py-3 rounded-xl font-bold text-[10px] uppercase transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <ShieldCheck size={14} /> PASS
              </button>
              <button 
                onClick={() => handleAudit(m.id, false)} 
                className="bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white py-3 rounded-xl font-bold text-[10px] uppercase transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <ShieldAlert size={14} /> FAIL
              </button>
            </div>
          </div>
        ))}
      </div>

      {logs.length > 0 && (
        <div className="mt-10 px-2">
          <button 
            onClick={handleSave}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 uppercase tracking-widest active:scale-95"
          >
            <Activity size={18} /> SAVE AUDIT TO RESULTS
          </button>
        </div>
      )}
    </div>
  );
};

export default HandHygieneAudit;
