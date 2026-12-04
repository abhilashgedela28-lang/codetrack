import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { DashboardData } from '../types/client.js';
import { Charts } from '../components/Charts.js';
import { Flame, Trophy, CheckCircle2, RefreshCw, Link as LinkIcon, ExternalLink, Code2 } from 'lucide-react';
import { apiFetch } from '../utils/api.js';

interface DashboardProps {
  onNavigate: (tab: string) => void;
  targetUserId?: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, targetUserId }) => {
  const { user, links, refreshUser } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leetcodeUsername, setLeetcodeUsername] = useState('');
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkMessage, setLinkMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchDashboard = async () => {
    try {
      setError(null);
      const res = await apiFetch(targetUserId ? `/api/admin/users/${targetUserId}/dashboard` : '/api/dashboard');
      if (!res.ok) {
        throw new Error(targetUserId ? 'Failed to load this user dashboard' : 'Failed to load dashboard data');
      }
      const json = await res.json();
      setData(json);
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboard();
  };

  const leetcodeLink = links.find(link => link.platform === 'LEETCODE');

  const handleLinkLeetcode = async () => {
    const username = leetcodeUsername.trim();
    if (!username) return;
    setLinkLoading(true);
    setLinkMessage(null);
    try {
      const res = await apiFetch('/api/platforms/link', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform: 'LEETCODE', username })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Unable to link LeetCode');
      await refreshUser();
      setLeetcodeUsername('');
      setLinkMessage({ type: 'success', text: 'LeetCode account connected. Complete verification below.' });
    } catch (err) {
      setLinkMessage({ type: 'error', text: (err as Error).message });
    } finally { setLinkLoading(false); }
  };

  const handleVerifyLeetcode = async (simulate = false) => {
    setLinkLoading(true);
    setLinkMessage(null);
    try {
      const res = await apiFetch('/api/platforms/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform: 'LEETCODE', simulateVerification: simulate })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Verification failed');
      await refreshUser();
      await fetchDashboard();
      setLinkMessage({ type: 'success', text: result.message || 'LeetCode account verified.' });
    } catch (err) {
      setLinkMessage({ type: 'error', text: (err as Error).message });
    } finally { setLinkLoading(false); }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="h-28 bg-slate-200 rounded-xl"></div>
            <div className="h-28 bg-slate-200 rounded-xl"></div>
            <div className="h-28 bg-slate-200 rounded-xl"></div>
            <div className="h-28 bg-slate-200 rounded-xl"></div>
          </div>
          <div className="h-64 bg-slate-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (targetUserId && (!data || data.empty || data.links.filter(l => l.verified).length === 0)) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <h2 className="text-xl font-bold text-slate-900">{data?.user?.name || 'User'} Dashboard</h2>
          <p className="text-xs text-slate-500">This user has not linked and verified a platform account yet.</p>
          {data?.practiceStats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-3 rounded-lg bg-slate-50"><div className="text-xs text-slate-500">Practice Solved</div><b className="text-lg text-slate-900">{data.practiceStats.totalSolved}</b></div>
              <div className="p-3 rounded-lg bg-slate-50"><div className="text-xs text-slate-500">Easy</div><b className="text-lg text-slate-900">{data.practiceStats.easy}</b></div>
              <div className="p-3 rounded-lg bg-slate-50"><div className="text-xs text-slate-500">Medium</div><b className="text-lg text-slate-900">{data.practiceStats.medium}</b></div>
              <div className="p-3 rounded-lg bg-slate-50"><div className="text-xs text-slate-500">Hard</div><b className="text-lg text-slate-900">{data.practiceStats.hard}</b></div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (data?.empty || !data || data.links.filter(l => l.verified).length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white border border-slate-700/80 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xl shadow-black/10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <LinkIcon className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-100">Connect LeetCode</h2>
              <p className="text-xs text-slate-400 mt-1">Link and verify your account before syncing practice submissions.</p>
            </div>
          </div>
          {linkMessage && (
            <div className={`rounded-lg border px-4 py-3 text-xs ${linkMessage.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
              {linkMessage.text}
            </div>
          )}
          {!leetcodeLink ? (
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                value={leetcodeUsername}
                onChange={e => setLeetcodeUsername(e.target.value)}
                placeholder="Enter your LeetCode username"
                className="flex-1 px-4 py-3 text-sm border border-slate-700 rounded-lg bg-slate-900"
              />
              <button
                onClick={handleLinkLeetcode}
                disabled={linkLoading || !leetcodeUsername.trim()}
                className="px-5 py-3 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50"
              >
                {linkLoading ? 'Connecting...' : 'Connect Account'}
              </button>
            </div>
          ) : leetcodeLink.verified ? (
            <div className="text-sm text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Connected as {leetcodeLink.username}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-lg border border-slate-700 bg-slate-900/70 p-4 text-xs text-slate-300">
                Verification code: <strong className="font-mono text-white">{leetcodeLink.verificationCode}</strong>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleVerifyLeetcode(true)}
                  disabled={linkLoading}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-600 text-slate-200 hover:bg-slate-800"
                >
                  Quick Verify
                </button>
                <button
                  onClick={() => handleVerifyLeetcode(false)}
                  disabled={linkLoading}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  Verify Account
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Calculate summary figures
  const lcStats = data.platformStats.find(p => p.platform === 'LEETCODE')?.stats;

  const totalOverallSolved = data.practiceStats.totalSolved;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header with Title and Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Personal Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">
            Tracking profile for <span className="font-semibold text-slate-700">{targetUserId ? data?.user?.name : user?.name}</span> ({targetUserId ? data?.user?.email : user?.email})
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-slate-900' : 'text-slate-500'}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Stats'}</span>
          </button>
          <button
            onClick={() => onNavigate('practice')}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Practice Problems</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">
          {error}
        </div>
      )}

      {/* KPI Stat Cards (4 columns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Solved */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Solved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="my-2">
            <span className="text-3xl font-bold font-mono text-slate-900">{totalOverallSolved}</span>
            <span className="text-xs text-slate-500 ml-1.5">across platforms</span>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-2 pt-2 border-t border-slate-100 font-mono">
            <span>Easy: {data.practiceStats.easy}</span>
            <span>·</span>
            <span>Medium: {data.practiceStats.medium}</span>
            <span>·</span>
            <span>Hard: {data.practiceStats.hard}</span>
          </div>
        </div>

        {/* Card 2: Current Streak */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Current Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="my-2">
            <span className="text-3xl font-bold font-mono text-slate-900">{data.streaks.currentStreak}</span>
            <span className="text-xs text-slate-500 ml-1.5">consecutive days</span>
          </div>
          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 font-mono">
            Longest recorded: <strong className="text-slate-800">{data.streaks.longestStreak} days</strong>
          </div>
        </div>

        {/* Card 3: Practice Progress */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium"><span>Practice Progress</span><Trophy className="w-4 h-4 text-indigo-500" /></div>
          <div className="my-2"><span className="text-3xl font-bold font-mono text-slate-900">{data.practiceStats.totalSolved}</span><span className="text-xs text-slate-500 ml-1.5">solved here</span></div>
          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 font-mono">Available: <strong className="text-slate-800">{data.practiceStats.totalAvailable}</strong></div>
        </div>

        {/* Card 4: LeetCode Ranking */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>LeetCode Contest</span>
            <Trophy className="w-4 h-4 text-amber-600" />
          </div>
          <div className="my-2">
            <span className="text-3xl font-bold font-mono text-slate-900">
              {lcStats?.rating ? lcStats.rating : lcStats ? 'Active' : 'Unrated'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 font-mono">
            {leetcodeLink ? (
              <span>Contests: <strong className="text-slate-800">{lcStats?.contests || 0}</strong></span>
            ) : (
              <span className="text-slate-400">Not linked</span>
            )}
          </div>
        </div>
      </div>

      {/* Linked Accounts Banner */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-6 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-semibold text-slate-900">LeetCode:</span>
            {leetcodeLink ? (
              <a
                href={`https://leetcode.com/${leetcodeLink.username}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline text-indigo-600 font-mono flex items-center gap-1"
              >
                {leetcodeLink.username}
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            ) : (
              <span className="text-slate-400">Unlinked</span>
            )}
          </div>
        </div>
        <div className="text-xs text-slate-500 font-mono">
          Last synced:{' '}
          {leetcodeLink?.lastSyncedAt
            ? new Date(leetcodeLink?.lastSyncedAt!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Never'}
        </div>
      </div>

      {/* Interactive Charts & Deep Analytics */}
      <Charts
        snapshots={data.snapshots}
        calendarHeatmap={data.calendarHeatmap}
        practiceStats={data.practiceStats}
        platformStats={data.platformStats}
      />

      {/* LeetCode Linking & Verification Section */}
      <div className="bg-white p-6 rounded-xl border border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">LeetCode Linking & Verification</h2>
        <div className="text-sm text-slate-500 mb-4">
          {leetcodeLink ? (
            <span>
              Currently linked as{' '}
              <strong className="text-slate-800">{leetcodeLink.username}</strong>.&nbsp;
              {leetcodeLink.verified ? 'Verified.' : 'Not verified.'}
            </span>
          ) : (
            <span>Not linked. Connect your LeetCode account to enable syncing and analytics.</span>
          )}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <input
            type="text"
            value={leetcodeUsername}
            onChange={(e) => setLeetcodeUsername(e.target.value)}
            placeholder="Enter your LeetCode username"
            className="flex-1 px-4 py-2 text-sm rounded-lg border border-slate-300 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
          />
          <button
            onClick={handleLinkLeetcode}
            disabled={linkLoading}
            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors flex items-center gap-2"
          >
            {linkLoading ? (
              <>
                <svg
                  className="animate-spin h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4.293 12.293a1 1 0 011.414 0L12 18.586l6.293-6.293a1 1 0 011.414 1.414l-7 7a1 1 0 01-1.414 0l-7-7a1 1 0 010-1.414z"
                  ></path>
                </svg>
                <span>Linking...</span>
              </>
            ) : (
              <span>Link LeetCode Account</span>
            )}
          </button>
        </div>
        {linkMessage && (
          <div
            className={`mt-4 p-3 rounded-lg text-sm font-medium ${
              linkMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {linkMessage.text}
          </div>
        )}
        {leetcodeLink && !leetcodeLink.verified && (
          <div className="mt-4">
            <button
              onClick={() => handleVerifyLeetcode(false)}
              disabled={linkLoading}
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-2"
            >
              {linkLoading ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4.293 12.293a1 1 0 011.414 0L12 18.586l6.293-6.293a1 1 0 011.414 1.414l-7 7a1 1 0 01-1.414 0l-7-7a1 1 0 010-1.414z"
                    ></path>
                  </svg>
                  <span>Verifying...</span>
                </>
              ) : (
                <span>Verify LeetCode Account</span>
              )}
            </button>
            <p className="mt-2 text-xs text-slate-500">
              Complete the verification process to enable full features and analytics.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
