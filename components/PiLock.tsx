
import React, { useState } from 'react';
import { Lock, LogIn, Activity, ChevronLeft } from 'lucide-react';

interface PiLockProps {
  onUnlock: () => void;
  onCancel: () => void;
}

const PiLock: React.FC<PiLockProps> = ({ onUnlock, onCancel }) => {
  const [pin, setPin] = useState("");
  const CORRECT_PIN = "2026";

  const checkPin = () => {
    if (pin === CORRECT_PIN) {
      onUnlock();
    } else {
      alert("Incorrect PIN for PI - HUB. Please try again.");
      setPin("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      checkPin();
    }
  };

  return (
    <div className="fixed inset-0 z-[7000] bg-[#0a1120] flex items-center justify-center p-4 backdrop-blur-3xl animate-in fade-in duration-500">
      <div className="bg-[#161e2e] w-full max-w-md p-10 rounded-[3.5rem] border border-blue-500/20 shadow-2xl text-center space-y-8 animate-in zoom-in-95 duration-300">
        <div className="flex justify-center">
          <div className="bg-blue-500/10 p-6 rounded-3xl border border-blue-500/20">
            <Activity className="w-12 h-12 text-blue-500" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h2 className="text-white text-3xl font-black uppercase tracking-tighter italic">PI - HUB PROTECTED</h2>
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">Authorized Personnel Only</p>
        </div>

        <div className="space-y-6">
          <div className="relative group">
            <Lock className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
            <input 
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              onKeyDown={handleKeyPress}
              className="w-full bg-[#0a1120] border-2 border-white/5 focus:border-blue-500 rounded-2xl py-6 pl-16 pr-6 text-center text-white text-3xl tracking-[0.5em] font-black outline-none transition-all placeholder:text-slate-800"
              placeholder="••••"
              maxLength={4}
              autoFocus
            />
          </div>

          <button 
            onClick={checkPin}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-2xl transition-all active:scale-95 flex items-center justify-center gap-3 uppercase text-[10px] tracking-[0.2em] shadow-xl shadow-blue-600/20"
          >
            <LogIn className="w-5 h-5" /> Access Portal
          </button>
          
          <button 
            onClick={onCancel}
            className="w-full flex items-center justify-center gap-2 text-slate-500 hover:text-white transition-colors py-2 text-[10px] font-black uppercase tracking-widest"
          >
            <ChevronLeft className="w-4 h-4" /> Cancel & Return
          </button>
        </div>

        <div className="pt-4">
          <div className="w-12 h-1 bg-blue-500/20 mx-auto rounded-full" />
          <p className="mt-4 text-[9px] text-slate-600 font-bold uppercase tracking-[0.3em]">Farag Elbermawy Systems</p>
        </div>
      </div>
    </div>
  );
};

export default PiLock;
