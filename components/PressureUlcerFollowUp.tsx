
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  History, 
  ChevronLeft, 
  Calendar, 
  User, 
  Building2, 
  Hash, 
  AlertCircle, 
  CheckCircle2, 
  Activity,
  Trash2,
  BellRing,
  PlusCircle,
  Stethoscope
} from 'lucide-react';
import { storageService } from '../services/storageService';
import { AuditRecord } from '../types';

const PressureUlcerFollowUp: React.FC = () => {
  const navigate = useNavigate();
  const [followUps, setFollowUps] = useState<AuditRecord[]>([]);
  const [completedToday, setCompletedToday] = useState<string[]>([]);
  const [showAddManual, setShowAddManual] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const [manualEntry, setManualEntry] = useState({
    patientName: '',
    medicalNumber: '',
    department: '',
    unitName: ''
  });

  useEffect(() => {
    loadFollowUps();
    const completed = sessionStorage.getItem('pu_completed_followups');
    if (completed) setCompletedToday(JSON.parse(completed));
  }, []);

  const loadFollowUps = () => {
    const data = storageService.getDailyFollowUps();
    setFollowUps(data);
  };

  const handleManualAdd = () => {
    if (!manualEntry.patientName || !manualEntry.medicalNumber) {
      alert("Please enter patient name and medical number.");
      return;
    }

    const newAudit: any = {
      id: `AU-MAN-${Date.now()}`,
      timestamp: new Date().toISOString(),
      patientName: manualEntry.patientName,
      medicalNumber: manualEntry.medicalNumber,
      department: manualEntry.department || manualEntry.unitName || 'Unknown',
      unitName: manualEntry.unitName || manualEntry.department || 'Unknown',
      auditType: 'pressure-ulcer',
      dailyFollowUp: true,
      hub: 'pi',
      isNew: true
    };

    storageService.saveDailyFollowUp(newAudit);
    loadFollowUps();
    setShowAddManual(false);
    setManualEntry({ patientName: '', medicalNumber: '', department: '', unitName: '' });
  };

  const markCompleted = (id: string, name: string) => {
    const newCompleted = [...completedToday, id];
    setCompletedToday(newCompleted);
    sessionStorage.setItem('pu_completed_followups', JSON.stringify(newCompleted));
    
    setNotification(`${name} has been monitored for today!`);
    setTimeout(() => setNotification(null), 5000);
  };

  const removeFollowUp = (id: string) => {
    if (window.confirm("Remove this patient from daily monitoring?")) {
      storageService.deleteFollowUp(id);
      loadFollowUps();
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-24 animate-in fade-in duration-700">
      
      {/* Notification Banner */}
      {notification && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[8000] w-full max-w-md px-4 animate-in slide-in-from-top-4 duration-500">
          <div className="bg-emerald-600 text-white p-4 rounded-2xl shadow-2xl flex items-center gap-4 border border-white/20">
            <div className="bg-white/20 p-2 rounded-xl">
              <BellRing className="w-5 h-5 animate-bounce" />
            </div>
            <p className="text-xs font-black uppercase tracking-widest">{notification}</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12 px-1">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => navigate('/pi')}
            className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm hover:scale-110 transition-transform"
          >
            <ChevronLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
          </button>
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tight text-slate-900 dark:text-white">Daily Monitoring</h1>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest italic">Pressure Ulcer Daily Follow-up List</p>
          </div>
        </div>

        <button 
          onClick={() => setShowAddManual(true)}
          className="flex items-center gap-3 bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-blue-600/30 hover:scale-105 active:scale-95 transition-all"
        >
          <PlusCircle className="w-4 h-4" /> Add Patient to List
        </button>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-[#161e2e] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl overflow-hidden relative group">
          <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all" />
          <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-2">Patients on Watch</h4>
          <span className="text-4xl font-black text-white italic">{followUps.length}</span>
        </div>
        <div className="bg-[#161e2e] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl overflow-hidden relative group">
          <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all" />
          <h4 className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-2">Completed Today</h4>
          <span className="text-4xl font-black text-white italic">{completedToday.length}</span>
        </div>
        <div className="bg-[#161e2e] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl overflow-hidden relative group">
          <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl group-hover:bg-rose-500/20 transition-all" />
          <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-2">Pending Monitoring</h4>
          <span className="text-4xl font-black text-white italic">{followUps.length - completedToday.length}</span>
        </div>
      </div>

      {/* Follow-up Cards */}
      <div className="space-y-4">
        {followUps.length > 0 ? (
          followUps.map((patient) => {
            const isDone = completedToday.includes(patient.id);
            return (
              <div 
                key={patient.id} 
                className={`flex flex-col md:flex-row md:items-center justify-between p-8 rounded-[2.5rem] border transition-all ${
                  isDone 
                  ? 'bg-emerald-500/5 border-emerald-500/20' 
                  : 'bg-white dark:bg-slate-900/50 border-slate-100 dark:border-white/5 shadow-xl'
                }`}
              >
                <div className="flex items-center gap-6 mb-6 md:mb-0">
                  <div className={`w-16 h-16 rounded-[1.25rem] flex items-center justify-center transition-colors ${
                    isDone ? 'bg-emerald-500 text-white' : 'bg-blue-500/10 text-blue-500'
                  }`}>
                    {isDone ? <CheckCircle2 className="w-8 h-8" /> : <User className="w-8 h-8" />}
                  </div>
                  <div className="space-y-1">
                    <h3 className={`text-xl font-black uppercase tracking-tight italic ${isDone ? 'text-emerald-500' : 'text-slate-900 dark:text-white'}`}>
                      {patient.patientName}
                    </h3>
                    <div className="flex flex-wrap gap-4 text-[10px] font-black uppercase tracking-widest text-slate-500">
                      <div className="flex items-center gap-1">
                        <Hash className="w-3.5 h-3.5" /> {patient.medicalNumber}
                      </div>
                      <div className="flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" /> {patient.department || patient.unitName}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Added: {new Date(patient.timestamp).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {!isDone && (
                    <button 
                      onClick={() => markCompleted(patient.id, patient.patientName)}
                      className="bg-emerald-600 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-emerald-600/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
                    >
                      <Activity className="w-4 h-4" /> Log Follow-up
                    </button>
                  )}
                  <button 
                    onClick={() => navigate('/pi/pressure-ulcer')}
                    className="p-4 bg-blue-500/10 text-blue-500 rounded-2xl hover:bg-blue-500/20 transition-colors"
                    title="Start New Audit"
                  >
                    <Stethoscope className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => removeFollowUp(patient.id)}
                    className="p-4 bg-rose-500/10 text-rose-500 rounded-2xl hover:bg-rose-500/20 transition-colors"
                    title="Remove from List"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white dark:bg-slate-900 p-24 rounded-[3rem] border border-slate-100 dark:border-white/5 text-center flex flex-col items-center gap-6">
            <BellRing className="w-20 h-20 text-slate-200 dark:text-slate-800" />
            <div className="space-y-2">
              <h3 className="text-xl font-black text-slate-400 uppercase tracking-[0.2em]">No Follow-ups Tracking</h3>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest max-w-sm mx-auto">
                Patients flagged for daily monitoring during audits will appear here for continuous nursing observation.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Manual Entry Modal */}
      {showAddManual && (
        <div className="fixed inset-0 z-[6000] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-8 md:p-12 w-full max-w-2xl shadow-2xl border border-white/10 space-y-8 animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-black uppercase tracking-tight italic text-slate-900 dark:text-white">Flag for Monitoring</h3>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">Add patient to daily watch list</p>
              </div>
              <button onClick={() => setShowAddManual(false)} className="p-2 hover:bg-slate-100 rounded-full dark:hover:bg-white/5">
                <Trash2 className="w-6 h-6 rotate-45 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Patient Name</label>
                <input 
                  type="text"
                  value={manualEntry.patientName}
                  onChange={(e) => setManualEntry({...manualEntry, patientName: e.target.value})}
                  className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-5 px-6 font-bold uppercase text-sm"
                  placeholder="NAME"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">MRN</label>
                <input 
                  type="text"
                  value={manualEntry.medicalNumber}
                  onChange={(e) => setManualEntry({...manualEntry, medicalNumber: e.target.value})}
                  className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-5 px-6 font-bold uppercase text-sm"
                  placeholder="MEDICAL NO."
                />
              </div>
              <div className="space-y-2 col-span-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Department</label>
                <input 
                  type="text"
                  value={manualEntry.department}
                  onChange={(e) => setManualEntry({...manualEntry, department: e.target.value})}
                  className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-5 px-6 font-bold uppercase text-sm"
                  placeholder="WARD / UNIT"
                />
              </div>
            </div>

            <div className="flex gap-4">
              <button 
                onClick={() => setShowAddManual(false)}
                className="flex-1 px-8 py-5 bg-slate-100 dark:bg-white/5 text-slate-600 rounded-2xl font-black text-[10px] uppercase tracking-widest"
              >
                Cancel
              </button>
              <button 
                onClick={handleManualAdd}
                className="flex-1 px-8 py-5 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-600/20"
              >
                Start Monitoring
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PressureUlcerFollowUp;
