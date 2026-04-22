
import React, { useState, useEffect } from 'react';
import { ClipboardList, UserPlus, History, CheckCircle, Lock, AlertCircle, Database, ChevronRight, UserCheck, Trash2, Inbox } from 'lucide-react';
import { Visitor } from '../types';
import { storageService } from '../services/storageService';
import { syncService } from '../services/syncService';
import { db, saveData, sendToCloud, deleteFromCloud, getPhasePath } from '../services/firebase';
import { ref, onValue } from "firebase/database";

import { useNavigate } from 'react-router-dom';

const VisitorRegistry: React.FC = () => {
  const navigate = useNavigate();
  const [visitors, setVisitors] = useState<Visitor[]>(storageService.getVisitors());
  const [name, setName] = useState('');
  const [dept, setDept] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isDesigner, setIsDesigner] = useState(true);

  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains('dark'));
    setIsDesigner(true); // Always true for admin mode
    
    // Initial load
    setVisitors(storageService.getVisitors());

    // Real-time listener for registries
    const registriesRef = ref(db, getPhasePath('registries'));
    const unsubscribe = onValue(registriesRef, (snapshot) => {
      const val = snapshot.val();
      const cloudList = val ? Object.keys(val).map(key => ({ id: key, ...val[key] })) : [];
      
      setVisitors(prev => {
        const localVisitors = storageService.getVisitors();
        const visitorMap = new Map();
        
        // Add local first
        localVisitors.forEach(v => visitorMap.set(v.id, v));
        // Add cloud (overwrites if same ID)
        cloudList.forEach(v => visitorMap.set(v.id, v));
        
        const final = Array.from(visitorMap.values());
        // Sort by timestamp descending
        return final.sort((a, b) => {
          const dateA = new Date(a.timestamp || 0).getTime();
          const dateB = new Date(b.timestamp || 0).getTime();
          return dateB - dateA;
        });
      });
    });

    return () => unsubscribe();
  }, []);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !dept.trim()) return;

    const newVisitor: Visitor = {
      id: Date.now().toString(),
      name: name.trim(),
      department: dept.trim(),
      timestamp: new Date().toLocaleString('en-GB', { 
        day: '2-digit', month: 'short', year: 'numeric', 
        hour: '2-digit', minute: '2-digit' 
      }),
      isNew: true,
    };

    storageService.saveVisitor(newVisitor);
    setVisitors(storageService.getVisitors());
    
    // Sync to Google Sheets
    syncService.sendToGoogleSheets({
      type: 'visitor_registry',
      ...newVisitor
    });

    // Save to Firebase
    await sendToCloud('registries', newVisitor);
    
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);

    setName('');
    setDept('');
  };

  const handleMarkAsRead = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    storageService.markAsRead(id);
    setVisitors(storageService.getVisitors());
  };

  const handleDeleteVisitor = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (window.confirm("Are you sure you want to delete this visitor log?")) {
      await deleteFromCloud('registries', id);
      storageService.deleteVisitor(id);
      setVisitors(storageService.getVisitors());
      alert("Visitor log purged.");
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-500 pb-20">
      
      {showSuccess && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-500">
           <div className="bg-slate-900 border border-white/10 p-10 rounded-[3rem] w-full max-w-sm text-center space-y-8 shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="w-24 h-24 bg-blue-600 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl shadow-blue-900/40">
                 <UserCheck className="w-12 h-12 text-white" />
              </div>
              <div className="space-y-2">
                 <h4 className="text-3xl font-black uppercase">Presence Logged</h4>
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-relaxed">Safety protocols active for current entry.</p>
              </div>
              <div className="w-full flex flex-col gap-3">
                <button 
                  onClick={() => navigate('/docs?type=new-reports')} 
                  className="w-full bg-amber-500 text-white py-6 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl shadow-amber-500/20"
                >
                  View in New Reports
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

      <header className="pb-8 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3 mb-2">
           <div className="h-px w-6 bg-blue-600" />
           <span className="text-blue-600 font-black text-[9px] uppercase tracking-[0.3em]">Operational Flow</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tighter leading-none flex items-center gap-4">
          <ClipboardList className="text-blue-600 w-10 h-10 md:w-14 md:h-14" />
          Presence Registry
        </h2>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-1">
          <form onSubmit={handleCheckIn} className={`p-8 rounded-[3rem] border shadow-2xl space-y-8 sticky top-10 transition-colors compliance-card ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
            <h3 className="font-black text-sm uppercase flex items-center gap-3"><UserPlus className="w-5 h-5 text-blue-600" /> Quick Register</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Full Identity</label>
                <input required value={name} onChange={e => setName(e.target.value)} placeholder="Clinical Name / Visitor" className={`w-full bg-slate-50 dark:bg-slate-950 border-none rounded-2xl px-6 py-5 text-sm outline-none focus:ring-1 focus:ring-blue-900 transition-all`} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Assigned Unit</label>
                <input required value={dept} onChange={e => setDept(e.target.value)} placeholder="Department / Area" className={`w-full bg-slate-50 dark:bg-slate-950 border-none rounded-2xl px-6 py-5 text-sm outline-none focus:ring-1 focus:ring-blue-900 transition-all`} />
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white py-6 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-900/30 hover:bg-blue-500 active:scale-95 transition-all">
                LOG PRESENCE
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-6">
           <h3 className="font-black text-slate-500 text-[11px] uppercase tracking-[0.4em] px-2 flex items-center gap-3">
              <History className="w-5 h-5 opacity-40" /> Clinical Registry history
           </h3>
           
           {visitors.length > 0 ? (
             <div className={`rounded-[3.5rem] border shadow-sm overflow-hidden p-3 transition-colors compliance-card ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                <div className="space-y-2">
                   {visitors.filter(v => !v.isNew).map((v) => (
                    <div key={v.id} className="bg-white dark:bg-slate-900 p-6 rounded-[40px] shadow-sm transition-all hover:shadow-md group relative flex items-center justify-between">
                      <div className="flex items-center gap-6">
                        {/* المربع الصغير بتاع الأيقونة */}
                        <div className="bg-blue-600 w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-900/20 group-hover:scale-110 transition-transform">
                          {v.name.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-slate-900 dark:text-white font-bold uppercase tracking-tight text-sm">
                              {v.name}
                            </h3>
                            {v.isNew && (
                              <span className="px-2 py-0.5 bg-amber-500 text-white text-[8px] font-black rounded-full uppercase animate-pulse">New</span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">{v.department}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase block mb-1">Logged At</span>
                          <p className="text-[10px] font-bold dark:text-white">{v.timestamp}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {v.isNew && (
                            <button 
                              onClick={(e) => handleMarkAsRead(v.id, e)}
                              className="p-3 bg-amber-50 text-amber-600 rounded-xl hover:bg-amber-600 hover:text-white transition-all"
                              title="Mark as Read"
                            >
                              <Inbox className="w-4 h-4" />
                            </button>
                          )}
                          {isDesigner && (
                            <button 
                              onClick={(e) => handleDeleteVisitor(v.id, e)}
                              className="p-3 rounded-xl bg-red-50 text-red-600 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-600 hover:text-white"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
             </div>
           ) : (
             <div className={`p-20 md:p-32 rounded-[4rem] border-4 border-dashed text-center flex flex-col items-center gap-8 transition-colors ${isDarkMode ? 'bg-slate-900/30 border-slate-900/50' : 'bg-slate-50 border-slate-100'}`}>
                <div className="bg-white dark:bg-slate-900 p-10 rounded-full shadow-2xl ring-8 ring-slate-100 dark:ring-slate-900/50 animate-bounce-slow">
                   <ClipboardList className="w-16 h-16 text-slate-200" />
                </div>
                <div className="space-y-3 max-w-sm">
                   <h4 className="text-2xl font-black uppercase tracking-tight text-slate-300">Registry Is Idle</h4>
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed">Safety protocols require a log for all active personnel and visitors.</p>
                </div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default VisitorRegistry;
