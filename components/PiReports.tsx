
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft,
  FileText,
  Search,
  Database,
  Calendar,
  Building2,
  Clock,
  Eye,
  Download,
  Share2,
  Trash2,
  FileDown,
  CheckCircle,
  Trees as TreesIcon,
  FileText as FileIcon
} from 'lucide-react';
import { storageService } from '../services/storageService';

const PiReports: React.FC = () => {
  const navigate = useNavigate();
  const [reports, setReports] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReports = () => {
      // Get all stored audits for PI Hub
      const audits = storageService.getAudits();
      const piAudits = audits.filter(a => a.hub === 'pi' || a.auditType === 'pressure-ulcer');
      setReports(piAudits.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
      setLoading(false);
    };

    loadReports();
  }, []);

  const filteredReports = reports.filter(r => 
    r.patientName?.toLowerCase().includes(filter.toLowerCase()) ||
    r.unitName?.toLowerCase().includes(filter.toLowerCase()) ||
    r.auditor?.toLowerCase().includes(filter.toLowerCase())
  );

  if (loading) {
    return (
      <div className="h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-6 md:p-10 animate-in fade-in duration-700 pb-32">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-12 border-b border-white/5 pb-10">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => navigate('/pi')} 
            className="p-4 bg-slate-900 hover:bg-slate-800 rounded-2xl text-white transition-all active:scale-95 shadow-xl border border-white/5"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h2 className="text-3xl md:text-5xl font-black text-emerald-500 uppercase tracking-tighter leading-none">PI - HUB Reports</h2>
            <p className="text-slate-400 font-bold text-xs md:text-sm mt-2 tracking-widest uppercase">Pressure Ulcer Monitoring Records</p>
          </div>
        </div>

        <div className="relative group w-full lg:w-96">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
          <input 
            value={filter} 
            onChange={e => setFilter(e.target.value)} 
            placeholder="Search PI records..." 
            className="w-full pl-14 pr-6 py-5 bg-slate-900/50 border border-white/5 rounded-[2rem] text-sm font-bold text-white outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-slate-600"
          />
        </div>
      </header>

      {filteredReports.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredReports.map((report) => (
            <div 
              key={report.id}
              className="bg-slate-900/50 backdrop-blur-sm border border-white/5 p-6 rounded-[2.5rem] hover:border-blue-500/30 transition-all group shadow-xl"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="bg-blue-600/20 p-3 rounded-2xl">
                    <FileIcon className="w-6 h-6 text-blue-500" />
                  </div>
                  <div className="bg-blue-600/10 p-2 rounded-xl">
                    <TreesIcon className="w-4 h-4 text-blue-500" />
                  </div>
                </div>

                <div>
                  <h4 className="text-white font-black uppercase text-lg tracking-tight truncate">
                    {report.patientName || 'Clinical Record'}
                  </h4>
                  <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase mt-1">
                    <Building2 className="w-3.5 h-3.5" />
                    {report.unitName || 'General Unit'}
                  </div>
                  <div className="flex items-center gap-2 text-slate-500 text-[9px] font-bold uppercase mt-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(report.timestamp).toLocaleString()}
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between border-t border-white/5">
                  <div className="space-y-1">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                      Auditor: <span className="text-blue-400">{report.auditor || 'N/A'}</span>
                    </div>
                    <div className={`text-[10px] font-black uppercase tracking-widest ${
                      (report.totalScore || report.score) >= 90 ? 'text-emerald-500' : 'text-amber-500'
                    }`}>
                      {report.totalScore || report.score || 0}% Compliance
                    </div>
                  </div>
                  <button 
                    onClick={() => navigate(`/docs?type=pressure-ulcer&id=${report.id}`)}
                    className="p-2 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-600/20 active:scale-95 transition-all"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-40 text-center flex flex-col items-center gap-6 bg-slate-900/20 rounded-[4rem] border-2 border-dashed border-white/5">
          <Database className="w-16 h-16 text-slate-800" />
          <p className="text-slate-500 font-black uppercase tracking-widest text-xs">No PI records found</p>
          <button onClick={() => navigate('/pi')} className="mt-4 px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl">Back to PI Hub</button>
        </div>
      )}
    </div>
  );
};

export default PiReports;
