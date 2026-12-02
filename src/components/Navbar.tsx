import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { Terminal, LogOut, User as UserIcon, ShieldAlert, BookOpen, Bell, Trophy, Menu, X } from 'lucide-react';
import { apiFetch } from '../utils/api.js';

interface NavbarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onSelectTab }) => {
  const { user, logout } = useAuth();
  const [isLeaderboardVisible, setIsLeaderboardVisible] = useState(false);
  const [leaderboardEnabled, setLeaderboardEnabled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const fetchLeaderboardVisibility = async () => {
      if (user) {
        const response = await apiFetch(`/api/users/${user.id}/settings`);
        if (response.ok) {
          const data = await response.json();
          setIsLeaderboardVisible(Boolean(data.leaderboardVisible));
        }
      }
    };

    void fetchLeaderboardVisibility();
  }, [user]);

  useEffect(() => {
    if (!user) {
      setLeaderboardEnabled(false);
      return;
    }

    apiFetch('/api/leaderboard')
      .then(res => res.ok ? res.json() : null)
      .then(data => setLeaderboardEnabled(Boolean(data?.enabled)))
      .catch(() => setLeaderboardEnabled(false));
  }, [user?.id]);

  const toggleMobileMenu = () => {
    setMobileMenuOpen(prev => !prev);
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-xl border-b border-slate-800">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-16">
          {/* Zone 1: Single Brand Wordmark */}
          <div
            onClick={() => onSelectTab(user ? 'dashboard' : 'login')}
            className="flex items-center gap-2 cursor-pointer select-none shrink-0"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold">
              <Terminal className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap">
              CodeTrack
            </span>
          </div>

          {/* Zone 2: Navigation Links (single-line, clean hover) */}
          {user ? (
            <nav className="hidden xl:flex items-center gap-4 2xl:gap-6 text-sm font-medium">
              <button
                onClick={() => onSelectTab('dashboard')}
                className={`transition-colors whitespace-nowrap py-1 ${
                  currentTab === 'dashboard'
                    ? 'text-slate-900 border-b-2 border-slate-900 font-semibold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => onSelectTab('practice')}
                className={`transition-colors whitespace-nowrap py-1 ${
                  currentTab === 'practice'
                    ? 'text-slate-900 border-b-2 border-slate-900 font-semibold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Practice
              </button>
              <button
                onClick={() => onSelectTab('course')}
                className={`transition-colors whitespace-nowrap py-1 flex items-center gap-1.5 ${
                  currentTab === 'course'
                    ? 'text-indigo-600 border-b-2 border-indigo-600 font-semibold'
                    : 'text-slate-500 hover:text-indigo-600'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Concepts
              </button>
              <button
                onClick={() => onSelectTab('updates')}
                className={`transition-colors whitespace-nowrap py-1 flex items-center gap-1.5 ${
                  currentTab === 'updates'
                    ? 'text-amber-600 border-b-2 border-amber-600 font-semibold'
                    : 'text-slate-500 hover:text-amber-600'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                Updates
              </button>
              {(leaderboardEnabled || user.role === 'ADMIN') && (
                <button
                  onClick={() => onSelectTab('leaderboard')}
                  className={`transition-colors whitespace-nowrap py-1 flex items-center gap-1.5 ${
                    currentTab === 'leaderboard'
                      ? 'text-yellow-600 border-b-2 border-yellow-600 font-semibold'
                      : 'text-slate-500 hover:text-yellow-600'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 text-yellow-500" />
                  Leaderboard
                </button>
              )}
              {user.role === 'ADMIN' && (
                <button
                  onClick={() => onSelectTab('admin')}
                  className={`transition-colors whitespace-nowrap py-1 flex items-center gap-1.5 ${
                    currentTab === 'admin'
                      ? 'text-indigo-600 border-b-2 border-indigo-600 font-semibold'
                      : 'text-slate-500 hover:text-indigo-600'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-indigo-500" />
                  Admin
                </button>
              )}
            </nav>
          ) : (
            <div className="text-xs text-slate-400 hidden sm:block">
              Competitive Programming Progress & Submission Tracking
            </div>
          )}

          {/* Zone 3: Primary Action / User Profile */}
          <div className="flex items-center gap-3 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(open => !open)}
                className="xl:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-700 bg-slate-900 text-slate-200"
                aria-label="Toggle navigation"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
            {user ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 bg-slate-100 px-2.5 py-1.5 rounded-md">
                  <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span className="font-medium text-slate-800">{user.name}</span>
                  <span className="text-slate-400 font-mono">({user.role})</span>
                </div>
                <button
                  onClick={logout}
                  title="Sign out"
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onSelectTab('login')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    currentTab === 'login'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Log in
                </button>
                <button
                  onClick={() => onSelectTab('signup')}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  Sign up
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile navigation menu */}
        {mobileMenuOpen && user && (
          <div className="xl:hidden pb-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-slate-800 pt-3">
              <button
                onClick={() => {
                  onSelectTab('dashboard');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  currentTab === 'dashboard'
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => {
                  onSelectTab('practice');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  currentTab === 'practice'
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Practice
              </button>
              <button
                onClick={() => {
                  onSelectTab('course');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  currentTab === 'course'
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 inline-block mr-1" />
                Concepts
              </button>
              <button
                onClick={() => {
                  onSelectTab('updates');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  currentTab === 'updates'
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Bell className="w-3.5 h-3.5 inline-block mr-1" />
                Updates
              </button>
              {(leaderboardEnabled || user.role === 'ADMIN') && (
                <button
                  onClick={() => {
                    onSelectTab('leaderboard');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    currentTab === 'leaderboard'
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 inline-block mr-1 text-yellow-500" />
                  Leaderboard
                </button>
              )}
              {user.role === 'ADMIN' && (
                <button
                  onClick={() => {
                    onSelectTab('admin');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    currentTab === 'admin'
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5 inline-block mr-1 text-indigo-500" />
                  Admin
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
