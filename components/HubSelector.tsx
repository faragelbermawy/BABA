
import React from 'react';
import { Microscope, Activity, ChevronRight, Trees as TreesIcon } from 'lucide-react';
import { storageService } from '../services/storageService';

interface HubSelectorProps {
  onSelect: (hub: 'mdro' | 'pi') => void;
}

const HubSelector: React.FC<HubSelectorProps> = ({ onSelect }) => {
  const handleSelect = (hub: 'mdro' | 'pi') => {
    storageService.setHub(hub);
    onSelect(hub);
  };

  return (
    <div className="fixed inset-0 z-[5000] bg-[#0a1120] flex flex-col items-center justify-center p-6 sm:p-12 overflow-y-auto">
      {/* Background ECG Effect */}
      <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
        <svg viewBox="0 0 1000 100" className="w-full h-full preserve-3d">
          <path 
            d="M0,50 L100,50 L120,40 L140,60 L160,50 L300,50 L320,20 L340,80 L360,50 L600,50 L620,45 L640,55 L660,50 L800,50 L820,10 L840,90 L860,50 L1000,50" 
            fill="none" 
            stroke="#10b981" 
            strokeWidth="1"
            className="animate-[dash_15s_linear_infinite]"
            style={{ strokeDasharray: '1000', strokeDashoffset: '1000' }}
          />
        </svg>
      </div>

      <div className="relative w-full max-w-4xl space-y-12 text-center">
        {/* Logo Section */}
        <div className="space-y-4 animate-in fade-in slide-in-from-top-12 duration-1000">
          <div className="w-24 h-24 sm:w-32 sm:h-32 bg-[#161e2e] rounded-[2.5rem] flex items-center justify-center mx-auto shadow-2xl border border-white/5 group hover:scale-105 transition-transform">
            <TreesIcon className="w-12 h-12 sm:w-16 sm:h-16 text-emerald-500 stroke-[1.5]" />
          </div>
          <div className="space-y-1">
            <h1 className="text-4xl sm:text-6xl font-black text-white leading-tight tracking-tighter uppercase italic">
              ARH-LTC Clinical
            </h1>
            <p className="text-emerald-500 font-black text-xs sm:text-sm tracking-[0.4em] uppercase"> Intelligence Ecosystem </p>
          </div>
        </div>

        {/* Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 px-2 sm:px-0">
          {/* MDRO HUB Card */}
          <button 
            onClick={() => handleSelect('mdro')}
            className="group relative flex flex-col items-center p-8 sm:p-12 bg-[#161e2e]/50 backdrop-blur-md rounded-[3.5rem] border border-white/5 hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all duration-500 text-left overflow-hidden shadow-2xl"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full -translate-y-16 translate-x-16 blur-2xl group-hover:bg-emerald-500/20 transition-all" />
            
            <div className="w-20 h-20 bg-emerald-500 rounded-[2rem] flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 mb-8 self-start">
              <Microscope className="w-10 h-10" />
            </div>
            
            <div className="space-y-4 w-full text-left">
              <div className="space-y-1">
                <h2 className="text-3xl sm:text-4xl font-black text-white italic tracking-tighter uppercase leading-none"> MDRO HUB </h2>
                <span className="text-[10px] font-black text-emerald-500 tracking-[0.2em] uppercase"> Infection Control Intelligence </span>
              </div>
              
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
                Management of multidrug-resistant organisms through real-time surveillance and predictive audits.
              </p>
              
              <div className="flex items-center gap-2 pt-4 text-emerald-500 group-hover:translate-x-2 transition-transform">
                <span className="text-xs font-black uppercase tracking-[0.2em]"> Enter Command Center </span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          </button>

          {/* PI HUB Card */}
          <button 
            onClick={() => handleSelect('pi')}
            className="group relative flex flex-col items-center p-8 sm:p-12 bg-[#161e2e]/50 backdrop-blur-md rounded-[3.5rem] border border-white/5 hover:border-blue-500/30 hover:bg-blue-500/5 transition-all duration-500 text-left overflow-hidden shadow-2xl"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -translate-y-16 translate-x-16 blur-2xl group-hover:bg-blue-500/20 transition-all" />
            
            <div className="w-20 h-20 bg-blue-500 rounded-[2rem] flex items-center justify-center text-white shadow-lg shadow-blue-500/20 mb-8 self-start">
              <Activity className="w-10 h-10" />
            </div>
            
            <div className="space-y-4 w-full text-left">
              <div className="space-y-1">
                <h2 className="text-3xl sm:text-4xl font-black text-emerald-500 italic tracking-tighter uppercase leading-none"> PI - HUB </h2>
                <span className="text-[10px] font-black text-blue-500 tracking-[0.2em] uppercase"> Clinical Excellence & Quality </span>
              </div>
              
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
                Dedicated focus on healthcare quality indicators and pressure ulcer prevention strategies.
              </p>
              
              <div className="flex items-center gap-2 pt-4 text-blue-500 group-hover:translate-x-2 transition-transform">
                <span className="text-xs font-black uppercase tracking-[0.2em]"> Launch Quality Portal </span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          </button>
        </div>

        {/* Footer Credit */}
        <div className="pt-12">
          <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.4em]">
            Farag Elbermawy LTC Ecosystem • Version 2.0
          </p>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes dash {
          to {
            stroke-dashoffset: 0;
          }
        }
      `}} />
    </div>
  );
};

export default HubSelector;
