
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  UserPlus, 
  Search, 
  Building2, 
  Hash, 
  Layers, 
  Activity, 
  Trash2, 
  RefreshCw,
  ChevronLeft,
  Plus,
  Save,
  CheckCircle2,
  AlertCircle,
  History as HistoryIcon,
  X,
  Maximize2,
  Image as ImageIcon,
  User,
  Calendar
} from 'lucide-react';
import { storageService } from '../services/storageService';
import { PUPatient } from '../types';

const PressureUlcerRegistry: React.FC = () => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PUPatient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'healed'>('active');
  const [selectedPatientForHistory, setSelectedPatientForHistory] = useState<PUPatient | null>(null);
  const [patientHistory, setPatientHistory] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  const [newPatient, setNewPatient] = useState<Omit<PUPatient, 'id' | 'lastAuditDate' | 'status'>>({
    name: '',
    medicalNumber: '',
    department: '',
    ulcerType: 'Stage 1',
    ulcerCount: 1
  });

  useEffect(() => {
    loadPatients();
  }, []);

  const loadPatients = () => {
    const data = storageService.getPatients();
    setPatients(data);
  };

  const loadHistory = async (patient: PUPatient) => {
    setIsLoadingHistory(true);
    setSelectedPatientForHistory(patient);
    
    // Get all audits matching this MRN
    const allAudits = storageService.getAudits();
    const history = allAudits.filter(a => (a as any).medicalNumber === patient.medicalNumber);
    
    // Load heavy data (images) for these audits
    const historyWithImages = await Promise.all(history.map(async audit => {
      const fullAudit = JSON.parse(JSON.stringify(audit));
      if (fullAudit.ulcers && Array.isArray(fullAudit.ulcers)) {
        for (const ulcer of fullAudit.ulcers) {
          if (ulcer.image && ulcer.image.startsWith('__STORED_IN_IDB__:')) {
            const imageId = ulcer.image.split(':')[1];
            const data = await storageService.getBlob(imageId);
            ulcer.image = data || '';
          }
        }
      }
      return fullAudit;
    }));

    setPatientHistory(historyWithImages.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
    setIsLoadingHistory(false);
  };

  const handleManualAdd = () => {
    if (!newPatient.name || !newPatient.medicalNumber || !newPatient.department) {
      alert("Please fill in patient name, medical number, and department.");
      return;
    }

    const patient: PUPatient = {
      ...newPatient,
      id: `PAT-${Date.now()}`,
      status: activeTab,
      ulcerCount: activeTab === 'healed' ? 0 : newPatient.ulcerCount,
      ulcerType: activeTab === 'healed' ? 'Healed' : newPatient.ulcerType,
      lastAuditDate: new Date().toISOString()
    };

    storageService.savePatient(patient);
    loadPatients();
    setNewPatient({
      name: '',
      medicalNumber: '',
      department: '',
      ulcerType: 'Stage 1',
      ulcerCount: 1
    });
    setShowAddForm(false);
  };

  const handleSyncFromReports = () => {
    setIsSyncing(true);
    setTimeout(() => {
      const audits = storageService.getAudits().filter(a => a.auditType === 'pressure-ulcer');
      const existingPatients = storageService.getPatients();
      
      const newPatientsMap = new Map<string, PUPatient>();
      
      // Start with existing
      existingPatients.forEach(p => newPatientsMap.set(p.medicalNumber, p));
      
      // Merge from audits (taking latest info)
      audits.forEach(audit => {
        const mrn = (audit as any).medicalNumber;
        if (mrn) {
          const count = (audit as any).ulcers?.length || (audit as any).ulcerCount || 0;
          const patient: PUPatient = {
            id: `PAT-${Date.now()}-${mrn}`,
            name: (audit as any).patientName || 'Unknown',
            medicalNumber: mrn,
            department: (audit as any).unitName || audit.department || 'Unknown',
            ulcerType: (audit as any).ulcers?.[0]?.stage || 'Unstageable',
            ulcerCount: count,
            status: count === 0 ? 'healed' : 'active',
            lastAuditDate: audit.timestamp
          };
          
          const existing = newPatientsMap.get(mrn);
          if (!existing || new Date(audit.timestamp) > new Date(existing.lastAuditDate)) {
            newPatientsMap.set(mrn, patient);
          }
        }
      });
      
      const updatedList = Array.from(newPatientsMap.values());
      storageService.savePatients(updatedList);
      setPatients(updatedList);
      setIsSyncing(false);
    }, 1000);
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to remove this patient from the registry?")) {
      storageService.deletePatient(id);
      loadPatients();
    }
  };

  const toggleHealed = (patient: PUPatient) => {
    const updatedStatus: 'active' | 'healed' = patient.status === 'active' ? 'healed' : 'active';
    const updatedPatient: PUPatient = { 
      ...patient, 
      status: updatedStatus, 
      ulcerCount: updatedStatus === 'healed' ? 0 : (patient.ulcerCount || 1) 
    };
    storageService.savePatient(updatedPatient);
    loadPatients();
  };

  const filteredPatients = patients.filter(p => 
    (p.status === activeTab || (!p.status && activeTab === 'active')) &&
    (p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.medicalNumber.includes(searchTerm) ||
    p.department.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="max-w-6xl mx-auto pb-24 animate-in fade-in duration-700">
      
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
            <h1 className="text-3xl font-black uppercase tracking-tight text-slate-900 dark:text-white">PU Patient Registry</h1>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Pressure Ulcer Active Case Management</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={handleSyncFromReports}
            disabled={isSyncing}
            className="flex items-center gap-2 bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-white/10 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Sync from Audits'}
          </button>
          <button 
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-600/30 hover:scale-105 active:scale-95 transition-all"
          >
            <UserPlus className="w-4 h-4" /> Add Patient
          </button>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Registry', value: patients.length, color: 'text-blue-600', icon: Users },
          { label: 'Active Ulcers', value: patients.filter(p => p.status === 'active' || !p.status).length, color: 'text-rose-500', icon: Activity },
          { label: 'Healed Cases', value: patients.filter(p => p.status === 'healed').length, color: 'text-emerald-500', icon: CheckCircle2 },
          { label: 'Critical Units', value: new Set(patients.map(p => p.department)).size, color: 'text-amber-500', icon: Building2 },
        ].map((stat, i) => (
          <div key={i} className="bg-white dark:bg-slate-900/50 p-6 rounded-[2rem] border border-slate-100 dark:border-white/5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
              <span className={`text-2xl font-black ${stat.color}`}>{stat.value}</span>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div className="bg-white dark:bg-slate-900/50 backdrop-blur-md rounded-[3rem] p-8 md:p-12 shadow-2xl border border-slate-100 dark:border-white/5">
        
        {/* Tab Controls */}
        <div className="flex gap-4 mb-8 border-b border-slate-100 dark:border-white/5 pb-6">
          <button 
            onClick={() => setActiveTab('active')}
            className={`px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${
              activeTab === 'active' 
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' 
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-white'
            }`}
          >
            Active Patients ({patients.filter(p => p.status === 'active' || !p.status).length})
          </button>
          <button 
            onClick={() => setActiveTab('healed')}
            className={`px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${
              activeTab === 'healed' 
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30' 
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-white'
            }`}
          >
            Healed Patients ({patients.filter(p => p.status === 'healed').length})
          </button>
        </div>

        {/* Search & Filters */}
        <div className="relative mb-8 group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
          <input 
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Name, MRN, or Department..."
            className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-6 pl-14 pr-6 text-sm font-bold uppercase tracking-tight focus:ring-2 ring-blue-500/50 transition-all"
          />
        </div>

        {/* Table/List */}
        <div className="overflow-x-auto -mx-4 sm:mx-0">
          <table className="w-full border-separate border-spacing-y-4">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                <th className="px-6 py-2 text-left">Patient Details</th>
                <th className="px-6 py-2 text-left">MRN & Dept</th>
                <th className="px-6 py-2 text-center">Ulcer Info</th>
                <th className="px-6 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="space-y-4">
              {filteredPatients.length > 0 ? filteredPatients.map((patient) => (
                <tr key={patient.id} className="group bg-slate-50 hover:bg-slate-100 dark:bg-white/[0.02] dark:hover:bg-white/[0.04] transition-all rounded-2xl">
                  <td className="px-6 py-6 rounded-l-2xl">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                        <Users className="w-6 h-6 text-blue-500" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-slate-900 dark:text-white uppercase leading-none">{patient.name}</span>
                        <span className="text-[10px] font-bold text-slate-500 uppercase mt-1">Audit: {new Date(patient.lastAuditDate).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Hash className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-xs font-black text-slate-600 dark:text-slate-300">{patient.medicalNumber}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-[10px] font-bold text-slate-500 uppercase">{patient.department}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-6 text-center">
                    <div className="inline-flex flex-col items-center">
                      <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest mb-1 ${
                        patient.ulcerType.includes('Stage 1') || patient.ulcerType.includes('Stage 2') 
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30' 
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30'
                      }`}>
                        {patient.ulcerType}
                      </span>
                      <span className="text-[10px] font-black text-slate-500 uppercase">
                        {patient.ulcerCount} {patient.ulcerCount > 1 ? 'Ulcers' : 'Ulcer'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-6 text-right rounded-r-2xl">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => loadHistory(patient)}
                        className="p-2 text-indigo-500 hover:bg-indigo-500/10 rounded-lg transition-all"
                        title="View Visual Progress"
                      >
                        <HistoryIcon className="w-5 h-5" />
                      </button>
                      <button 
                         onClick={() => toggleHealed(patient)}
                         title={patient.status === 'healed' ? "Mark as Active" : "Mark as Healed"}
                         className={`p-2 rounded-lg transition-colors ${
                           patient.status === 'healed' ? 'text-amber-500 hover:bg-amber-500/10' : 'text-emerald-500 hover:bg-emerald-500/10'
                         }`}
                      >
                         <CheckCircle2 className="w-5 h-5" />
                      </button>
                      <button 
                         onClick={() => navigate(`/pi/pressure-ulcer`)}
                         className="p-2 text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors"
                      >
                         <Activity className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => handleDelete(patient.id)}
                        className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} className="py-20 text-center">
                    <div className="flex flex-col items-center gap-4 text-slate-400">
                      <Users className="w-16 h-16 opacity-20" />
                      <p className="text-xs font-black uppercase tracking-widest">No patients found in registry</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daily Monitoring Modal */}
      {selectedPatientForHistory && (
        <div className="fixed inset-0 z-[7000] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 w-full max-w-6xl h-full max-h-[90vh] rounded-[3rem] shadow-2xl border border-white/10 flex flex-col overflow-hidden">
            <div className="p-8 md:p-10 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50 dark:bg-white/[0.02]">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 bg-blue-600 rounded-[1.5rem] flex items-center justify-center text-white shadow-xl shadow-blue-600/20">
                  <User className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-2xl md:text-3xl font-black uppercase tracking-tight italic text-slate-900 dark:text-white">
                    {selectedPatientForHistory.name}
                  </h3>
                  <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-slate-500 mt-1">
                    <span>MRN: {selectedPatientForHistory.medicalNumber}</span>
                    <span className="w-1 h-1 bg-slate-300 rounded-full" />
                    <span>Unit: {selectedPatientForHistory.department}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setSelectedPatientForHistory(null)}
                className="p-4 bg-white dark:bg-white/5 rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all text-slate-500"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 md:p-12 space-y-12">
              {isLoadingHistory ? (
                <div className="flex flex-col items-center justify-center h-64 gap-6">
                  <RefreshCw className="w-12 h-12 text-blue-500 animate-spin" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Retrieving visual history...</p>
                </div>
              ) : patientHistory.length > 0 ? (
                <div className="space-y-16">
                  {patientHistory.map((audit, idx) => (
                    <div key={audit.id} className="relative pl-12 border-l-2 border-slate-100 dark:border-white/5">
                      <div className="absolute top-0 -left-[9px] w-4 h-4 bg-blue-600 rounded-full shadow-lg shadow-blue-600/50" />
                      
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                        <div className="space-y-1">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white">
                              Clinical Audit - {idx === 0 ? 'Latest' : `Record ${patientHistory.length - idx}`}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${
                              audit.score >= 90 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                            }`}>
                              Compliance: {audit.score}%
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                            <Calendar className="w-3 h-3" />
                            {new Date(audit.timestamp).toLocaleString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                          <User className="w-3 h-3" /> Auditor: <span className="text-slate-600 dark:text-slate-300 font-black">{audit.auditor}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {audit.ulcers && audit.ulcers.length > 0 ? (
                          audit.ulcers.map((ulcer: any, uIdx: number) => (
                            <div key={uIdx} className="bg-slate-50 dark:bg-white/[0.03] rounded-3xl p-6 border border-slate-100 dark:border-white/5 space-y-4">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black uppercase tracking-widest text-blue-500">Ulcer #{uIdx + 1}</span>
                                <span className="text-[10px] font-black px-3 py-1 bg-slate-200 dark:bg-white/5 rounded-lg text-slate-700 dark:text-slate-300">
                                  {ulcer.stage}
                                </span>
                              </div>
                              
                              <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase leading-relaxed h-12 overflow-y-auto">
                                {ulcer.location || "No location details provided"}
                              </p>

                              {ulcer.image ? (
                                <div className="relative aspect-square rounded-2xl overflow-hidden group cursor-zoom-in" onClick={() => setSelectedImage(ulcer.image)}>
                                  <img 
                                    src={ulcer.image} 
                                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                                    alt="Ulcer visual record"
                                    referrerPolicy="no-referrer"
                                  />
                                  <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <Maximize2 className="text-white w-6 h-6" />
                                  </div>
                                </div>
                              ) : (
                                <div className="aspect-square bg-slate-200/50 dark:bg-white/5 rounded-2xl flex flex-col items-center justify-center text-slate-400 gap-2">
                                  <ImageIcon className="w-8 h-8 opacity-20" />
                                  <span className="text-[8px] font-black uppercase tracking-widest opacity-50">No Visual Record</span>
                                </div>
                              )}
                            </div>
                          ))
                        ) : (
                          <div className="col-span-full h-24 bg-emerald-500/5 border border-emerald-500/20 rounded-3xl flex items-center justify-center gap-4 text-emerald-600">
                            <CheckCircle2 className="w-6 h-6" />
                            <span className="text-[10px] font-black uppercase tracking-widest">No Pressure Ulcers Noted In This Audit</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center gap-6">
                  <HistoryIcon className="w-20 h-20 text-slate-100 dark:text-slate-800" />
                  <div className="space-y-2">
                    <h4 className="text-xl font-black text-slate-400 uppercase tracking-widest">No Audit History</h4>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest max-w-sm mx-auto">
                      There are no pressure ulcer audits on record for this medical number yet.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Image Fullscreen Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-[8000] bg-slate-950 flex items-center justify-center p-4 md:p-12 animate-in zoom-in-95 duration-300"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-5xl w-full h-full flex items-center justify-center">
            <img 
              src={selectedImage} 
              className="max-w-full max-h-full rounded-2xl shadow-2xl border border-white/10" 
              alt="Ulcer visual documentation"
              referrerPolicy="no-referrer"
            />
            <button 
              className="absolute top-0 right-0 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all"
              onClick={() => setSelectedImage(null)}
            >
              <X className="w-8 h-8" />
            </button>
          </div>
        </div>
      )}

      {/* Manual Add Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-[6000] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-8 md:p-12 w-full max-w-2xl shadow-2xl border border-white/10 space-y-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-2xl font-black uppercase tracking-tight italic text-slate-900 dark:text-white">New Registry Entry</h3>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Manual patient documentation</p>
              </div>
              <button 
                onClick={() => setShowAddForm(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-colors"
              >
                <Plus className="w-6 h-6 rotate-45 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Patient Full Name</label>
                <input 
                  type="text"
                  value={newPatient.name}
                  onChange={(e) => setNewPatient({...newPatient, name: e.target.value})}
                  placeholder="NAME"
                  className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-5 px-6 text-sm font-bold uppercase tracking-tight focus:ring-2 ring-blue-500/50 transition-all text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Medical Number (MRN)</label>
                <input 
                  type="text"
                  value={newPatient.medicalNumber}
                  onChange={(e) => setNewPatient({...newPatient, medicalNumber: e.target.value})}
                  placeholder="MRN"
                  className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-5 px-6 text-sm font-bold uppercase tracking-tight focus:ring-2 ring-blue-500/50 transition-all text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Department / Ward</label>
                <input 
                  type="text"
                  value={newPatient.department}
                  onChange={(e) => setNewPatient({...newPatient, department: e.target.value})}
                  placeholder="UNIT"
                  className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-5 px-6 text-sm font-bold uppercase tracking-tight focus:ring-2 ring-blue-500/50 transition-all text-slate-900 dark:text-white"
                />
              </div>
              
              {activeTab === 'active' && (
                <>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Ulcer Type (Staging)</label>
                    <select 
                      value={newPatient.ulcerType}
                      onChange={(e) => setNewPatient({...newPatient, ulcerType: e.target.value})}
                      className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-5 px-6 text-sm font-bold uppercase tracking-tight focus:ring-2 ring-blue-500/50 transition-all text-slate-900 dark:text-white appearance-none"
                    >
                      <option>Stage 1</option>
                      <option>Stage 2</option>
                      <option>Stage 3</option>
                      <option>Stage 4</option>
                      <option>Unstageable</option>
                      <option>Deep Tissue (DTPI)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Number of Ulcers</label>
                    <input 
                      type="number"
                      min="1"
                      value={newPatient.ulcerCount}
                      onChange={(e) => setNewPatient({...newPatient, ulcerCount: parseInt(e.target.value) || 1})}
                      className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-5 px-6 text-sm font-bold uppercase tracking-tight focus:ring-2 ring-blue-500/50 transition-all text-slate-900 dark:text-white"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-4 pt-4">
              <button 
                onClick={() => setShowAddForm(false)}
                className="flex-1 px-8 py-5 bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-white/10 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handleManualAdd}
                className="flex-1 px-8 py-5 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-600/30 hover:bg-blue-500 transition-all"
              >
                Save Patient
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PressureUlcerRegistry;
