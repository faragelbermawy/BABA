import { ClinicalReport, AuditRecord, Visitor, UserProgress, GoldenFile, PUPatient } from '../types';

export const KEYS = {
  REPORTS: 'mdro_reports_v2', 
  FINDINGS: 'mdro_findings_v2',
  AUDITS: 'mdro_audits_v2',
  VISITORS: 'mdro_visitors_v2',
  PROGRESS: 'mdro_user_progress_v2',
  SYNC: 'mdro_last_global_sync_v2',
  THEME: 'mdro_theme_v2',
  GOLDEN_FILES: 'mdro_golden_files_v2',
  PHASE: 'mdro_current_phase_v2',
  HUB: 'arh_ltc_current_hub',
  PATIENTS: 'arh_pu_patients_v1',
  FOLLOW_UPS: 'arh_pu_followups_v1'
};

const DB_NAME = 'MDRO_LTC_BLOBS';
const STORE_NAME = 'blobs';

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const storageService = {
  getPhase: () => {
    try {
      return localStorage.getItem(KEYS.PHASE) || 'baseline';
    } catch (e) {
      return 'baseline';
    }
  },
  
  setPhase: (phase: string) => {
    try {
      localStorage.setItem(KEYS.PHASE, phase);
    } catch (e) {
      console.error("Failed to set phase", e);
    }
  },

  getHub: () => {
    try {
      return localStorage.getItem(KEYS.HUB) || null;
    } catch (e) {
      return null;
    }
  },

  setHub: (hub: string) => {
    try {
      localStorage.setItem(KEYS.HUB, hub);
    } catch (e) {
      console.error("Failed to set hub", e);
    }
  },

  get: <T>(key: string, defaultValue: T): T => {
    try {
      const phase = storageService.getPhase();
      const hub = storageService.getHub() || 'mdro';
      
      // Only make data keys hub and phase specific
      const isDataKey = [KEYS.REPORTS, KEYS.FINDINGS, KEYS.AUDITS, KEYS.VISITORS, KEYS.GOLDEN_FILES].includes(key);
      
      let storageKey = key;
      if (isDataKey) {
        if (hub === 'pi') {
          storageKey = `pi_${phase}_${key}`;
        } else {
          // Backward compatibility for MDRO Hub
          storageKey = phase === 'baseline' ? key : `${phase}_${key}`;
        }
      }
      
      const saved = localStorage.getItem(storageKey);
      if (!saved) return defaultValue;
      return JSON.parse(saved) as T;
    } catch (e) {
      return defaultValue;
    }
  },

  set: <T>(key: string, value: T): void => {
    try {
      const phase = storageService.getPhase();
      const hub = storageService.getHub() || 'mdro';
      
      const isDataKey = [KEYS.REPORTS, KEYS.FINDINGS, KEYS.AUDITS, KEYS.VISITORS, KEYS.GOLDEN_FILES].includes(key);
      
      let storageKey = key;
      if (isDataKey) {
        if (hub === 'pi') {
          storageKey = `pi_${phase}_${key}`;
        } else {
          storageKey = phase === 'baseline' ? key : `${phase}_${key}`;
        }
      }
      
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch (e) {
      console.error(`Storage Error: Failed to save ${key}. LocalStorage may be full.`, e);
    }
  },

  // Binary Storage Logic (IndexedDB)
  saveBlob: async (id: string, data: string): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(data, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  getBlob: async (id: string): Promise<string | null> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  },

  deleteBlob: async (id: string): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  getReports: () => storageService.get<ClinicalReport[]>(KEYS.REPORTS, []),
  getFindings: () => storageService.get<ClinicalReport[]>(KEYS.FINDINGS, []),
  getAudits: () => storageService.get<AuditRecord[]>(KEYS.AUDITS, []),
  getVisitors: () => storageService.get<Visitor[]>(KEYS.VISITORS, []),
  getGoldenFiles: () => storageService.get<GoldenFile[]>(KEYS.GOLDEN_FILES, []),
  getPatients: () => storageService.get<PUPatient[]>(KEYS.PATIENTS, []),
  
  getProgress: () => storageService.get<UserProgress>(KEYS.PROGRESS, {
    completedModules: [],
    quizScores: {},
    handWashStreak: 0,
    lastHandWash: '',
    totalHandWashes: 0,
    ppeDonningCount: 0,
    ppeDoffingCount: 0
  }),

  saveReport: async (report: ClinicalReport) => {
    const key = report.isMdroFinding ? KEYS.FINDINGS : KEYS.REPORTS;
    const existing = storageService.get<ClinicalReport[]>(key, []);
    if (existing.find(r => r.id === report.id)) return;
    
    // Move heavy data to IndexedDB
    if (report.fileData) {
      await storageService.saveBlob(report.id, report.fileData);
      report.fileData = "__STORED_IN_IDB__"; 
    }
    
    // Mark as new by default if not specified
    if (report.isNew === undefined) {
      report.isNew = true;
    }
    
    storageService.set(key, [report, ...existing]);
  },

  saveGoldenFile: async (file: GoldenFile) => {
    const existing = storageService.getGoldenFiles();
    if (existing.find(f => f.id === file.id)) return;

    if (file.data) {
      await storageService.saveBlob(file.id, file.data);
      file.data = "__STORED_IN_IDB__";
    }

    storageService.set(KEYS.GOLDEN_FILES, [file, ...existing]);
  },

  // Fix: Added missing saveAudit method for WeeklyAudit.tsx
  saveAudit: async (audit: AuditRecord | any) => {
    const existing = storageService.getAudits();
    audit.isNew = true;
    
    // Handle heavy data (images in ulcers)
    if (audit.ulcers && Array.isArray(audit.ulcers)) {
      for (const ulcer of audit.ulcers) {
        if (ulcer.image && ulcer.image.length > 1000) {
          const imageId = `IMG-${audit.id}-${ulcer.id}`;
          await storageService.saveBlob(imageId, ulcer.image);
          ulcer.image = `__STORED_IN_IDB__:${imageId}`;
        }
      }
    }

    storageService.set(KEYS.AUDITS, [audit, ...existing]);
  },

  // Fix: Added missing saveVisitor method for VisitorRegistry.tsx
  saveVisitor: (visitor: Visitor) => {
    const existing = storageService.getVisitors();
    visitor.isNew = true;
    storageService.set(KEYS.VISITORS, [visitor, ...existing]);
  },

  savePatient: (patient: PUPatient) => {
    const existing = storageService.getPatients();
    const index = existing.findIndex(p => p.medicalNumber === patient.medicalNumber);
    if (index !== -1) {
      const updated = [...existing];
      updated[index] = { ...updated[index], ...patient, isNew: true };
      storageService.set(KEYS.PATIENTS, updated);
    } else {
      patient.isNew = true;
      storageService.set(KEYS.PATIENTS, [patient, ...existing]);
    }
  },

  savePatients: (patients: PUPatient[]) => {
    storageService.set(KEYS.PATIENTS, patients);
  },

  deletePatient: (id: string) => {
    const existing = storageService.getPatients();
    storageService.set(KEYS.PATIENTS, existing.filter(p => p.id !== id));
  },

  getDailyFollowUps: () => storageService.get<AuditRecord[]>(KEYS.FOLLOW_UPS, []),
  
  saveDailyFollowUp: (audit: AuditRecord) => {
    const existing = storageService.getDailyFollowUps();
    storageService.set(KEYS.FOLLOW_UPS, [audit, ...existing]);
  },

  deleteFollowUp: (id: string) => {
    const existing = storageService.getDailyFollowUps();
    storageService.set(KEYS.FOLLOW_UPS, existing.filter(a => a.id !== id));
  },

  // Helper to get full object including binary data
  getReportWithData: async (id: string): Promise<ClinicalReport | null> => {
    const reports = [...storageService.getReports(), ...storageService.getFindings()];
    const report = reports.find(r => r.id === id);
    if (!report) return null;
    
    if (report.fileData === "__STORED_IN_IDB__") {
      const data = await storageService.getBlob(id);
      return { ...report, fileData: data || undefined };
    }
    return report;
  },

  getGoldenFileWithData: async (id: string): Promise<GoldenFile | null> => {
    const files = storageService.getGoldenFiles();
    const file = files.find(f => f.id === id);
    if (!file) return null;

    if (file.data === "__STORED_IN_IDB__") {
      const data = await storageService.getBlob(id);
      return { ...file, data: data || "" };
    }
    return file;
  },

  updateProgress: (updater: (prev: UserProgress) => UserProgress) => {
    const current = storageService.getProgress();
    const updated = updater(current);
    storageService.set(KEYS.PROGRESS, updated);
  },

  deleteReport: async (id: string) => {
    const reports = storageService.getReports();
    const findings = storageService.getFindings();
    const audits = storageService.getAudits();
    const visitors = storageService.getVisitors();
    
    if (reports.find(r => r.id === id)) {
      storageService.set(KEYS.REPORTS, reports.filter(r => r.id !== id));
    }
    if (findings.find(r => r.id === id)) {
      storageService.set(KEYS.FINDINGS, findings.filter(r => r.id !== id));
    }
    if (audits.find(a => a.id === id)) {
      storageService.set(KEYS.AUDITS, audits.filter(a => a.id !== id));
    }
    if (visitors.find(v => v.id === id)) {
      storageService.set(KEYS.VISITORS, visitors.filter(v => v.id !== id));
    }
    
    await storageService.deleteBlob(id);
  },

  updateReport: async (report: ClinicalReport) => {
    const key = report.isMdroFinding ? KEYS.FINDINGS : KEYS.REPORTS;
    const existing = storageService.get<ClinicalReport[]>(key, []);
    const index = existing.findIndex(r => r.id === report.id);
    if (index === -1) return;
    
    if (report.fileData && report.fileData !== "__STORED_IN_IDB__") {
      await storageService.saveBlob(report.id, report.fileData);
      report.fileData = "__STORED_IN_IDB__";
    }
    
    const updated = [...existing];
    updated[index] = report;
    storageService.set(key, updated);
  },

  updateAudit: (audit: AuditRecord) => {
    const existing = storageService.getAudits();
    const index = existing.findIndex(a => a.id === audit.id);
    if (index === -1) return;
    
    const updated = [...existing];
    updated[index] = audit;
    storageService.set(KEYS.AUDITS, updated);
  },

  deleteAudit: (id: string) => {
    const existing = storageService.getAudits();
    storageService.set(KEYS.AUDITS, existing.filter(a => a.id !== id));
  },

  deleteVisitor: (id: string) => {
    const existing = storageService.getVisitors();
    storageService.set(KEYS.VISITORS, existing.filter(v => v.id !== id));
  },

  deleteGoldenFile: async (id: string) => {
    const existing = storageService.getGoldenFiles();
    storageService.set(KEYS.GOLDEN_FILES, existing.filter(f => f.id !== id));
    await storageService.deleteBlob(id);
  },

  markAsRead: (id: string) => {
    const reports = storageService.getReports();
    const findings = storageService.getFindings();
    const audits = storageService.getAudits();
    const visitors = storageService.getVisitors();
    
    const rIndex = reports.findIndex(r => r.id === id);
    if (rIndex !== -1) {
      reports[rIndex].isNew = false;
      storageService.set(KEYS.REPORTS, reports);
      return;
    }

    const fIndex = findings.findIndex(r => r.id === id);
    if (fIndex !== -1) {
      findings[fIndex].isNew = false;
      storageService.set(KEYS.FINDINGS, findings);
      return;
    }

    const aIndex = audits.findIndex(a => a.id === id);
    if (aIndex !== -1) {
      audits[aIndex].isNew = false;
      storageService.set(KEYS.AUDITS, audits);
      return;
    }

    const vIndex = visitors.findIndex(v => v.id === id);
    if (vIndex !== -1) {
      visitors[vIndex].isNew = false;
      storageService.set(KEYS.VISITORS, visitors);
    }
  },

  markAllAsRead: () => {
    const reports = storageService.getReports().map(r => ({ ...r, isNew: false }));
    const findings = storageService.getFindings().map(r => ({ ...r, isNew: false }));
    const audits = storageService.getAudits().map(a => ({ ...a, isNew: false }));
    const visitors = storageService.getVisitors().map(v => ({ ...v, isNew: false }));
    storageService.set(KEYS.REPORTS, reports);
    storageService.set(KEYS.FINDINGS, findings);
    storageService.set(KEYS.AUDITS, audits);
    storageService.set(KEYS.VISITORS, visitors);
  },

  clearAllData: async () => {
    Object.values(KEYS).forEach(key => localStorage.removeItem(key));
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
  },

  exportAllData: async () => {
    // Note: Exporting all data might still hit memory limits for very large archives
    const reports = [...storageService.getReports(), ...storageService.getFindings()];
    const fullReports = await Promise.all(reports.map(async r => {
      if (r.fileData === "__STORED_IN_IDB__") {
        const data = await storageService.getBlob(r.id);
        return { ...r, fileData: data || undefined };
      }
      return r;
    }));

    const goldFiles = storageService.getGoldenFiles();
    const fullGoldFiles = await Promise.all(goldFiles.map(async f => {
      if (f.data === "__STORED_IN_IDB__") {
        const data = await storageService.getBlob(f.id);
        return { ...f, data: data || "" };
      }
      return f;
    }));

    const data = {
      reports: fullReports,
      audits: storageService.getAudits(),
      visitors: storageService.getVisitors(),
      goldenFiles: fullGoldFiles,
      progress: storageService.getProgress(),
      exportDate: new Date().toISOString(),
      app: 'MDRO_LTC_CONTROL_HUB'
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MDRO_HUB_MASTER_BACKUP_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  migrate: () => {
    const oldKeys = ['mdro_reports', 'mdro_audits', 'mdro_visitors', 'mdro_user_progress'];
    oldKeys.forEach(ok => {
      const oldData = localStorage.getItem(ok);
      if (oldData) {
        const newKey = ok + '_v2';
        if (!localStorage.getItem(newKey)) {
          localStorage.setItem(newKey, oldData);
        }
      }
    });

    // Migrate MDRO findings from REPORTS to FINDINGS if needed
    const reports = storageService.getReports();
    const findings = storageService.getFindings();
    const mdroInReports = reports.filter(r => r.isMdroFinding);
    
    if (mdroInReports.length > 0) {
      const remainingReports = reports.filter(r => !r.isMdroFinding);
      const newFindings = [...mdroInReports, ...findings];
      
      // Deduplicate by ID
      const dedupeMap = new Map();
      newFindings.forEach(f => dedupeMap.set(f.id, f));
      
      storageService.set(KEYS.REPORTS, remainingReports);
      storageService.set(KEYS.FINDINGS, Array.from(dedupeMap.values()));
    }
  }
};