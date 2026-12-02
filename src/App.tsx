import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { Navbar } from './components/Navbar.js';
import { Dashboard } from './pages/Dashboard.js';
import { Practice } from './pages/Practice.js';
import { Profile } from './pages/Profile.js';
import { AdminClean as Admin } from './pages/AdminClean.js';
import { CoursePage } from './pages/CoursePage.js';
import { UpdatesPage } from './pages/UpdatesPage.js';
import { Login } from './pages/Login.js';
import { Signup } from './pages/Signup.js';
import { Terminal } from 'lucide-react';
import { LeaderboardPage } from './pages/LeaderboardPage.js';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  useEffect(() => {
    // If not logged in and on a protected tab, redirect to login
    if (!loading) {
      if (!user && (currentTab === 'dashboard' || currentTab === 'practice' || currentTab === 'profile' || currentTab === 'admin' || currentTab === 'course' || currentTab === 'updates' || currentTab === 'leaderboard')) {
        setCurrentTab('login');
      } else if (user && (currentTab === 'login' || currentTab === 'signup')) {
        setCurrentTab('dashboard');
      }
    }
  }, [user, loading, currentTab]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">
        <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center animate-pulse">
          <Terminal className="w-5 h-5 text-emerald-400" />
        </div>
        <p className="text-xs text-slate-500 font-mono mt-3">Loading CodeTrack engine...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950/20 flex flex-col selection:bg-indigo-500 selection:text-white">
      <Navbar currentTab={currentTab} onSelectTab={setCurrentTab} />

      <main className="flex-1">
        {currentTab === 'dashboard' && <Dashboard onNavigate={setCurrentTab} />}
        {currentTab === 'practice' && <Practice onNavigate={setCurrentTab} />}
        {currentTab === 'profile' && <Profile />}
        {currentTab === 'admin' && <Admin />}
        {currentTab === 'course' && <CoursePage />}
        {currentTab === 'updates' && <UpdatesPage />}
        {currentTab === 'login' && <Login onNavigate={setCurrentTab} />}
        {currentTab === 'signup' && <Signup onNavigate={setCurrentTab} />}
        {currentTab === 'leaderboard' && <LeaderboardPage />}
      </main>

      <footer className="bg-slate-950/70 border-t border-slate-800 py-6 mt-12 text-center text-xs text-slate-400">
        <div className="w-full px-4 sm:px-6 lg:px-8 mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-semibold text-slate-200">
            <span>CodeTrack</span>
            <span className="text-slate-400 font-normal">· Competitive Programming & Submission Tracker</span>
          </div>
          <div className="text-slate-400 font-mono text-[11px]">
            Spring Boot / MERN Architecture · LeetCode & GeeksforGeeks Tracking · Concept Practice
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
