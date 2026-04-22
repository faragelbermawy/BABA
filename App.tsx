
import React, { useEffect, useState } from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import LearningModule from './components/LearningModule';
import Quiz from './components/Quiz';
import AIAssistant from './components/AIAssistant';
import Reminders from './components/Reminders';
import VisitorRegistry from './components/VisitorRegistry';
import WeeklyAudit from './components/WeeklyAudit';
import LearningCurriculum from './components/LearningCurriculum';
import DocsManager from './components/DocsManager';
import MdroArchive from './components/MdroArchive';
import SyncHub from './components/SyncHub';
import GoldenFiles from './components/GoldenFiles';
import SplashScreen from './components/SplashScreen';
import VisitorPdfViewer from './components/VisitorPdfViewer';
import HandHygieneAudit from './components/HandHygieneAudit';
import HandHygieneResults from './components/HandHygieneResults';
import AuditStatistics from './components/AuditStatistics';
import AppLock from './components/AppLock';
import PiLock from './components/PiLock';
import HubSelector from './components/HubSelector';
import PiDashboard from './components/PiDashboard';
import PiReports from './components/PiReports';
import PressureUlcerAudit from './components/PressureUlcerAudit';
import PressureUlcerRegistry from './components/PressureUlcerRegistry';
import PressureUlcerFollowUp from './components/PressureUlcerFollowUp';
import { storageService } from './services/storageService';

const AppContent: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [currentHub, setCurrentHub] = useState<'mdro' | 'pi' | null>(() => {
    return storageService.getHub() as 'mdro' | 'pi' | null;
  });
  const [isLocked, setIsLocked] = useState(() => {
    return sessionStorage.getItem('app_unlocked') !== 'true';
  });
  const [isPiLocked, setIsPiLocked] = useState(() => {
    return sessionStorage.getItem('pi_unlocked') !== 'true';
  });

  useEffect(() => {
    // Ensure data migrations are handled on startup
    storageService.migrate();

    // Fallback: Force hide splash screen after 5 seconds
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  const handleUnlock = () => {
    setIsLocked(false);
    sessionStorage.setItem('app_unlocked', 'true');
  };

  const handlePiUnlock = () => {
    setIsPiLocked(false);
    sessionStorage.setItem('pi_unlocked', 'true');
  };

  const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return isLocked ? <AppLock onUnlock={handleUnlock} /> : <>{children}</>;
  };

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  if (!currentHub) {
    return <HubSelector onSelect={setCurrentHub} />;
  }

  // Mandatory Pi Lock for everything in PI hub
  if (currentHub === 'pi' && isPiLocked) {
    return <PiLock onUnlock={handlePiUnlock} onCancel={() => {
      storageService.setHub(null as any);
      setCurrentHub(null);
    }} />;
  }

  return (
    <div className="animate-in fade-in zoom-in-105 duration-1000">
      <Layout>
        <Routes>
          <Route path="/" element={currentHub === 'mdro' ? <Dashboard /> : <PiDashboard />} />
          <Route path="/pi" element={<PiDashboard />} />
          <Route path="/pi/reports" element={<ProtectedRoute><PiReports /></ProtectedRoute>} />
          <Route path="/pi/pressure-ulcer" element={<ProtectedRoute><PressureUlcerAudit /></ProtectedRoute>} />
          <Route path="/pi/registry" element={<ProtectedRoute><PressureUlcerRegistry /></ProtectedRoute>} />
          <Route path="/pi/followup" element={<ProtectedRoute><PressureUlcerFollowUp /></ProtectedRoute>} />
          
          <Route path="/learning" element={<LearningCurriculum />} />
          <Route path="/learning/:id" element={<LearningModule />} />
          <Route path="/quiz/:moduleId" element={<Quiz />} />
          
          {/* Protected Sensitive Routes */}
          <Route path="/assistant" element={<ProtectedRoute><AIAssistant /></ProtectedRoute>} />
          <Route path="/reminders" element={<ProtectedRoute><Reminders /></ProtectedRoute>} />
          <Route path="/registry" element={<ProtectedRoute><VisitorRegistry /></ProtectedRoute>} />
          <Route path="/audit" element={<ProtectedRoute><WeeklyAudit /></ProtectedRoute>} />
          <Route path="/docs" element={<ProtectedRoute><DocsManager /></ProtectedRoute>} />
          <Route path="/vault" element={<ProtectedRoute><DocsManager /></ProtectedRoute>} />
          <Route path="/mdro-archive" element={<ProtectedRoute><MdroArchive /></ProtectedRoute>} />
          <Route path="/sync" element={<ProtectedRoute><SyncHub /></ProtectedRoute>} />
          <Route path="/golden-files" element={<ProtectedRoute><GoldenFiles /></ProtectedRoute>} />
          <Route path="/visitor-pdf" element={<ProtectedRoute><VisitorPdfViewer /></ProtectedRoute>} />
          <Route path="/hand-hygiene" element={<ProtectedRoute><HandHygieneAudit /></ProtectedRoute>} />
          <Route path="/hand-hygiene-results" element={<ProtectedRoute><HandHygieneResults /></ProtectedRoute>} />
          <Route path="/audit-stats" element={<ProtectedRoute><AuditStatistics /></ProtectedRoute>} />
        </Routes>
      </Layout>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <AppContent />
    </Router>
  );
};

export default App;
