
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Stethoscope, 
  Trees as TreesIcon,
  ChevronLeft, 
  ChevronRight, 
  Save, 
  Trash2, 
  User, 
  MapPin, 
  Calendar,
  AlertCircle,
  CheckCircle2,
  Dot,
  Hash,
  Plus,
  ShieldCheck,
  Building2,
  Camera,
  X,
  Image as ImageIcon
} from 'lucide-react';
import { storageService } from '../services/storageService';
import { sendToCloud } from '../services/firebase';

const PressureUlcerAudit: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastScore, setLastScore] = useState(0);
  
  const [formData, setFormData] = useState({
    auditor: '',
    unitName: '',
    patientName: '',
    medicalNumber: '',
    roomNumber: '',
    auditDate: new Date().toISOString().split('T')[0],
    ulcers: [{ id: Date.now().toString(), stage: 'Stage 1', location: '', image: '' }],
    preventionMeasures: [] as string[],
    notes: ''
  });

  const stages = [
    { id: 'Stage 1', label: 'Stage 1', desc: 'Intact skin with non-blanchable redness' },
    { id: 'Stage 2', label: 'Stage 2', desc: 'Partial-thickness loss of dermis' },
    { id: 'Stage 3', label: 'Stage 3', desc: 'Full-thickness tissue loss' },
    { id: 'Stage 4', label: 'Stage 4', desc: 'Full-thickness tissue loss with exposed bone/tendon' },
    { id: 'Unstageable', label: 'Unstageable', desc: 'Obscured full-thickness skin and tissue loss' }
  ];

  const measures = [
    'Repositioning Q2H',
    'Specialized Mattress',
    'Heel Protectors',
    'Skin Barrier Cream',
    'Nutritional Support',
    'Moisture Management'
  ];

  const addUlcer = () => {
    setFormData(prev => ({
      ...prev,
      ulcers: [...prev.ulcers, { id: Date.now().toString(), stage: 'Stage 1', location: '', image: '' }]
    }));
  };

  const removeUlcer = (id: string) => {
    if (formData.ulcers.length === 1) return;
    setFormData(prev => ({
      ...prev,
      ulcers: prev.ulcers.filter(u => u.id !== id)
    }));
  };

  const updateUlcer = (id: string, field: 'stage' | 'location' | 'image', value: string) => {
    setFormData(prev => ({
      ...prev,
      ulcers: prev.ulcers.map(u => u.id === id ? { ...u, [field]: value } : u)
    }));
  };

  const handleImageUpload = (id: string, file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      updateUlcer(id, 'image', reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleMeasureToggle = (measure: string) => {
    setFormData(prev => ({
      ...prev,
      preventionMeasures: prev.preventionMeasures.includes(measure)
        ? prev.preventionMeasures.filter(m => m !== measure)
        : [...prev.preventionMeasures, measure]
    }));
  };

  const handleSave = async () => {
    if (!formData.auditor || !formData.unitName || !formData.patientName) {
      alert("Please fill required fields (Auditor, Unit, Patient)");
      return;
    }

    const auditId = `PU-${Date.now()}`;
    
    // Calculate Compliance Score
    const totalPossibleMeasures = measures.length;
    const selectedMeasures = formData.preventionMeasures.length;
    const complianceScore = Math.round((selectedMeasures / totalPossibleMeasures) * 100);
    setLastScore(complianceScore);

    const newAudit = {
      ...formData,
      id: auditId,
      timestamp: new Date().toISOString(),
      auditType: 'pressure-ulcer',
      hub: 'pi',
      totalScore: complianceScore,
      score: complianceScore,
      dailyFollowUp: (formData as any).dailyFollowUp || false,
      title: "Pressure Ulcer Audit",
      isNew: true
    };

    await storageService.saveAudit(newAudit as any);
    
    if ((formData as any).dailyFollowUp) {
      storageService.saveDailyFollowUp(newAudit as any);
    }
    
    // Update Patient Registry
    const ulcerCount = formData.ulcers.length;
    storageService.savePatient({
      id: `PAT-${Date.now()}-${formData.medicalNumber}`,
      name: formData.patientName,
      medicalNumber: formData.medicalNumber,
      department: formData.unitName,
      ulcerType: formData.ulcers[0]?.stage || 'Unstageable',
      ulcerCount: ulcerCount,
      status: ulcerCount === 0 ? 'healed' : 'active',
      lastAuditDate: new Date().toISOString()
    });

    await sendToCloud('audits/pressure-ulcer', newAudit);
    
    setShowSuccess(true);
  };

  return (
    <div className="max-w-4xl mx-auto pb-24 animate-in fade-in duration-700">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-8 px-1">
        <button 
          onClick={() => navigate('/pi')}
          className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm hover:scale-110 transition-transform"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center text-[#161e2e] dark:text-white">
          <h1 className="text-xl font-black uppercase tracking-tight">Pressure Ulcer Audit</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Quality Indicator Monitoring</p>
        </div>
        <div className="w-11" /> {/* Spacer */}
      </div>

      {/* Hero Banner */}
      <section className="mt-8 mb-12 relative h-48 md:h-56 rounded-[2.5rem] overflow-hidden shadow-2xl group bg-[#0a1120] flex items-center px-8 md:px-12 border border-blue-500/20">
        <div className="absolute top-6 left-8 flex flex-col gap-1">
          <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] opacity-90">
            PRESSURE ULCER MONITORING
          </span>
          <div className="w-10 h-0.5 bg-blue-500" />
        </div>
        <h3 className="text-3xl md:text-5xl font-black text-emerald-500 leading-[0.9] tracking-tighter italic">
          ARH-LTC<br />PI - HUB
        </h3>
        <div className="absolute right-8 top-1/2 -translate-y-1/2 opacity-20 group-hover:opacity-40 transition-opacity">
          <Stethoscope className="w-24 h-24 text-blue-500" />
        </div>
      </section>

      {/* Progress Bar */}
      <div className="flex items-center justify-between px-6 mb-12">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center text-[#161e2e] dark:text-white">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-500 ${
              step >= s ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
            }`}>
              {step > s ? <CheckCircle2 className="w-5 h-5" /> : <span className="text-xs font-black">{s}</span>}
            </div>
            {s < 3 && <div className={`w-12 h-1 bg-slate-200 dark:bg-slate-800 mx-2 rounded-full overflow-hidden`}>
              <div className={`h-full bg-blue-600 transition-all duration-700 ${step > s ? 'w-full' : 'w-0'}`} />
            </div>}
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900/50 backdrop-blur-md rounded-[3rem] p-8 md:p-12 shadow-2xl border border-slate-100 dark:border-white/5 text-[#161e2e] dark:text-white">
        
        {step === 1 && (
          <div className="space-y-8 animate-in slide-in-from-right-12 duration-500">
            <div className="space-y-2">
              <h2 className="text-2xl font-black uppercase tracking-tight italic">Basic Info</h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Identify the auditor and patient</p>
            </div>

            <div className="space-y-6">
              {/* Auditor & Unit */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Clinical Auditor Name</label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input 
                      type="text"
                      value={formData.auditor}
                      onChange={(e) => setFormData({...formData, auditor: e.target.value})}
                      placeholder="AUDITOR NAME"
                      className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-6 pl-14 pr-6 text-sm font-bold uppercase tracking-tight placeholder:text-slate-400 focus:ring-2 ring-blue-500/50 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Department / Unit</label>
                  <div className="relative">
                    <Building2 className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input 
                      type="text"
                      value={formData.unitName}
                      onChange={(e) => setFormData({...formData, unitName: e.target.value})}
                      placeholder="ENTER UNIT/DEPT"
                      className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-6 pl-14 pr-6 text-sm font-bold uppercase tracking-tight placeholder:text-slate-400 focus:ring-2 ring-blue-500/50 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="w-full h-px bg-slate-100 dark:bg-white/5" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Full Patient Name</label>
                  <div className="relative">
                    <User className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input 
                      type="text"
                      value={formData.patientName}
                      onChange={(e) => setFormData({...formData, patientName: e.target.value})}
                      placeholder="ENTER PATIENT NAME"
                      className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-6 pl-14 pr-6 text-sm font-bold uppercase tracking-tight placeholder:text-slate-400 focus:ring-2 ring-blue-500/50 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Medical Number (MRN)</label>
                  <div className="relative flex items-center gap-4">
                    <div className="relative flex-1">
                      <Hash className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                      <input 
                        type="text"
                        value={formData.medicalNumber}
                        onChange={(e) => setFormData({...formData, medicalNumber: e.target.value})}
                        placeholder="ENTER MEDICAL NO."
                        className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-6 pl-14 pr-6 text-sm font-bold uppercase tracking-tight placeholder:text-slate-400 focus:ring-2 ring-blue-500/50 transition-all"
                      />
                    </div>
                    <label className="flex items-center gap-2 px-4 py-6 bg-slate-100 dark:bg-white/5 rounded-2xl cursor-pointer hover:bg-slate-200 dark:hover:bg-white/10 transition-all">
                      <input 
                        type="checkbox"
                        checked={(formData as any).dailyFollowUp || false}
                        onChange={(e) => setFormData({...formData, dailyFollowUp: e.target.checked} as any)}
                        className="w-5 h-5 rounded-lg border-none bg-slate-300 dark:bg-white/10 text-blue-600 focus:ring-0"
                      />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Daily Follow-up</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Room No.</label>
                  <div className="relative">
                    <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input 
                      type="text"
                      value={formData.roomNumber}
                      onChange={(e) => setFormData({...formData, roomNumber: e.target.value})}
                      placeholder="ROOM"
                      className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-6 pl-14 pr-6 text-sm font-bold uppercase tracking-tight placeholder:text-slate-400 focus:ring-2 ring-blue-500/50 transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Audit Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                    <input 
                      type="date"
                      value={formData.auditDate}
                      onChange={(e) => setFormData({...formData, auditDate: e.target.value})}
                      className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-6 pl-14 pr-6 text-sm font-bold uppercase tracking-tight focus:ring-2 ring-blue-500/50 transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8 animate-in slide-in-from-right-12 duration-500 text-left">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <h2 className="text-2xl font-black uppercase tracking-tight italic">Clinical Findings</h2>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Document ulcer records</p>
              </div>
              <button 
                onClick={addUlcer}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-blue-600/20 active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" /> Add Ulcer
              </button>
            </div>

            <div className="space-y-12">
              {formData.ulcers.map((ulcer, index) => (
                <div key={ulcer.id} className="p-6 bg-slate-50 dark:bg-white/5 rounded-[2rem] border border-slate-100 dark:border-white/5 space-y-6 relative">
                  <div className="absolute -top-4 -left-2 bg-slate-900 text-white w-10 h-10 rounded-2xl flex items-center justify-center font-black text-xs shadow-xl">
                    {index + 1}
                  </div>
                  
                  {formData.ulcers.length > 1 && (
                    <button 
                      onClick={() => removeUlcer(ulcer.id)}
                      className="absolute -top-4 -right-2 bg-rose-500 text-white w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg shadow-rose-500/20 active:scale-95 transition-all"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Staging</label>
                      <div className="grid grid-cols-1 gap-2">
                        {stages.map((st) => (
                          <button
                            key={st.id}
                            onClick={() => updateUlcer(ulcer.id, 'stage', st.id)}
                            className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                              ulcer.stage === st.id 
                                ? 'border-blue-600 bg-blue-600/5' 
                                : 'border-slate-100 dark:border-white/5 hover:border-blue-500/30'
                            }`}
                          >
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-black uppercase tracking-tight block">{st.label}</span>
                              <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">{st.desc}</span>
                            </div>
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              ulcer.stage === st.id ? 'border-blue-600 bg-blue-600' : 'border-slate-300 dark:border-slate-700'
                            }`}>
                              {ulcer.stage === st.id && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Location</label>
                      <textarea 
                        value={ulcer.location}
                        onChange={(e) => updateUlcer(ulcer.id, 'location', e.target.value)}
                        placeholder="E.G. SACRUM, RIGHT HEEL, ETC..."
                        className="w-full bg-white dark:bg-slate-800 border-none rounded-2xl py-6 px-6 text-sm font-bold uppercase tracking-tight h-[120px] resize-none transition-all shadow-inner mb-4"
                      />

                      <div className="space-y-4">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Visual Documentation</label>
                        {ulcer.image ? (
                          <div className="relative rounded-3xl overflow-hidden aspect-video group">
                            <img 
                              src={ulcer.image} 
                              alt="Ulcer documentation" 
                              className="w-full h-full object-cover" 
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                              <button 
                                onClick={() => updateUlcer(ulcer.id, 'image', '')}
                                className="p-3 bg-rose-500 text-white rounded-xl shadow-xl hover:scale-110 active:scale-95 transition-all"
                              >
                                <X className="w-5 h-5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center gap-4 p-8 border-2 border-dashed border-slate-200 dark:border-white/10 rounded-3xl hover:border-blue-500/50 hover:bg-blue-500/5 transition-all cursor-pointer">
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={(e) => e.target.files?.[0] && handleImageUpload(ulcer.id, e.target.files[0])}
                            />
                            <div className="p-4 bg-blue-500/10 rounded-2xl">
                              <Camera className="w-8 h-8 text-blue-500" />
                            </div>
                            <div className="text-center">
                              <p className="text-[10px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Capture / Upload Image</p>
                              <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1">PNG, JPG up to 5MB</p>
                            </div>
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8 animate-in slide-in-from-right-12 duration-500 text-left">
            <div className="space-y-2">
              <h2 className="text-2xl font-black uppercase tracking-tight italic">Prevention Checklist</h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Verify prevention protocols in place</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {measures.map((measure) => (
                <button
                  key={measure}
                  onClick={() => handleMeasureToggle(measure)}
                  className={`flex items-center gap-4 p-6 rounded-2xl border-2 transition-all ${
                    formData.preventionMeasures.includes(measure)
                      ? 'border-emerald-600 bg-emerald-600/5 text-emerald-600'
                      : 'border-slate-100 dark:border-white/5 text-slate-400'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-xl flex items-center justify-center transition-all ${
                    formData.preventionMeasures.includes(measure) ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-white/10'
                  }`}>
                    {formData.preventionMeasures.includes(measure) && <CheckCircle2 className="w-4 h-4" />}
                  </div>
                  <span className="text-xs font-black uppercase tracking-tight">{measure}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Additional Notes</label>
              <textarea 
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="ANY ADDITIONAL CLINICAL OBSERVATIONS..."
                className="w-full bg-slate-100 dark:bg-white/5 border-none rounded-2xl py-6 px-6 text-sm font-bold uppercase tracking-tight h-32 resize-none transition-all"
              />
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between mt-12 pt-8 border-t border-slate-100 dark:border-white/5">
          <button
            onClick={() => step > 1 ? setStep(step - 1) : navigate('/pi')}
            className="flex items-center gap-2 px-8 py-4 text-slate-500 font-bold uppercase text-[10px] tracking-widest"
          >
            <ChevronLeft className="w-4 h-4" /> {step === 1 ? 'Cancel' : 'Back'}
          </button>

          {step < 3 ? (
            <button
              onClick={() => setStep(step + 1)}
              className="flex items-center gap-3 bg-blue-600 text-white px-10 py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20 active:scale-95 transition-all"
            >
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSave}
              className="flex items-center gap-3 bg-emerald-600 text-white px-12 py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-emerald-600/20 active:scale-95 transition-all"
            >
              <Save className="w-4 h-4" /> Save Audit
            </button>
          )}
        </div>
      </div>

      {showSuccess && (
        <div className="fixed inset-0 z-[6000] bg-[#0a1120]/95 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-500">
          <div className="bg-[#161e2e] border border-white/10 p-12 rounded-[3.5rem] w-full max-w-sm text-center space-y-8 shadow-2xl animate-in zoom-in-95 duration-300 text-white">
            <div className="w-24 h-24 bg-blue-600 rounded-[2.5rem] flex items-center justify-center mx-auto shadow-2xl shadow-blue-600/40">
              <TreesIcon className="w-12 h-12 text-white" />
            </div>
            <div className="space-y-3">
              <h4 className="text-3xl font-black text-white italic tracking-tighter uppercase">Audit Logged</h4>
              <div className="flex flex-col items-center gap-1 mt-4">
                 <p className="text-4xl font-black text-blue-500 italic tracking-tighter leading-none">{lastScore}%</p>
                 <p className="text-[8px] font-black text-blue-400 uppercase tracking-widest">Compliance Score</p>
              </div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] leading-relaxed mt-4">
                Pressure ulcer records synchronized with PI Vault.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => navigate('/pi')}
                className="w-full bg-emerald-600 text-white py-6 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-emerald-600/20 active:scale-95 transition-all"
              >
                Dashboard
              </button>
              <button 
                onClick={() => {
                  setShowSuccess(false);
                  setFormData({
                    auditor: '',
                    unitName: '',
                    patientName: '',
                    medicalNumber: '',
                    roomNumber: '',
                    auditDate: new Date().toISOString().split('T')[0],
                    ulcers: [{ id: Date.now().toString(), stage: 'Stage 1', location: '' }],
                    preventionMeasures: [] as string[],
                    notes: ''
                  });
                  setStep(1);
                }}
                className="w-full bg-slate-800 text-white py-6 rounded-2xl font-black text-xs uppercase tracking-[0.2em] active:scale-95 transition-all"
              >
                New Audit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PressureUlcerAudit;


