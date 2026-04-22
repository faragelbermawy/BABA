import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LineChart, Line } from 'recharts';
import { FileText, Calendar, Share2, Activity, Trash2, Loader2, TrendingUp, Download, FileDown, Edit } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { storageService } from '../services/storageService';
import { deleteFromCloud, db, getPhasePath } from '../services/firebase';
import { ref, onValue } from 'firebase/database';

const HandHygieneResults: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [isDesigner, setIsDesigner] = useState(true);

  useEffect(() => {
    const hhRef = ref(db, getPhasePath('audits/hand-hygiene'));
    const unsubscribe = onValue(hhRef, (snapshot) => {
      const val = snapshot.val();
      const cloudList = val ? Object.keys(val).map(key => ({ id: key, ...val[key] })) : [];
      
      const localAll = storageService.getReports();
      const localHh = localAll.filter(r => r.auditType === 'hand-hygiene');
      
      const dedupeMap = new Map();
      localHh.forEach(r => dedupeMap.set(r.id, r));
      cloudList.forEach(r => dedupeMap.set(r.id, r));
      
      const final = Array.from(dedupeMap.values());
      setReports(final.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()));
    });
    
    return () => unsubscribe();
  }, []);

  const momentLabels = [
    'Before Patient',
    'Before Aseptic',
    'After Fluid',
    'After Patient',
    'After Surround'
  ];

  // حساب متوسط الأداء الكلي لكل لحظة عبر جميع التقارير
  const aggregateData = [
    { name: 'M1', rate: reports.reduce((acc, r) => acc + (r.stats?.[0]?.rate || 0), 0) / (reports.length || 1) },
    { name: 'M2', rate: reports.reduce((acc, r) => acc + (r.stats?.[1]?.rate || 0), 0) / (reports.length || 1) },
    { name: 'M3', rate: reports.reduce((acc, r) => acc + (r.stats?.[2]?.rate || 0), 0) / (reports.length || 1) },
    { name: 'M4', rate: reports.reduce((acc, r) => acc + (r.stats?.[3]?.rate || 0), 0) / (reports.length || 1) },
    { name: 'M5', rate: reports.reduce((acc, r) => acc + (r.stats?.[4]?.rate || 0), 0) / (reports.length || 1) },
  ];

  const downloadPDF = async (report: any) => {
    setExportingId(report.id);
    try {
      const doc = new jsPDF();

      // عنوان التقرير
      doc.setFontSize(20);
      doc.setTextColor(16, 185, 129); // اللون الزمردي
      doc.text("HAND HYGIENE COMPLIANCE REPORT", 105, 20, { align: "center" });

      // تفاصيل التقرير
      doc.setFontSize(12);
      doc.setTextColor(100);
      doc.text(`Report ID: ${report.id}`, 20, 40);
      doc.text(`Date: ${report.date}`, 20, 50);
      doc.text(`Overall Compliance: ${report.overall}%`, 20, 60);

      // جدول اللحظات الخمس (5 Moments)
      autoTable(doc, {
        startY: 70,
        head: [['Moment', 'Description', 'Compliance Rate']],
        body: [
          ['Moment 1', 'Before touching a patient', `${report.stats?.[0]?.rate || 0}%`],
          ['Moment 2', 'Before clean/aseptic procedures', `${report.stats?.[1]?.rate || 0}%`],
          ['Moment 3', 'After body fluid exposure risk', `${report.stats?.[2]?.rate || 0}%`],
          ['Moment 4', 'After touching a patient', `${report.stats?.[3]?.rate || 0}%`],
          ['Moment 5', 'After touching patient surroundings', `${report.stats?.[4]?.rate || 0}%`],
        ],
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129] }
      });

      // حفظ الملف
      doc.save(`Hand_Hygiene_Report_${report.id}.pdf`);
    } catch (error) {
      console.error('PDF Export failed:', error);
      alert('Failed to export PDF. Please try again.');
    } finally {
      setExportingId(null);
    }
  };

  const exportToExcel = () => {
    if (reports.length === 0) {
      alert("No data to export.");
      return;
    }

    // Format data for Excel
    const data = reports.map(r => ({
      'ID': r.id,
      'Date': r.date,
      'Time': r.time,
      'Overall Compliance %': r.overall,
      'Moment 1 %': r.stats?.[0]?.rate || 0,
      'Moment 2 %': r.stats?.[1]?.rate || 0,
      'Moment 3 %': r.stats?.[2]?.rate || 0,
      'Moment 4 %': r.stats?.[3]?.rate || 0,
      'Moment 5 %': r.stats?.[4]?.rate || 0
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Hand Hygiene Audits");

    // Fix column widths
    const wscols = [
      {wch: 25}, // ID
      {wch: 15}, // Date
      {wch: 15}, // Time
      {wch: 20}, // Overall
      {wch: 15}, // M1
      {wch: 15}, // M2
      {wch: 15}, // M3
      {wch: 15}, // M4
      {wch: 15}  // M5
    ];
    worksheet['!cols'] = wscols;

    XLSX.writeFile(workbook, `Hand_Hygiene_Audits_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const deleteReport = async (reportId: string) => {
    if (window.confirm("Are you sure you want to delete this report?")) {
      await deleteFromCloud('audits/hand-hygiene', reportId);
      await storageService.deleteReport(reportId);
      const updatedReports = reports.filter(r => r.id !== reportId);
      setReports(updatedReports);
      alert("Report deleted successfully.");
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white p-6 pb-24 rounded-[2.5rem] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8 bg-white/5 p-4 rounded-3xl border border-white/10">
        <FileText className="text-emerald-400" />
        <h1 className="text-xl font-bold uppercase tracking-tight">Compliance Dashboard</h1>
      </div>

      {/* 1. Global Performance Trend */}
      {reports.length > 0 && (
        <div className="bg-[#161d31] rounded-[2.5rem] p-6 border border-white/5 mb-10 shadow-2xl">
          <h2 className="text-xl font-black mb-6 flex items-center gap-2">
            <TrendingUp className="text-emerald-400" /> GLOBAL COMPLIANCE TREND
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={aggregateData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <YAxis domain={[0, 100]} hide />
                <Tooltip 
                  contentStyle={{backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', fontSize: '12px'}}
                  itemStyle={{color: '#10b981'}}
                />
                <Line 
                  type="monotone" 
                  dataKey="rate" 
                  stroke="#10b981" 
                  strokeWidth={4} 
                  dot={{r: 6, fill: '#10b981', strokeWidth: 2, stroke: '#161d31'}} 
                  activeDot={{r: 8, strokeWidth: 0}}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-gray-500 mt-4 text-center uppercase font-bold tracking-widest">
            Average performance across all {reports.length} audits
          </p>
        </div>
      )}

      {/* 2. Individual Audit Archive */}
      <div className="flex items-center justify-between mb-6 px-2">
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest">Individual Audit Archive</h2>
        <span className="bg-emerald-500/10 text-emerald-400 text-[10px] px-3 py-1 rounded-full font-bold">
          {reports.length} TOTAL
        </span>
      </div>

      <div className="space-y-8">
        {reports.length === 0 ? (
          <div className="bg-[#161d31] rounded-[2rem] p-10 border border-white/5 text-center">
            <p className="text-gray-500 italic">No reports found. Complete an audit first.</p>
          </div>
        ) : (
          reports.map((rep) => {
            const chartData = (rep.stats || []).map((s: any, i: number) => ({
              name: `M${i + 1}`,
              full: momentLabels[i],
              rate: s.rate
            }));

            return (
              <div 
                key={rep.id} 
                id={rep.id}
                className="bg-white dark:bg-slate-900 p-6 rounded-[40px] shadow-sm transition-all hover:shadow-md group relative"
              >
                {/* المربع الصغير بتاع الأيقونة */}
                <div className="bg-emerald-500/10 dark:bg-emerald-500/20 w-12 h-12 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
                  <Activity className="w-6 h-6" />
                </div>

                <div className="absolute top-6 right-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                  <button 
                    onClick={() => window.location.href = `/docs?type=hand-hygiene&editId=${rep.id}`}
                    className="p-2 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all"
                    title="Edit Report"
                  >
                    <Edit size={16} />
                  </button>
                  <button 
                    onClick={() => deleteReport(rep.id)}
                    className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-all"
                    title="Delete Report"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-slate-900 dark:text-white font-bold uppercase tracking-tight text-lg">
                      Summary Report
                    </h3>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">
                      {rep.date} | {rep.time} | {rep.id}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase block mb-1">Compliance</span>
                    <p className={`text-xl font-bold ${rep.overall >= 80 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`}>
                      {rep.overall}%
                    </p>
                  </div>
                </div>

                {/* Individual Chart Section */}
                <div className="h-40 w-full mb-6 bg-slate-50 dark:bg-slate-950 rounded-2xl p-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#00000005" vertical={false} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                      <YAxis hide domain={[0, 100]} />
                      <Tooltip 
                        cursor={{fill: '#00000005'}}
                        contentStyle={{backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', fontSize: '10px'}}
                      />
                      <Bar dataKey="rate" radius={[4, 4, 4, 4]} barSize={20}>
                        {chartData.map((entry: any, index: number) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.rate >= 80 ? '#10b981' : entry.rate > 0 ? '#f59e0b' : '#ef4444'} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Actions */}
                <button 
                  onClick={() => downloadPDF(rep)}
                  disabled={exportingId === rep.id}
                  className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold text-[10px] uppercase flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                >
                  {exportingId === rep.id ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Download size={16} />
                  )}
                  {exportingId === rep.id ? 'GENERATING PDF...' : 'DOWNLOAD PDF REPORT'}
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Export All Button */}
      {reports.length > 0 && (
        <div className="mt-12 pt-10 border-t border-white/5 flex justify-center">
           <button 
             onClick={exportToExcel}
             className="bg-emerald-600 hover:bg-emerald-500 text-white px-12 py-6 rounded-[2.5rem] font-black text-sm uppercase tracking-widest flex items-center gap-4 shadow-2xl shadow-emerald-900/20 active:scale-95 transition-all cursor-pointer group"
           >
              <FileDown className="w-6 h-6 group-hover:bounce" />
              Export All Audits to Excel
           </button>
        </div>
      )}
    </div>
  );
};

export default HandHygieneResults;
