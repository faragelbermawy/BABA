
import React, { useState, useEffect } from 'react';
import { storageService } from '../services/storageService';
import { ShieldCheck, TrendingUp, AlertCircle } from 'lucide-react';

const PhaseController: React.FC = () => {
  const [currentPhase, setCurrentPhase] = useState(storageService.getPhase());
  const [showConfirm, setShowConfirm] = useState(false);
  const [targetPhase, setTargetPhase] = useState('');

  const phases = [
    { id: 'baseline', label: 'Baseline Phase', icon: ShieldCheck, color: 'emerald' },
    { id: 'improvement', label: 'Improvement Phase', icon: TrendingUp, color: 'blue' }
  ];

  const handlePhaseChange = (phaseId: string) => {
    if (phaseId === currentPhase) return;
    setTargetPhase(phaseId);
    setShowConfirm(true);
  };

  const confirmChange = () => {
    storageService.setPhase(targetPhase);
    setCurrentPhase(targetPhase);
    setShowConfirm(false);
    window.location.reload(); // Reload to refresh all listeners with new paths
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-white/5">
        {phases.map((phase) => {
          const Icon = phase.icon;
          const isActive = currentPhase === phase.id;
          return (
            <button
              key={phase.id}
              onClick={() => handlePhaseChange(phase.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 ${
                isActive 
                  ? `bg-${phase.color}-600 text-white shadow-lg shadow-${phase.color}-600/20` 
                  : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-white' : `text-${phase.color}-500`}`} />
              <span className="text-[10px] font-black uppercase tracking-tighter whitespace-nowrap">
                {phase.label}
              </span>
            </button>
          );
        })}
      </div>

      {showConfirm && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-10 w-full max-w-sm text-center space-y-8 shadow-2xl border border-white/10">
            <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center mx-auto">
              <AlertCircle className="w-10 h-10 text-amber-500" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black uppercase tracking-tight">Change Phase?</h3>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest leading-relaxed">
                All new reports will be saved to a separate path for comparison.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <button 
                onClick={confirmChange}
                className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-emerald-600/20 active:scale-95 transition-all"
              >
                Confirm Change
              </button>
              <button 
                onClick={() => setShowConfirm(false)}
                className="w-full bg-slate-100 dark:bg-slate-800 text-slate-500 py-5 rounded-2xl font-black uppercase text-xs tracking-widest active:scale-95 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhaseController;
