import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Home,
  BookOpen, 
  MessageSquare, 
  ClipboardList,
  Trees,
  CheckCircle,
  ShieldCheck,
  ClipboardCheck,
  Lock,
  Unlock,
  ShieldAlert,
  Moon,
  Sun,
  Maximize,
  Minimize,
  CloudSync,
  FileText,
  Plus,
  Share2,
  Dna,
  UserPlus,
  GripHorizontal,
  Waves,
  BellRing,
  LayoutGrid,
  Edit2,
  Search,
  Menu,
  X,
  ArrowLeft,
  Star,
  GraduationCap,
  BarChart3
} from 'lucide-react';

import { storageService } from '../services/storageService';
import PhaseController from './PhaseController';
import { 
  ArrowLeftRight,
  Stethoscope,
  TrendingUp,
  Award,
  Activity
} from 'lucide-react';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const mainContentRef = useRef<HTMLElement>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDesigner, setIsDesigner] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toast, setToast] = useState<{ message: string; show: boolean }>({ message: '', show: false });
  const [showFABMenu, setShowFABMenu] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  const fabItems = storageService.getHub() === 'pi' ? [
    { icon: BellRing, label: 'Daily Watch', path: '/pi/followup', color: 'bg-emerald-600' },
    { icon: CloudSync, label: 'Sync Hub', path: '/sync', color: 'bg-amber-600' }
  ] : [
    { icon: ClipboardCheck, label: 'New Audit', path: '/audit', color: 'bg-blue-600' },
    { icon: UserPlus, label: 'Log Visitor', path: '/registry', color: 'bg-indigo-600' },
    { icon: Dna, label: 'New Finding', path: '/mdro-archive', color: 'bg-red-600' },
    { icon: CloudSync, label: 'Sync Hub', path: '/sync', color: 'bg-amber-600' }
  ];

  // Dragging logic for mobile dock
  const [dockY, setDockY] = useState(24); // default bottom offset
  const isDragging = useRef(false);
  const startY = useRef(0);
  const startDockY = useRef(0);

  const ADMIN_PIN = "55131";
  const DESIGNER_PIN = "2231994";

  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [location.pathname]);

  useEffect(() => {
    const adminStatus = sessionStorage.getItem('is_admin_active') === 'true';
    setIsAdmin(adminStatus);
    const designerStatus = sessionStorage.getItem('is_designer_active') === 'true';
    setIsDesigner(designerStatus);
    
    const savedTheme = localStorage.getItem('mdro_theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }

    const handleFullScreenChange = () => {
      const doc = document as any;
      setIsFullscreen(!!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullScreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullScreenChange);
    document.addEventListener('mozfullscreenchange', handleFullScreenChange);
    document.addEventListener('MSFullscreenChange', handleFullScreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullScreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullScreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullScreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullScreenChange);
    };
  }, []);

  const [newReportsCount, setNewReportsCount] = useState(0);

  useEffect(() => {
    const updateCount = () => {
      const reports = storageService.getReports();
      const findings = storageService.getFindings();
      const audits = storageService.getAudits();
      const visitors = storageService.getVisitors();
      
      const count = [
        ...reports, 
        ...findings, 
        ...audits, 
        ...visitors
      ].filter(r => r.isNew).length;
      
      setNewReportsCount(count);
    };

    updateCount();
    const interval = setInterval(updateCount, 5000); // Update every 5s
    return () => clearInterval(interval);
  }, [location.pathname]);

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('mdro_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('mdro_theme', 'light');
    }
  };

  const toggleFullScreen = () => {
    const doc = document.documentElement as any;
    const docExit = document as any;

    if (!docExit.fullscreenElement && !docExit.webkitFullscreenElement && !docExit.mozFullScreenElement && !docExit.msFullscreenElement) {
      const request = doc.requestFullscreen || doc.webkitRequestFullscreen || doc.mozRequestFullScreen || doc.msRequestFullscreen;
      if (request) {
        request.call(doc).catch((err: any) => {
          showToast(`Fullscreen error: ${err.message}`);
        });
      } else {
        showToast("Fullscreen is only supported in Standalone (Add to Home Screen) on iOS.");
      }
    } else {
      const exit = docExit.exitFullscreen || docExit.webkitExitFullscreen || docExit.mozCancelFullScreen || docExit.msExitFullscreen;
      if (exit) {
        exit.call(docExit);
      }
    }
  };

  const navItems = storageService.getHub() === 'pi' ? [
    { path: '/', icon: Home, label: 'PI HOME', color: 'blue' },
    { path: '/pi/pressure-ulcer', icon: Stethoscope, label: 'PRESSURE ULCER', color: 'rose' },
    { path: '/pi/indicators', icon: TrendingUp, label: 'INDICATORS', color: 'emerald' },
    { path: '/docs', icon: FileText, label: 'PI VAULT', color: 'blue' },
    { path: '/learning', icon: BookOpen, label: 'LEARN', color: 'blue' },
    { path: '/assistant', icon: MessageSquare, label: 'ASSISTANT', color: 'purple' },
  ] : [
    { path: '/', icon: Home, label: 'HOME', color: 'slate' },
    { path: '/learning', icon: BookOpen, label: 'LEARN', color: 'blue' },
    { path: '/assistant', icon: MessageSquare, label: 'ASSISTANT', color: 'purple' },
    { path: '/audit', icon: ClipboardCheck, label: 'AUDIT', color: 'emerald' },
    { path: '/registry', icon: ClipboardList, label: 'REGISTRY', color: 'indigo' },
    { path: '/docs', icon: FileText, label: 'VAULT', color: 'rose' },
    { path: '/sync', icon: CloudSync, label: 'SYNC', color: 'amber' },
    { path: '/golden-files', icon: Star, label: 'GOLDEN FILES', color: 'yellow' },
    { path: '/hand-hygiene', icon: Waves, label: 'HAND HYGIENE', color: 'cyan', glow: 'shadow-[0_0_15px_rgba(34,211,238,0.3)]' },
    { path: '/hand-hygiene-results', icon: FileText, label: 'RESULTS', color: 'emerald', glow: 'shadow-[0_0_10px_rgba(52,211,153,0.2)]' },
    { path: '/audit-stats', icon: BarChart3, label: 'STATISTICS', color: 'purple' },
  ];

  const handleSwitchHub = () => {
    storageService.setHub('');
    window.location.reload(); // Reload to trigger HubSelector in App.tsx
  };

  const getColorClasses = (color: string, isActive: boolean) => {
    if (!isActive) return 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800';
    const mappings: Record<string, string> = {
      slate: 'bg-slate-900 text-white md:bg-slate-900/10 md:text-slate-900 dark:md:text-slate-300',
      blue: 'bg-blue-800 text-white md:bg-blue-800/10 md:text-blue-800 dark:md:text-blue-400',
      purple: 'bg-purple-800 text-white md:bg-purple-800/10 md:text-purple-800 dark:md:text-purple-400',
      emerald: 'bg-emerald-800 text-white md:bg-emerald-800/10 md:text-emerald-800 dark:md:text-emerald-400',
      indigo: 'bg-indigo-800 text-white md:bg-indigo-800/10 md:text-indigo-800 dark:md:text-indigo-400',
      rose: 'bg-rose-800 text-white md:bg-rose-800/10 md:text-rose-800 dark:md:text-rose-400',
      amber: 'bg-amber-800 text-white md:bg-amber-800/10 md:text-amber-800 dark:md:text-amber-400',
      cyan: 'bg-cyan-600 text-white md:bg-cyan-600/10 md:text-cyan-600 dark:md:text-cyan-400',
    };
    return mappings[color] || 'bg-slate-800 text-white';
  };

  const handleAdminAuth = () => {
    if (pinInput === DESIGNER_PIN) {
      setIsAdmin(true);
      setIsDesigner(true);
      sessionStorage.setItem('is_admin_active', 'true');
      sessionStorage.setItem('is_designer_active', 'true');
      setShowPinModal(false);
      setPinInput('');
      showToast('Designer Authorized');
    } else if (pinInput === ADMIN_PIN) {
      setIsAdmin(true);
      setIsDesigner(false);
      sessionStorage.setItem('is_admin_active', 'true');
      sessionStorage.removeItem('is_designer_active');
      setShowPinModal(false);
      setPinInput('');
      showToast('Admin Authorized');
    } else {
      showToast('Invalid PIN');
      setPinInput('');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'ARH-LTC Clinical Intelligence',
          text: 'Check out the ARH-LTC Clinical Intelligence Hub',
          url: window.location.href,
        });
      } catch (err) {
        // User cancelled or share failed
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast('Link copied to clipboard');
      } catch (err) {
        showToast('Failed to copy link');
      }
    }
  };

  const showToast = (message: string) => {
    setToast({ message, show: true });
    setTimeout(() => setToast({ message: '', show: false }), 3000);
  };

  // Touch Handlers for movable dock
  const onTouchStart = (e: React.TouchEvent) => {
    isDragging.current = true;
    startY.current = e.touches[0].clientY;
    startDockY.current = dockY;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current) return;
    const deltaY = startY.current - e.touches[0].clientY;
    // Limit range within screen safely
    const newY = Math.max(16, Math.min(window.innerHeight - 150, startDockY.current + deltaY));
    setDockY(newY);
  };

  const onTouchEnd = () => {
    isDragging.current = false;
  };

  return (
    <div className={`h-[100dvh] w-full flex flex-col overflow-hidden ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Sidebar Overlay */}
      {showSidebar && (
        <div 
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[1000] animate-in fade-in duration-300"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Sidebar Content */}
      <aside 
        className={`fixed top-0 left-0 bottom-0 w-72 z-[1001] transition-transform duration-500 ease-out border-r ${isDarkMode ? 'bg-slate-900 border-white/5' : 'bg-white border-slate-200'} ${showSidebar ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex flex-col h-full">
          <div className="h-20 px-6 flex items-center justify-between border-b border-slate-200 dark:border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-700 rounded-lg flex items-center justify-center">
                <Trees className="w-5 h-5 text-white" />
              </div>
              <span className="font-black text-sm tracking-tighter uppercase">
                {storageService.getHub() === 'pi' ? 'ARH-LTC PI - HUB' : 'ARH-LTC Hub'}
              </span>
            </div>
            <button 
              onClick={() => setShowSidebar(false)}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-1">
            {navItems.map((item, idx) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={idx}
                  to={item.path}
                  onClick={() => setShowSidebar(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${isActive ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                >
                  <item.icon className={`w-5 h-5 ${isActive ? 'text-white' : 'group-hover:text-emerald-500'}`} />
                  <span className="text-[11px] font-black uppercase tracking-widest">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="p-6 border-t border-slate-200 dark:border-white/5 space-y-3">
            <button 
              onClick={handleSwitchHub}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-blue-500/10 text-blue-500 transition-all hover:bg-blue-500/20"
            >
              <ArrowLeftRight className="w-5 h-5" />
              <span className="text-[11px] font-black uppercase tracking-widest">Switch Hub</span>
            </button>
            <button 
              onClick={() => { setShowPinModal(true); setShowSidebar(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isAdmin ? 'bg-amber-500/10 text-amber-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}
            >
              <Lock className="w-5 h-5" />
              <span className="text-[11px] font-black uppercase tracking-widest">Admin Access</span>
            </button>
          </div>
        </div>
      </aside>

      {toast.show && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[1000] animate-in slide-in-from-top-4">
          <div className="bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <span className="text-xs font-bold uppercase tracking-widest">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Header - Almoosa Style */}
      <header 
        className={`fixed top-0 left-0 right-0 z-[500] h-20 px-6 flex items-center justify-between border-b backdrop-blur-xl ${isDarkMode ? 'bg-slate-950/80 border-white/5' : 'bg-white/80 border-slate-200'}`}
      >
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowSidebar(true)}
            className="p-2.5 bg-slate-900 text-white rounded-xl shadow-lg active:scale-90 transition-all mr-2"
          >
            <Menu className="w-5 h-5" />
          </button>

          {location.pathname !== '/' && (
            <button 
              onClick={() => navigate(-1)}
              className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl shadow-md active:scale-90 transition-all mr-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          
          <button 
            onClick={() => showToast('No new notifications')}
            className="p-2.5 bg-amber-500 rounded-full text-white shadow-lg shadow-amber-500/20 active:scale-90 transition-all"
          >
            <BellRing className="w-5 h-5" />
          </button>
          
          {isDesigner && (
            <button 
              onClick={toggleTheme}
              className={`p-2.5 rounded-full shadow-lg active:scale-90 transition-all ${isDarkMode ? 'bg-indigo-600 text-white shadow-indigo-600/20' : 'bg-slate-100 text-slate-600 shadow-slate-200'}`}
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          )}

          <button 
            onClick={toggleFullScreen}
            className={`p-2.5 rounded-full shadow-lg active:scale-90 transition-all ${isFullscreen ? 'bg-rose-600 text-white shadow-rose-600/20' : 'bg-slate-100 text-slate-600 shadow-slate-200'}`}
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>

          <button 
            onClick={handleShare}
            className="p-2.5 bg-emerald-600 rounded-full text-white shadow-lg shadow-emerald-600/20 active:scale-90 transition-all"
          >
            <Share2 className="w-5 h-5" />
          </button>
          
          <div className="hidden md:block ml-4">
            <PhaseController />
          </div>
        </div>

        <Link to="/" className="flex items-center gap-3 group">
          <div className="flex flex-col items-end">
               <h1 className="text-lg font-black tracking-tighter uppercase text-slate-800 dark:text-white leading-none">
                 {storageService.getHub() === 'pi' ? 'ARH PI - HUB' : 'ARH-LTC'}
               </h1>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              {storageService.getHub() === 'pi' ? 'Quality Intelligence' : 'Clinical Intelligence'}
            </span>
          </div>
          <div className="w-10 h-10 bg-emerald-700 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-900/20 group-hover:scale-105 transition-transform">
            <Trees className="w-6 h-6 text-white" />
          </div>
        </Link>
      </header>

      {/* Main content scroll area */}
      <main 
        ref={mainContentRef} 
        className="flex-1 mt-20 overflow-y-auto overflow-x-hidden pb-32"
      >
        <div className="max-w-7xl mx-auto p-4 md:p-6">
          {children}
        </div>
        
        <footer className="py-24 text-center border-t border-slate-200 dark:border-white/5 opacity-40">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] mb-1 text-emerald-500">DESIGNED BY FARAG ELBERMAWY LTC</p>
          <p className="text-[8px] font-bold uppercase tracking-widest mb-4">ARH-LTC Clinical Intelligence Hub</p>
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
            Version: 1.2.1 — Build: 2026-03-23
          </div>
        </footer>
      </main>

      {/* Bottom Navigation - Almoosa Style (Floating Dark Bar) */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[92%] max-w-md z-[600]">
        <div className="bg-slate-900 rounded-[2.5rem] p-2 flex items-center justify-between shadow-2xl border border-white/10 relative">
          
          {/* Left Icons */}
          <div className="flex flex-1 justify-around items-center px-1">
            <Link to="/" className={`flex flex-col items-center gap-1 ${location.pathname === '/' ? 'text-emerald-500' : 'text-slate-400'}`}>
              <Home className="w-5 h-5" />
              <span className="text-[7px] font-bold uppercase">Home</span>
            </Link>
            <Link to="/docs" className={`relative flex flex-col items-center gap-1 ${location.pathname === '/docs' ? 'text-emerald-500' : 'text-slate-400'}`}>
              <LayoutGrid className="w-5 h-5" />
              <span className="text-[7px] font-bold uppercase">Vault</span>
              {newReportsCount > 0 && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white text-[8px] font-black rounded-full flex items-center justify-center animate-bounce shadow-lg shadow-amber-500/40">
                  {newReportsCount}
                </div>
              )}
            </Link>
            <Link to="/learning" className={`flex flex-col items-center gap-1 ${location.pathname === '/learning' ? 'text-emerald-500' : 'text-slate-400'}`}>
              <BookOpen className="w-5 h-5" />
              <span className="text-[7px] font-bold uppercase">Learning</span>
            </Link>
          </div>

          {/* Central FAB */}
          <div className="relative -top-8 px-2">
            <button 
              onClick={() => navigate(storageService.getHub() === 'pi' ? '/pi/pressure-ulcer' : '/audit')}
              className={`w-16 h-16 ${storageService.getHub() === 'pi' ? 'bg-blue-600 shadow-blue-900/40' : 'bg-emerald-600 shadow-emerald-900/40'} rounded-2xl flex flex-col items-center justify-center text-white shadow-xl border-4 border-slate-900 active:scale-95 transition-all`}
            >
              {storageService.getHub() === 'pi' ? <Activity className="w-6 h-6 mb-1" /> : <Edit2 className="w-6 h-6 mb-1" />}
              <span className="text-[7px] font-black uppercase whitespace-nowrap">{storageService.getHub() === 'pi' ? 'New Audit' : 'Add Case'}</span>
            </button>
          </div>

          {/* Right Icons */}
          <div className="flex flex-1 justify-around items-center px-2">
            <Link to="/assistant" className={`flex flex-col items-center gap-1 ${location.pathname === '/assistant' ? 'text-emerald-500' : 'text-slate-400'}`}>
              <Search className="w-6 h-6" />
              <span className="text-[8px] font-bold uppercase">Assistant</span>
            </Link>
            <button 
              onClick={() => setShowPinModal(true)}
              className={`flex flex-col items-center gap-1 ${isAdmin ? 'text-emerald-500' : 'text-slate-400'}`}
            >
              <Lock className="w-6 h-6" />
              <span className="text-[8px] font-bold uppercase">Admin</span>
            </button>
          </div>

        </div>
      </nav>

      <a 
        href="https://wa.me/966508855131" 
        target="_blank" 
        rel="noreferrer"
        className="fixed bottom-28 left-6 z-[550] w-14 h-14 bg-emerald-500 rounded-full flex items-center justify-center text-white shadow-xl shadow-emerald-500/20 active:scale-90 transition-all"
      >
        <MessageSquare className="w-7 h-7" />
      </a>

      {/* Floating Action Button */}
      {showFABMenu && (
        <div 
          className="fixed inset-0 bg-slate-950/20 backdrop-blur-[1px] z-[550] animate-in fade-in duration-300" 
          onClick={() => setShowFABMenu(false)}
        />
      )}
      
      <div 
        style={{ bottom: `calc(130px + env(safe-area-inset-bottom))` }}
        className="fixed right-6 md:bottom-10 md:right-10 z-[600] flex flex-col items-end gap-3"
      >
        {showFABMenu && (
          <div className="flex flex-col items-end gap-2 mb-1 animate-in slide-in-from-bottom-5 fade-in duration-200">
            {fabItems.map((item, i) => (
              <button
                key={i}
                onClick={() => { navigate(item.path); setShowFABMenu(false); }}
                className="flex items-center gap-3 group"
              >
                <div className="hidden group-hover:block bg-slate-900 text-white text-[9px] font-black uppercase tracking-widest px-4 py-2 rounded-xl shadow-xl whitespace-nowrap">
                  {item.label}
                </div>
                <div className={`${item.color} w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-xl transition-all hover:scale-105 active:scale-95`}>
                  <item.icon className="w-6 h-6" />
                </div>
              </button>
            ))}
          </div>
        )}
        <button
          onClick={() => setShowFABMenu(!showFABMenu)}
          className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center text-white shadow-xl transition-all duration-300 active:scale-90 ${showFABMenu ? 'bg-slate-900 rotate-45' : 'bg-emerald-600 shadow-emerald-600/20'}`}
        >
          <Plus className={`w-8 h-8 transition-transform duration-300`} />
        </button>
      </div>

      {showPinModal && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-sm">
           <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 w-full max-w-sm text-center space-y-6">
              <ShieldAlert className="w-12 h-12 mx-auto text-red-500" />
              <h3 className="text-xl font-black uppercase tracking-tight">Authorization Required</h3>
              <input type="password" value={pinInput} onChange={e => setPinInput(e.target.value)} placeholder="•••••" className="w-full text-center text-3xl font-black bg-slate-100 dark:bg-slate-800 rounded-xl py-4 outline-none" />
              <button onClick={handleAdminAuth} className="w-full bg-emerald-600 text-white py-4 rounded-xl font-black uppercase text-xs tracking-widest">Unlock Node</button>
              <button onClick={() => setShowPinModal(false)} className="text-slate-400 text-[10px] font-bold uppercase underline">Cancel</button>
           </div>
        </div>
      )}
    </div>
  );
};

export default Layout;